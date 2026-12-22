---
title: '拆解索尼 CMOS 电源命名法则：VDDHCP、VDDHCM、DVDD、DIOVDD 与 H/M/L 电压域'
description: '看懂索尼 CMOS 传感器 VDDHCP、VDDHCM、VDDHPX、DVDD、DIOVDD 命名规则，按电压域与噪声隔离做原理图与 PCB 设计。'
date: 2026-08-04
category: chip
tags: ['索尼 CMOS', '电源命名', 'VDDHCP', 'VDDHCM', 'VDDHDA', 'VDDHPX', 'DVDD', 'DIOVDD', 'IMX678', '模拟电源', 'PCB Layout', '传感器供电']
lang: zh-CN
translationKey: sony-cmos-power-pin-naming
---

> 作者：LLY · 首发于微信公众号
> 原文链接：https://mp.weixin.qq.com/s/HXVYXKfx7kWWb_Atk2Kq7Q

在优化 IMX678 sensor 黑电平的问题时，又仔细阅读了 Datasheet，看到各种 VDDHCP、VDDHCM、DVDD、DIOVDD……有点眼花缭乱？

我看原理图设计这些不同命名的电压，都是一股脑连在一起的。带着探索的精神自己查找了这些电压的来源，分享如下。

## 一、电压等级（H / M / L）

电源命名的第一个字母（或中间的标识），通常直接对应了该电源所属的**电压域（Voltage Domain）**：

- **H（High - 高压域，通常 ~3.3V）**：用于驱动模拟电路、像素矩阵、高压开关及升压单元。需要高电压来保证信号的**动态范围**与**驱动能力**。见下图 AVDD33 的管脚基本都带有 H，如 VDDHCP、VDDHDA。
- **M（Medium - 中压域，通常 ~1.8V）**：芯片的「桥梁电压」，多用于部分模拟电路、传统的数字 IO 电压或传感器内部的转换电路。见下图 1V8 网络的管脚基本都带有 M，如 VDDMIO1、VDDMIF。
- **L（Low - 低压域，通常 ~1.1V - 1.2V）**：**核心数字电压**。芯片内部海量逻辑门的供电域，极致追求低功耗。见下图 1V1 网络的管脚基本都带有 L，如 VDDLCN、VDDLSC。

![IMX678 原理图中 AVDD33 / 1V1 / 1V8 三组电源网络与 VDDHCP、VDDHDA、VDDLCN、VDDMIO1 等管脚命名](/images/sony-cmos-power-pin-naming/01.png)

## 二、VDDHx 系列管脚

我们接着看高压部分，VDDH 后面跟着的缩写，其实精准对应了芯片内部最核心的模拟/像素功能模块：

### 1. VDDHCP（CP = Charge Pump 电荷泵）

像素内部的传输门或复位管大多是 NMOS。NMOS 存在阈值电压压降（`Vth`），为了彻底导通开关、将像素光电二极管（PPD）里的电荷「榨干」抽净，栅极驱动电压必须给得比较高。

### 2. VDDHCM（CM = Comparator 比较器）

对应 AFE/ADC 中的列并行比较器电源。这是索尼双斜率 ADC（Single-Slope ADC）的核心。比较器的基准电压稳定性直接决定了芯片的底噪。独立给 CM 供电，是为了防止其他电路的纹波干扰这个最敏感的模拟前端。

### 3. VDDHDA（DA = Digital-to-Analog / Analog 模拟核心）

对应内部 DAC（数模转换器）及基础模拟电路的电源。本质为芯片生成斜波信号等关键模拟基准提供纯净的能量。

### 4. VDDHPX（PX = Pixel Array 像素阵列）

PX 代表 Pixel。主要为像素矩阵（Pixel Array）的行列选通开关、复位电路及周边的控制单元供电。

## 三、DVDD & DIOVDD 管脚

除了复杂的模拟供电，索尼芯片的数字部分命名同样遵循着极强的硬件设计本质：

### 5. DVDD（Digital VDD - 数字核心电压）

- **电压等级**：L 级（低压域，通常 1.1V - 1.2V）；
- DVDD 是传感器内部核心数字逻辑（Digital Core）的电源。
- 为什么用低电压设计？根据数字电路功耗公式 `P = C*V²*f*α`，功耗与电压的平方成正比。将数字核心压低至 1.1V / 1.2V，能指数级降低芯片发热与功耗，防止热量传导至像素阵列引入「热噪声」。

### 6. DIOVDD / VDDIO（Digital I/O VDD - 数字接口电压）

- **电压等级**：M 级 / H 级（通常 1.8V 或 3.3V，大多数为 1.8V）；
- DIOVDD（有时标为 VDDIO）专门负责芯片对外通信接口的供电，包括 SPI / I2C 控制总线、GPIO 复位等引脚的数字部分。

## 四、电源图谱汇总

一图总结：索尼 CMOS 芯片电源图谱如下（球位图，按 3.3V / 1.8V / 1.1V 电源与地分组）：

![索尼 CMOS 传感器电源球位图谱，按 3.3V、1.8V、1.1V 电源与地分组着色](/images/sony-cmos-power-pin-naming/02.png)

| 命名 | 所属区域 | 常见电压 | 核心功能与硬件本质 |
| --- | --- | --- | --- |
| **VDDHCP** | 升压驱动 | ~3.3V | 供电给电荷泵，抬高栅极驱动电压，避免 `Vth` 压降，提升动态范围 |
| **VDDHCM** | 模拟 ADC | ~3.3V | Column Comparator（比较器）专用电源，直接决定图像噪声底 |
| **VDDHDA** | 模拟核心 | ~3.3V | DAC / Ramp 发生器及 AFE 模拟核心供电 |
| **VDDHPX** | 像素阵列 | ~3.3V | 像素矩阵行列驱动与控制开关供电 |
| **DVDD** | 数字核心 | 1.1V - 1.2V | Digital Core 逻辑电路供电，低电压以极致降低芯片发热 |
| **DIOVDD** | 数字接口 | 1.8V / 3.3V | I/O 驱动与通信接口供电，实现电平匹配并隔离外部总线噪声 |

索尼芯片的电源命名逻辑极为严密，其背后隐藏着硬件工程师对「模拟与数字分离」「噪声控制」以及「功耗优化」的思考。

## 五、写在最后

从 VDDHCP 到 DIOVDD，索尼 CMOS 传感器的命名绝非随心所欲，而是**将电源域划分贯彻到极致**的体现：

- 高压（H）保信号品质与动态范围；
- 低压（L）控功耗与发热；
- 独立命名（CP / CM / DA / IO）保物理隔离与噪声抑制。

搞懂了这份电源命名规则，下次你在设计原理图、PCB Layout、退耦电容时，该把哪个电容贴得更近、哪根线该走粗走独立，心中自然就有了答案。

![IMX678 官方参考设计电源与去耦电容布局：AVDD33、DVDD 1.1V、OVDD 1.8V 分组供电](/images/sony-cmos-power-pin-naming/03.png)

后面继续分享星光级夜视 IMX678 或 IMX585 等 Sensor 黑电平问题优化的终极密码。相关阅读：[BLC 黑电平校准与 OB 光学黑区详解](/articles/blc-ob-black-level-calibration/)、[IMX678 全黑横向条纹与 BLC 黑电平偏大怎么修](/articles/imx678-banding-black-level-power-fix/)。
