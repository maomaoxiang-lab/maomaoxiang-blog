---
title: 'Black Level Correction (BLC) and Optical Black (OB): Pedestal, Sensor RAW, and ISP Calibration Explained'
description: 'What "black" really means in a CMOS sensor: Pedestal offset, OB optical black subtraction, BLC calibration, and hardware/software optimization.'
date: 2026-08-07
category: chip
tags: ['BLC', 'black level correction', 'optical black', 'OB', 'pedestal', 'ISP pipeline', 'IMX678', 'sensor RAW', 'image quality', 'dark current', 'Qualcomm ISP']
lang: en
translationKey: blc-ob-black-level-calibration
---

> Author: LLY · First published on WeChat
> Original: https://mp.weixin.qq.com/s/MP4GRR54fBBfKWs-XilSNQ

I have been working on black-level optimization for the IMX678 sensor lately, so it is worth a dedicated chapter explaining what BLC and the OB region actually are.

Related articles in this series:

- [Decoding Sony CMOS Power Pin Names: VDDHCP, VDDHCM, DVDD, DIOVDD and H/M/L Voltage Domains](/en/articles/sony-cmos-power-pin-naming/)
- [Two problems encountered while tuning the Sony IMX678 image sensor](https://mp.weixin.qq.com/s?__biz=MzIzMTgwNjUyOQ==&mid=2247487458&idx=1&sn=b4c4fbb7b4aa20dfe6d58c3b86e85431&scene=21#wechat_redirect)
- [Fixing IMX678 Horizontal Banding and High BLC Black Level: COT Buck Frequency Drop, LDO PSRR and Transient Response](/en/articles/imx678-banding-black-level-power-fix/)

## 1. What is black level?

Every pixel in a sensor contains a photodiode that converts light into an electrical signal, which is then converted to digital by the ADC:

![CMOS image sensor signal chain: microlens, pixel array, CDS, analog chain and ADC to ISP](/images/blc-ob-black-level-calibration/01.png)

In absolute darkness, assume a 12-bit sensor with a data range of 0 ~ 4095. Ideally, covering the lens completely (full black) should produce all zeros.

But due to the physics of CMOS semiconductors, the circuitry and dark current naturally generate a small "base voltage".

To prevent negative voltages from being clipped during AFE and ADC conversion, and to ensure dark signals can be encoded properly, a fixed safe DC offset is deliberately added in the circuit design.

![Op-amp DC offset waveform: a ±0.1 V input biased at 1.65 V avoids negative output voltage](/images/blc-ob-black-level-calibration/02.png)

This is similar to the motor-drive op-amp current-sensing circuit I discussed earlier — [Virtual Short and Virtual Open: Analyzing and Calculating Op-Amp Current-Sense Circuits](https://mp.weixin.qq.com/s?__biz=MzIzMTgwNjUyOQ%3D%3D&mid=2247486868&idx=1&sn=b9614fc52301b40fa5ed042ff3409144&scene=21#wechat_redirect)

This deliberately added fixed bias voltage is the **Pedestal**. Under full black, a sensor typically outputs pixel values around 200 (the black-level offset).

## 2. What is OB? The first subtraction

**OB (Optical Black)** is a dedicated non-photosensitive region of the sensor that tells it in real time: **"this is what absolute darkness looks like right now."**

![Vertical effective OB optical black region and effective pixel area in the IMX678 pixel layout](/images/blc-ob-black-level-calibration/03.png)

The figure above is cropped from the IMX678 pixel structure. The effective OB region is covered by an opaque metal light-shield layer that blocks incident light. The OB value under no illumination can therefore be used to correct the effective pixel area.

The simplest operation is to average the OB pixels and subtract that value from every pixel. Sensor vendors already handle the dark-current black level internally.

This process is real-time and automatic — you do not need to cover the lens!

The RAW data output still contains the **Pedestal, typically around 200**, as shown below.

![At 0 lux, OB shielded pixels subtract about 50 of dark current in real time, while RAW output retains Pedestal 200](/images/blc-ob-black-level-calibration/04.png)

The data sent to the ISP is:

```text
Sensor RAW = (optical signal - OB dark current) + Pedestal
```

## 3. What is BLC? The second subtraction

**BLC (Black Level Correction)** simply forces that small "ghost signal" a CMOS sensor still outputs under full black **back to zero**.

It is one of the most fundamental and critical modules in the ISP pipeline, sitting at the **very front** of the flow:

![ISP pipeline flow with BLC (Black Level Correction) as the first step after RAW input](/images/blc-ob-black-level-calibration/05.png)

The problem BLC solves is: **how to remove this non-zero voltage value in complete darkness.** Remember that this non-zero value is the **Pedestal, the black-level offset, around 200.**

Although the chip vendor says "we reserve a Pedestal of 200", on a real board:

- Small **LDO voltage differences between modules, supply noise, and PCB trace offsets**;
- mean one module may output a Pedestal of 198 while another outputs 205, and it can drift at high ISO.

Only by covering the lens completely — putting the **Effective Area in absolute darkness as well** — can ISP calibration software measure the true output noise floor of the entire effective area at the current gain/temperature (say 202), and write that 202 into the IQ file or EEPROM.

Without BLC, low-light or high-gain (High ISO) frames suffer severe color casts, black-level spikes, and even loss of image control.

![ISP-side static subtraction of the reserved Pedestal 200 plus R/G/B channel offset compensation yields true black 0](/images/blc-ob-black-level-calibration/06.png)

```text
Post-BLC data = Sensor RAW - BLC_Value
```

## 4. How to optimize black level

Getting black-level correction right cannot rely on software cleanup alone — **hardware sets the foundation, software cooperates**.

### 4.1 Hardware design (sets the ceiling)

- **Supply cleanliness and ultra-low-noise LDO:**
  For high-sensitivity sensors such as the IMX678, the dark-state tolerance is extremely tight (sub-millivolt). Use an ultra-low-noise, high-PSRR LDO (e.g. TPS7A9001 or equivalent) to keep supply noise down in the microvolt (µV) range.
- **Physical isolation of power domains:**
  Never tie the high-current pixel driver (VDDHPX), sensitive analog front end (VDDHDA), and comparator (VDDHCM) to one rail or a "daisy-chain" trace. Isolate them on the PCB with ferrite beads and independent decoupling capacitors to prevent transient current crosstalk from collapsing internal references. See [Decoding Sony CMOS Power Pin Names](/en/articles/sony-cmos-power-pin-naming/).

### 4.2 Driver and algorithm design (sets the floor)

- **Multi-frame averaging:**
  Raw data in full black contains random thermal noise. When calibrating the BLC curve, never sample a single frame — average at least 32 consecutive frames to obtain a stable pedestal.
- **Register and gain-mapping accuracy:**
  Check the driver's configuration for the sensor's internal OB clamp (Black Clamp) and high/low gain switching (HCG/LCG modes, analog vs. digital gain mapping). A mapping error can make black level spike wildly at high gain.
- **Avoid over-subtraction:**
  Whether hardware OB subtraction or ISP-side BLC, compensation must be precise — never subtract black level into negative values. Once low-end clipping occurs, shadow noise deteriorates completely.

> On the hardware side, besides PSRR and noise, also consider LDO power, dropout, and dynamic response — I will cover those in the next chapter. The software noise-reduction notes above still need validation; I will share conclusions once confirmed.

## 5. Wrapping up

Perfect black-level correction = **clean, independent analog power + tight IR light blocking + dynamic algorithms**

BLC is the **first gate** of the ISP pipeline.

- **Hardware** determines the **floor** of black level (supply purity, no IR leakage, no thermal gradient).
- **Software algorithms** determine the **ceiling** (dynamic tracking, four-channel balancing).

Only hardware/software co-design restores the truest, cleanest image quality in extremely low light.

### References

- Erdou Notes, *Black Level Analysis in Qualcomm ISP* — Chromatix practical block diagrams and engineering experience
- WeChat account "码尘飞扬社", *ISP Algorithm Deep Dive — BLC (Black Level Correction)* — principles, algorithms, code examples
- Bilibili "食鱼者" ISP algorithm lecture series, BV1AL411W7KT
- Reference repo: Gitee `ISPAlgorithmStudy`
- <https://blog.csdn.net/weixin_54429787/article/details/163475733>
- <https://blog.csdn.net/weixin_39559465/article/details/159396285>
