---
title: 'BLC 黑电平校准与 OB 光学黑区详解：Pedestal 基底、Sensor RAW 与 ISP 两次扣除'
description: '从 Pedestal 基底到 OB 光学黑区与 BLC 两次扣除，讲透 IMX678 黑电平校准原理及软硬件优化要点。'
date: 2026-08-07
category: chip
tags: ['BLC', '黑电平校正', 'OB', '光学黑区', 'Pedestal', 'ISP', 'IMX678', 'Sensor RAW', 'Qualcomm', '图像质量', '暗电流']
lang: zh-CN
translationKey: blc-ob-black-level-calibration
---

> 作者：LLY · 首发于微信公众号
> 原文链接：https://mp.weixin.qq.com/s/MP4GRR54fBBfKWs-XilSNQ

最近一直在搞 IMX678 sensor 黑电平优化，我觉得有必要单开一章讲解下什么是 BLC 以及 OB 区域。

相关系列文章：

- [拆解索尼 CMOS 芯片的「电源命名法则」，看懂就懂了一半硬件设计](/articles/sony-cmos-power-pin-naming/)
- [索尼图像 sensor 芯片 IMX678 调试过程遇到的两个问题](https://mp.weixin.qq.com/s?__biz=MzIzMTgwNjUyOQ==&mid=2247487458&idx=1&sn=b4c4fbb7b4aa20dfe6d58c3b86e85431&scene=21#wechat_redirect)
- [IMX678 全黑横向条纹与 BLC 黑电平偏大怎么修：COT DCDC 降频、LDO PSRR 与 RS3217 电源整改](/articles/imx678-banding-black-level-power-fix/)

## 一、什么是黑电平？

传感器中的每个像素都包含一个光电二极管，它将光信号转换为电信号，即 AD 转换的过程：

![CMOS 图像传感器信号链：微透镜、像素阵列、CDS、模拟链与 ADC 到 ISP](/images/blc-ob-black-level-calibration/01.png)

在绝对没有光照的纯黑环境下，假设一个 12-bit 的 Sensor，数据范围是 0 ~ 4095。理想状态下，把镜头完全盖住（全黑），输出应该全是 0。

但由于 CMOS 内部半导体物理特性的限制，电路和暗电流会天然产生一个微小的「底座电压」。

模拟前端（AFE）和 ADC 在转换时为了防止负电压被截断，为保证暗部信号能正常编码，人为在电路设计上加入了一个固定的安全直流偏置（DC Offset）。

![运算放大器直流偏置波形示意：输入 ±0.1V 叠加 1.65V 偏置后输出不出现负电压](/images/blc-ob-black-level-calibration/02.png)

类似我之前讲的电机驱动运放采样电路——[【开源云台】虚短和虚断你还记得吗，电流采样电路运算放大器分析与计算](https://mp.weixin.qq.com/s?__biz=MzIzMTgwNjUyOQ%3D%3D&mid=2247486868&idx=1&sn=b9614fc52301b40fa5ed042ff3409144&scene=21#wechat_redirect)

这个人为叠加的固定的偏置电压——**Pedestal 基底**。全黑时 Sensor 输出的像素值往往在 200 左右（即黑电平 Offset）。

## 二、什么是 OB？第一次扣除

**OB（Optical Black，光学黑区）：** 就是给传感器专门划分的一片不感光区域，用来实时告诉传感器：「**你现在看到的绝对黑暗，究竟长什么样。**」

![IMX678 像素结构图中的 Vertical effective OB 光学黑区与有效像素区](/images/blc-ob-black-level-calibration/03.png)

上图是截取的 IMX678 的像素结构图。effective OB 区，表面用一层不透光的金属遮光层盖住，遮挡入射光。这样就能通过 OB 区无光照时的值来校正有效像素区的值。

最简单的操作就是对 OB 区的像素值去平均，然后每个像素值减去这个值完成校正。sensor 厂商都是自己把暗电流的 black level 已经处理完了。

这个过程是实时、自动的，完全不需要你把镜头盖盖住！

输出的 RAW 数据如下图，还是含有 **Pedestal 基底，一般在 200**。

![0 lux 下 OB 遮光像素实时扣除暗电流约 50，RAW 输出仍保留 Pedestal 200](/images/blc-ob-black-level-calibration/04.png)

输出给 ISP 的数据为：

```text
Sensor RAW = (光信号 - OB暗电流) + Pedestal
```

## 三、什么是 BLC？第二次扣除

**BLC（Black Level Correction，黑电平校正）：** 简单来说，就是把 CMOS 传感器在「全黑」条件下仍然会输出的那一小段「幽灵信号」给强行**校零**。

它是 ISP Pipeline 中最基础也最关键的模块之一，位于 ISP 处理流程的**最前端**，如下图：

![ISP Pipeline 流程图，BLC（Black Level Correction）位于 RAW 输入之后的第一步](/images/blc-ob-black-level-calibration/05.png)

BLC 要解决的问题是：**在完全黑暗的环境下，怎么去掉这个非零的电压值。** 记住这个非零值其实就是 **Pedestal 基底，黑电平 Offset，数值在 200 左右。**

虽然芯片厂商说「我们预留的 Pedestal 是 200」，但在实际的电路板上：

- 由于各个模组 **LDO 电压微小差异、供电噪声、PCB 走线偏置** 的影响；
- 实际上每个模组输出的 Pedestal 可能一个是 198，一个是 205，甚至高 ISO 下会漂移。

只有把镜头完全盖住，**全黑环境下，让感光区（Effective Area）也处于绝对黑暗中**，ISP 校准软件才能统计出整个感光区在当前的 Gain / 温度下的**真实输出底噪（比如 202）**，然后把这个 202 写入配置文件（IQ File）或 EEPROM 中。

如果不做 BLC，画面在低照度或高增益（High ISO）下会出现严重的偏色、黑电平飙升甚至画面失控。

![ISP 端静态扣除预留 Pedestal 200 并补偿 R/G/B 通道偏差，得到真实黑场 0](/images/blc-ob-black-level-calibration/06.png)

```text
BLC 后的数据 = Sensor RAW - BLC_Value
```

## 四、怎么优化黑电平

要彻底做好黑电平校正，不能只靠软件擦屁股，必须**硬件打底、软件配合**。

### 1. 硬件设计层面的关键点（决定上限）

- **电源纯净度与极低噪声 LDO：**
  像高灵敏度 Sensor（如 IMX678 等），其暗态容忍红线极低（亚毫伏级）。必须选用超低噪、高 PSRR 的 LDO（如 TPS7A9001 或同级芯片），把电源底噪压制在微伏（µV）级别。
- **多路电源域物理隔离：**
  绝对不能让大电流的像素驱动端（VDDHPX）与敏感的模拟前端（VDDHDA）、比较器（VDDHCM）共用一路电源或「糖葫芦串」式走线。必须通过磁珠（Bead）和独立的去耦电容在 PCB 上做隔离，防止瞬态大电流串扰引起内部参考电平崩溃。详见 [拆解索尼 CMOS 芯片的「电源命名法则」](/articles/sony-cmos-power-pin-naming/)。

### 2. 软件驱动与算法设计层面的注意点（决定下限）

- **多帧平均降噪：**
  传感器在全黑下的原始数据带有随机热噪声。在标定 BLC 曲线时，切忌单帧采数，必须连续采集多帧（如 32 帧以上）求平均值，才能拿到稳定的底座。
- **寄存器与 Gain 映射的准确性：**
  检查底层驱动中 Sensor 内部 OB 钳位（Black Clamp）以及高低增益切换（如 HCG/LCG 模式、模拟增益与数字增益映射）的寄存器配置。防止高增益下因驱动映射错误导致黑电平疯狂飙升。
- **防止「过减」：**
  无论是硬件 OB 扣除还是软件 ISP 侧 BLC，补偿必须精准，严禁将黑电平扣成负数。一旦发生低端截断，暗部噪声会彻底恶化。

> 关于硬件方面，除了重点考虑 PSRR 和噪声，还要考虑 LDO 的功率、压差和动态响应，留着下一章重点讲；以上软件降噪还待验证，后面有结论了再详细分享。

## 五、写在最后

完美的黑电平校正 = **干净独立的模拟电源 + 严密的红外遮光 + 动态的算法**

BLC 是 ISP Pipeline 的**第一道关卡**。

- **硬件**决定了黑电平的**下限**（电源纯净度、无红外漏光、无热梯度）。
- **软件算法**决定了黑电平的**上限**（动态跟踪、四通道均衡）。

只有软硬件协同，才能在极暗光环境下，还原出最真实、最纯净的画质！

### 参考来源

- 二豆笔记《高通平台 ISP 中的 Black level 分析》—— 提供高通 Chromatix 实战模块图与工程经验
- 微信公众号「码尘飞扬社」《ISP 算法精讲——BLC（黑电平校正）》—— 提供原理、算法、代码示例
- B 站「食鱼者」ISP 算法精讲系列视频 BV1AL411W7KT
- 参考仓库：Gitee `ISPAlgorithmStudy`
- <https://blog.csdn.net/weixin_54429787/article/details/163475733>
- <https://blog.csdn.net/weixin_39559465/article/details/159396285>
