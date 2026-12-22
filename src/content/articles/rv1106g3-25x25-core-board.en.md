---
title: 'Designing a 25×25 mm RV1106G3 Core Board: Schematic Breakdown'
description: 'A 25×25 mm RV1106G3 core board schematic walkthrough: split DCDC power rails, VCCIO domains, clock/reset, and 1.8 V switching for UHS-I SD cards.'
date: 2026-11-18
category: hardware
tags: ['RV1106G3', 'core board', 'power design', 'VCCIO', 'BTB']
lang: en
translationKey: rv1106g3-25x25-core-board
---

> Author: LLY · First published on WeChat
> Original: https://mp.weixin.qq.com/s/M64RXKSqiq5xA_po7_xEMg

A customer recently needed a low-cost solution capable of driving a 640×512 uncooled infrared sensor.

Because it provides MIPI and USB interfaces, I recommended the RV1106 — but the board had to be very small, and I could not find anything suitable off the shelf on Taobao.

Most available development boards were from Luckfox, measuring 30×30 mm, which exceeded the customer's requirement.

![Luckfox Core1106 development board, 30×30 mm footprint](/images/rv1106g3-25x25-core-board/01.png)

So I designed a 25×25 mm core board. I will break its schematic into three parts: **minimal system → peripheral interfaces → power domains**.

![RV1106G3 core board highlights: 1.2 GHz Cortex-A7, 1 TOPS NPU, 256 MB DDR3L, 25×25 mm](/images/rv1106g3-25x25-core-board/02.png)

## 1. RV1106G3 key specifications

As usual, start with the overall chip specifications: Cortex-A7 + in-house NPU + ISP 3.2 + integrated DDR3L, in a QFN128 package.

| Item | RV1106G3 specification |
| --- | --- |
| CPU | Arm Cortex-A7 @ 1.2 GHz, 32K/32K L1, 128 KB L2 |
| NPU | 4th generation, 1 TOPS INT8 (up to 2 TOPS INT4), int4/int8/int16 mixed |
| ISP | 3rd generation ISP 3.2; G2 is 5 MP@30 fps; **G3 is officially rated at 8 MP@15 fps** |
| Memory | Integrated 16-bit DDR3L **256 MB** (G3), no external DDR required |
| Video | H.264/H.265 hardware encoding, up to 1080p@30 fps |
| Camera interface | MIPI CSI-2 4-lane ×1 or 2-lane ×2; 16-bit DVP |
| Network | 10/100M Ethernet controller **+ integrated PHY** |
| Others | USB 2.0 OTG, RGB666 18-bit, UART×6, SPI×2, I2C×5, PWM×12, SARADC×2 |
| Package | QFN128, 12.3×12.3 mm, 0.35 mm pitch |

## 2. Minimal system: power

For power, I did not copy Luckfox's EA3036C — a 3-channel PMIC with 2.7–5.5 V input and three synchronous bucks.

Instead I used a split, discrete power-rail scheme. Each rail is listed below.

### 2.1 VDD_0V9

Because the peak current is high, this rail uses a DCDC converter, switched to the smaller-footprint TMI31602H.

It is a 2.3 MHz current-mode buck converter whose topology supports 100% duty cycle operation for low-dropout operation.

In testing, the part showed extremely low output ripple. The high switching frequency allows a smaller inductor, optimizing board area while maintaining high efficiency.

![VCC5V0_SYS to VDD_0V9 buck using TMI31602H, with R14 jumper option](/images/rv1106g3-25x25-core-board/03.png)

It mainly supplies the GPU & logic, with peak current up to 1.6 A. Do not casually remove capacitors from Rockchip's reference design.

![RV1106G logic & NPU supply pins and decoupling capacitors](/images/rv1106g3-25x25-core-board/04.png)

### 2.2 VDD_ARM

VDD_ARM powers the Arm Cortex-A7 core and supports DVFS (dynamic voltage and frequency scaling). It is powered by an independent DC-DC rail with a peak current of 400 mA.

It uses the same DCDC chip as above, keeping the dynamic voltage-scaling circuit. The actual output voltage is calculated from the formula in the upper right of the schematic: `Vout = 1 - (1 - 0.8) * Duty`.

Feel free to work out the numbers yourself.

![VCC5V0_SYS to VDD_ARM buck with dynamic voltage-scaling network](/images/rv1106g3-25x25-core-board/05.png)

In a lower-cost design, the CPU rail can use a fixed voltage with a capped maximum clock frequency, and be merged with the LOGIC & NPU rail to eliminate one buck circuit.

That is why I reserved the R14 jumper resistor in the VDD_0V9 schematic above: both rails can be combined into a single supply to save cost.

Do not casually remove the decoupling capacitors from the reference design below. Place them close to the chip pins, and drop return vias right next to them into the ground plane.

![VDD_ARM CPU_DVDD supply pins and decoupling capacitors](/images/rv1106g3-25x25-core-board/06.png)

### 2.3 VCC_DDR

The DDR is integrated into the chip, so this rail also uses an independent DC-DC supply with a peak current of 400 mA. The ripple requirement is ±5%.

![RV1106G DDR controller supply pins: VCC_DDR and VCC_1V8](/images/rv1106g3-25x25-core-board/07.png)

