---
title: '25×25mm 核心板 RV1106G3 方案硬件原理图设计分享'
description: '25×25mm RV1106G3 核心板原理图拆解：分立 DCDC 电源分层、VCCIO 电源域、晶振复位与 VCCIO4 高速 SD 卡切换。'
date: 2026-11-18
category: hardware
tags: ['RV1106G3', '核心板', '电源设计', 'VCCIO', 'BTB']
lang: zh-CN
translationKey: rv1106g3-25x25-core-board
---

> 作者：LLY · 首发于微信公众号
> 原文链接：https://mp.weixin.qq.com/s/M64RXKSqiq5xA_po7_xEMg

之前一个客户想找一个能点亮 640×512 非制冷红外的低成本方案。

因为有 MIPI 和 USB 接口我推荐的方案就是 RV1106，但是需要做的很小，我看了下淘宝基本没有。

最多的开发板都是幸狐的，尺寸是 30×30 的，超过客户需求。

![幸狐 Core1106 开发板尺寸 30×30mm](/images/rv1106g3-25x25-core-board/01.png)

所以我设计了一个 25×25mm 核心板，这块板的原理图，我拆成三部分讲：**最小系统 → 外设接口 → 电源域**。

![RV1106G3 核心板关键规格：1.2GHz Cortex-A7、1 TOPS NPU、256MB 内置 DDR3L、25×25mm](/images/rv1106g3-25x25-core-board/02.png)

## 一、RV1106G3 参数介绍

按照惯例先看芯片总体参数：Cortex-A7 + 自研 NPU + ISP 3.2 + 内置 DDR3L，QFN128 封装。

| 项目 | RV1106G3 参数 |
| --- | --- |
| CPU | Arm Cortex-A7 @ 1.2GHz，32K/32K L1，128KB L2 |
| NPU | 第 4 代，1 TOPS INT8（INT4 可达 2 TOPS），int4/int8/int16 混合 |
| ISP | 第 3 代 ISP 3.2，G2 为 5MP@30fps；**G3 官方标注 8MP@15fps** |
| 内存 | 内置 16-bit DDR3L **256MB**（G3），无需外挂 DDR |
| 视频 | H.264/H.265 硬件编码，最高 1080P@30fps |
| 相机接口 | MIPI CSI-2 4-lane ×1 或 2-lane ×2；16-bit DVP |
| 网络 | 10/100M 以太网控制器 **+ 内置 PHY** |
| 其他 | USB 2.0 OTG、RGB666 18-bit、UART×6、SPI×2、I2C×5、PWM×12、SARADC×2 |
| 封装 | QFN128，12.3×12.3mm，pitch 0.35mm |

## 二、最小系统之电源

电源：没有抄幸狐的 EA3036C（一颗 3 通道 PMIC，2.7~5.5V 输入，三路同步 Buck）。

我采用的是分离电源的方案，各路分离电源如下：

### 1. VDD_0V9

由于峰值电流很大，采用的 DCDC 供电，芯片换成了封装更小的 TMI31602H。

一个开关频率为 2.3MHz 的电流模式降压转换器，拓扑可以 100% 占空比运行，实现低压差操作。

实际测试芯片有极低的输出纹波。高开关频率能够使用较小的电感值，从而优化尺寸并实现高效运行。

![VCC5V0_SYS 转 VDD_0V9 的 TMI31602H 降压电路与 R14 跳线](/images/rv1106g3-25x25-core-board/03.png)

主要给 GPU & LOGIC 供电，峰值电流可达 1.6A，RK 给的参考设计中的电容不要随便删减。

![RV1106G LOGIC & NPU 电源引脚与去耦电容布局](/images/rv1106g3-25x25-core-board/04.png)

### 2. VDD_ARM

VDD_ARM 为 ARM Cortex-A7 core 供电，支持 DVFS 动态调频调压功能，电源使用 DC-DC 电源独立供电，峰值电流 400mA。

也采用和上面同样的 DCDC 芯片，保留了动态调压电路，如下：实际输出电压按照右上角的公式 `Vout = 1 - (1 - 0.8) * Duty` 计算得出。

感兴趣的小伙伴可以自行计算下。

![VCC5V0_SYS 转 VDD_ARM 的降压电路与动态调压网络](/images/rv1106g3-25x25-core-board/05.png)

低成本方案中，CPU 电源可以采用固定电压，限制最高工作频率，与 LOGIC & NPU 电源合并省掉一路 Buck 电路。

所以上图 VDD_0V9 电源里面我预留了 R14 跳线电阻，但是可以合并成一个电源供电，节省成本。

如下参考设计的去耦电容不要随便删减，靠近芯片管脚放置，回流地孔就近打孔到地平面。

![VDD_ARM 的 CPU_DVDD 电源引脚与去耦电容](/images/rv1106g3-25x25-core-board/06.png)

### 3. VCC_DDR

芯片内置了 DDR，所以电源使用 DC-DC 电源独立供电，峰值电流 400mA。电源纹波要求在 ±5%。

![RV1106G DDR 控制器电源引脚 VCC_DDR 与 VCC_1V8](/images/rv1106g3-25x25-core-board/07.png)

设计芯片同上，但是反馈电阻调压是 1.362V，不要搞错了。