The converter is the same as above, but set the feedback resistors for 1.362 V — do not get this wrong.

![VCC5V0_SYS to VCC_DDR with TMI31602H, default 1.362 V output](/images/rv1106g3-25x25-core-board/08.png)

I saw someone on LCSC Open Source use 1.8 V and it apparently still booted. If you are designing your own board, pay close attention to this.

![LCSC Open Source discussion about running DDR at 1.8 V](/images/rv1106g3-25x25-core-board/09.png)

I checked the datasheet specifically: the recommended value is 1.35 V, with an absolute maximum of 1.45 V. Always cross-check reference designs.

![Rockchip datasheet recommended operating conditions: DDR_VDDQ 1.35 V typical, 1.45 V max](/images/rv1106g3-25x25-core-board/10.png)

### 2.4 VCC_1V8 and VCC_3V3

1.8 V and 3.3 V serve as GPIO supplies for different power domains. Some domains are 3.3 V only, while others are configurable.

For example, the VCCIO1 domain is 3.3 V only, as shown below:

![VCCIO1 power domain schematic, 3.3 V only](/images/rv1106g3-25x25-core-board/11.png)

VCCIO3, VCCIO4, and VCCIO5 can each be configured for either 1.8 V or 3.3 V. See below:

![VCCIO5 / VCCIO6 / VCCIO7 power domains and BTB breakout](/images/rv1106g3-25x25-core-board/12.png)

The VCCIO5 domain mainly covers the SDIO interface. It is populated for 1.8 V by default, but is routed out through the BTB connector so a different voltage level can be selected on the carrier board.

VCCIO6 is tied to different rails via resistor options on the schematic; here it defaults to 3.3 V.

VCCIO7 mainly covers the camera MIPI interface. It defaults to 1.8 V and must not be powered at 3.3 V, as shown below:

![VCCIO7 MIPI CSI power domain, 1.8 V only](/images/rv1106g3-25x25-core-board/13.png)

To fit everything on the board, I replaced the GPIO DCDC with the SY98001, an integrated-inductor DCDC converter. I introduced it in a previous article: [Using a DCDC as an LDO: how Silergy SY98001 saved my 25×25 mm core board](https://mp.weixin.qq.com/s?__biz=MzIzMTgwNjUyOQ==&mid=2247487649&idx=1&sn=107e8d34953033baff22367c63923188&scene=21#wechat_redirect)

![SY98001RCC generating VCC_1V8](/images/rv1106g3-25x25-core-board/14.png)

![SY98001RCC generating VCC_3V3](/images/rv1106g3-25x25-core-board/15.png)

That covers the power section. For full detail, refer to Rockchip's official reference design.

## 3. Minimal system: crystal and reset

The external clock crystal is 24 MHz. The load capacitors must match the crystal's load capacitance, and C0G/NP0 dielectric is recommended.

Use a 4-pin SMD crystal, with both GND pads solidly connected to ground to improve the system clock's ESD immunity. Choose a crystal with frequency tolerance within ±20 ppm.

An active oscillator is also possible, but it must be powered from 1.8 V.

![24 MHz crystal circuit with 18 pF C0G capacitors and 4-pin ground pads](/images/rv1106g3-25x25-core-board/16.png)

There is also a 32.768 kHz crystal for the RTC circuit, as shown below:

![32.768 kHz RTC crystal circuit](/images/rv1106g3-25x25-core-board/17.png)

The chip integrates a POR (Power-on Reset) circuit. As shown below, pin 66 is pulled up to VCC_3V3 through resistor R1110 and feeds the internal NPOR voltage comparator; capacitor C1114 provides debounce/filtering.

![NPOR reset circuit with R1110 pull-up and C1114 debounce option](/images/rv1106g3-25x25-core-board/18.png)

## 4. VCCIO4

VCCIO4 deserves a separate note: it also supports **both 1.8 V and 3.3 V modes**, because I need the SDIO interface under VCCIO4 to drive an external SD card.

To support high-speed SD card modes, **VCCIO4 is routed out through the BTB connector instead of being hardwired to a fixed voltage on the core board**.

On the external carrier board, I added a VCCIO4 / SD-card supply switching circuit, shown below:

The default 3.3 V only supports DS/HS (25/50 MHz). To reach high-speed modes such as UHS-I / SDR104, the signal level must be switched to 1.8 V.

![VCCIO4_SD 1.8 V / 3.3 V supply switching circuit on the carrier board](/images/rv1106g3-25x25-core-board/19.png)

## 5. Wrapping up

That wraps up the schematic walkthrough. Here are the three design takeaways for this 25×25 mm core board:

1. **Partition power by noise and current:** discrete DCDCs for core rails to preserve efficiency, integrated-inductor modules for memory/IO to save area, and a GPIO reserved on VDD_ARM for dynamic voltage scaling.
2. **Break out all interfaces via BTB:** no castellated holes — a flat bottom side and high-density pins instead, carrying MIPI, Ethernet, USB, and storage.
3. **Keep power domains configurable:** VCCIO4 is brought out so the same board can work with legacy 3.3 V cards as well as 1.8 V high-speed cards.

Finally, two photos of the actual board. Get in touch if you need one.

![Front and back of the 25×25 mm RV1106G3 core board](/images/rv1106g3-25x25-core-board/20.png)