![VCC5V0_SYS 转 VCC_DDR 的 TMI31602H 电路，默认输出 1.362V](/images/rv1106g3-25x25-core-board/08.png)

我看立创开源上有人设计是 1.8V 居然也能跑，自己设计的小伙伴一定注意了。

![立创开源评论区关于 1.8V DDR 供电的讨论](/images/rv1106g3-25x25-core-board/09.png)

我特地找了下规格书上写了，推荐是 1.35V，最大不超过 1.45V。参考设计也要多去求证。

![RK 规格书推荐工作条件：DDR_VDDQ 典型值 1.35V，最大 1.45V](/images/rv1106g3-25x25-core-board/10.png)

### 4. VCC_1V8 和 VCC_3V3

1.8V 和 3.3V 是作为 GPIO 电源，给不同的电源域供电。有的只能 3.3V 供电，有的是可以配置的电源域。

比如 VCCIO1 的电源域只能 3.3V 供电，如下图：

![VCCIO1 电源域原理图，仅支持 3.3V](/images/rv1106g3-25x25-core-board/11.png)

VCCIO3、VCCIO4、VCCIO5 都是可以选择 1.8V 或者 3.3V 的。如下图：

![VCCIO5 / VCCIO6 / VCCIO7 电源域与 BTB 引出方式](/images/rv1106g3-25x25-core-board/12.png)

VCCIO5 电源域部分，主要是 SDIO 接口，默认焊接的是 1.8V，但是通过 BTB 对外引出，可以选择不同电压等级。

VCCIO6 在原理图里面通过不同电阻跳到不同的电源，此处默认是 3.3V。

VCCIO7 主要是摄像头 MIPI 接口，默认是 1.8V 不能给 3.3V，如下：

![VCCIO7 MIPI CSI 电源域，仅支持 1.8V](/images/rv1106g3-25x25-core-board/13.png)

为了板子上放得下，把 GPIO 电源 DCDC 改成了 SY98001，一个内置电感的 DCDC 芯片。我之前文章有介绍过：[把 DCDC 当 LDO 用：矽力杰 SY98001，如何救活我的 25×25mm 核心板](https://mp.weixin.qq.com/s?__biz=MzIzMTgwNjUyOQ==&mid=2247487649&idx=1&sn=107e8d34953033baff22367c63923188&scene=21#wechat_redirect)

![SY98001RCC 产生 VCC_1V8 的电路](/images/rv1106g3-25x25-core-board/14.png)

![SY98001RCC 产生 VCC_3V3 的电路](/images/rv1106g3-25x25-core-board/15.png)

电源部分就介绍这么多，详细的可以去看 RK 官方的参考设计。

## 三、最小系统之晶振复位

时钟外部晶振 24MHz，选用的电容需要与晶振的负载电容匹配，材质建议采用 NPO。

建议选用 4Pin 贴片晶振，其中 2 个 GND 管脚与地充分连接，增强系统时钟抗 ESD 干扰能力。选用频偏 20ppm 以内的晶体。

当然也可以选择有源晶振，但是电源需要是 1.8V。

![24MHz 外部晶振电路，18pF C0G 电容与 4Pin 接地脚](/images/rv1106g3-25x25-core-board/16.png)

还有个 RTC 电路的时钟晶振 32.768KHz，如下图：

![32.768kHz RTC 晶振电路](/images/rv1106g3-25x25-core-board/17.png)

芯片内部集成 POR（Power on Reset）电路。如下图所示，芯片 pin66 通过电阻 R1110 上拉到 VCC_3V3 电源，作为内部 NPOR 的电压比较器的输入检测，电容 C1114 用于消抖。

![NPOR 复位电路与 R1110、C1114  Option 网络](/images/rv1106g3-25x25-core-board/18.png)

## 四、VCCIO4

单独说一下 VCCIO4，也是支持 **1.8V / 3.3V 两种模式**。因为我要用 VCCIO4 下的 SDIO 接口外接 SD 卡。

为了支持 SD 卡的高速模式，所以**把 VCCIO4 通过 BTB 连接器引出，而不是在板上焊死一个电压**。

在外部主板上，设计了一个 VCCIO4（SD 卡供电）的切换电路，如下：

默认的 3.3V 只能跑 DS/HS（25/50MHz）；要上 UHS-I / SDR104 这类高速档，信号电平必须切到 1.8V。

![外部主板上的 VCCIO4_SD 1.8V/3.3V 供电切换电路](/images/rv1106g3-25x25-core-board/19.png)

## 五、写在最后

上面原理图分享写得差不多了，把这块 25×25mm 核心板的原理图设计总结如下：

1. 电源按噪声和电流分层：核心轨分立 DCDC 保效率，存储 / IO 用集成电感模块保面积；VDD_ARM 留 GPIO 做动态调压。
2. 接口全部 BTB 引出：不用邮票孔，换底部平整和高密度引脚，MIPI / 网口 / USB / 存储一个不落。
3. 电源域留可调：VCCIO4 引出，让同一块板既能兼容 3.3V 老卡，也能跑 1.8V 高速。

最后放两个实物图片，有需要的可以联系。

![25×25mm RV1106G3 核心板正反面实物图](/images/rv1106g3-25x25-core-board/20.png)
