---
title: 'Decoding Sony CMOS Power Pin Names: VDDHCP, VDDHCM, DVDD, DIOVDD and H/M/L Voltage Domains'
description: 'What VDDHCP, VDDHCM, VDDHDA, VDDHPX, DVDD and DIOVDD mean on Sony CMOS sensors — and how to split power domains for low noise.'
date: 2026-08-04
category: chip
tags: ['Sony CMOS sensor', 'power pin naming', 'VDDHCP', 'VDDHCM', 'VDDHDA', 'VDDHPX', 'DVDD', 'DIOVDD', 'power domain', 'IMX678', 'PCB layout', 'sensor power']
lang: en
translationKey: sony-cmos-power-pin-naming
---

> Author: LLY · First published on WeChat
> Original: https://mp.weixin.qq.com/s/HXVYXKfx7kWWb_Atk2Kq7Q

While optimizing the IMX678 sensor's black level, I went back through the datasheet and found myself staring at VDDHCP, VDDHCM, DVDD, DIOVDD... quite a mouthful.

In schematics I often see all these differently named voltages tied together. So I dug into where each name comes from. Here is what I found.

## 1. Voltage levels (H / M / L)

The first letter (or an inline marker) in a power pin name usually maps directly to its **voltage domain**:

- **H (High, typically ~3.3 V):** drives analog circuits, the pixel matrix, high-voltage switches, and boost stages. The higher voltage guarantees signal **dynamic range** and drive capability. In the figure below, AVDD33 pins mostly carry an H, such as VDDHCP and VDDHDA.
- **M (Medium, typically ~1.8 V):** the chip's "bridge voltage", used for some analog circuits, legacy digital I/O, or internal conversion circuits. In the figure below, 1V8 net pins mostly carry an M, such as VDDMIO1 and VDDMIF.
- **L (Low, typically ~1.1 V - 1.2 V):** the **core digital voltage**, feeding millions of internal logic gates with an extreme focus on low power. In the figure below, 1V1 net pins mostly carry an L, such as VDDLCN and VDDLSC.

![IMX678 schematic showing AVDD33 / 1V1 / 1V8 rails and pin names VDDHCP, VDDHDA, VDDLCN, VDDMIO1](/images/sony-cmos-power-pin-naming/01.png)

## 2. The VDDHx pin family

Now for the high-voltage side. The abbreviations after VDDH map precisely to the core analog / pixel functional blocks inside the chip:

### 2.1 VDDHCP (CP = Charge Pump)

The transfer gates and reset transistors inside a pixel are mostly NMOS. NMOS has a threshold voltage drop (`Vth`), so to fully turn the switch on and drain the charge from the pixel photodiode (PPD), the gate-drive voltage must be relatively high.

### 2.2 VDDHCM (CM = Comparator)

The supply for the column-parallel comparators in the AFE/ADC — the heart of Sony's single-slope ADC. The stability of the comparator reference directly determines the chip's noise floor. Giving CM its own supply keeps ripple from other circuits out of this most sensitive analog front end.

### 2.3 VDDHDA (DA = Digital-to-Analog / Analog core)

Powers the internal DAC (digital-to-analog converter) and basic analog circuitry. It provides clean energy for key analog references such as the ramp generator.

### 2.4 VDDHPX (PX = Pixel Array)

PX stands for Pixel. It mainly supplies the row/column selection switches, reset circuitry, and surrounding control blocks of the pixel array.

## 3. DVDD & DIOVDD pins

Beyond the complex analog supplies, the digital side of Sony chips follows equally rigorous hardware logic:

### 3.1 DVDD (Digital VDD — digital core voltage)

- **Voltage level:** L (low-voltage domain, typically 1.1 V - 1.2 V)
- DVDD powers the sensor's internal Digital Core logic.
- Why such a low voltage? From the digital power equation `P = C*V²*f*α`, power scales with the square of voltage. Dropping the digital core to 1.1 V / 1.2 V sharply cuts chip heating and power, preventing heat from conducting into the pixel array as "thermal noise".

### 3.2 DIOVDD / VDDIO (Digital I/O VDD — digital interface voltage)

- **Voltage level:** M / H (typically 1.8 V or 3.3 V, most often 1.8 V)
- DIOVDD (sometimes labelled VDDIO) powers the chip's external communication interfaces: the digital portion of SPI/I2C control buses, GPIO reset pins, and so on.

## 4. Power map summary

A single map of Sony CMOS power pins (ballout colored by 3.3 V / 1.8 V / 1.1 V supply and ground groups):

![Sony CMOS sensor power ballout map, color-coded by 3.3 V, 1.8 V, 1.1 V supplies and ground](/images/sony-cmos-power-pin-naming/02.png)

| Name | Region | Typical voltage | Core function and hardware intent |
| --- | --- | --- | --- |
| **VDDHCP** | Boost drive | ~3.3 V | Powers the charge pump, raising gate-drive voltage to avoid `Vth` drop and improve dynamic range |
| **VDDHCM** | Analog ADC | ~3.3 V | Dedicated Column Comparator supply; directly sets the image noise floor |
| **VDDHDA** | Analog core | ~3.3 V | Supplies DAC / ramp generator and AFE analog core |
| **VDDHPX** | Pixel array | ~3.3 V | Supplies pixel matrix row/column drive and control switches |
| **DVDD** | Digital core | 1.1 V - 1.2 V | Digital Core logic supply; low voltage minimizes chip heating |
| **DIOVDD** | Digital I/O | 1.8 V / 3.3 V | I/O drive and communication interface supply; level matching and isolation from external bus noise |

Sony's power naming is remarkably disciplined, reflecting the hardware engineer's concern for **analog/digital separation**, **noise control**, and **power optimization**.

## 5. Wrapping up

From VDDHCP to DIOVDD, the naming of Sony CMOS sensor supplies is anything but arbitrary — it is **power-domain partitioning taken to the extreme**:

- High voltage (H) preserves signal quality and dynamic range;
- Low voltage (L) controls power and heat;
- Distinct names (CP / CM / DA / IO) enforce physical isolation and noise suppression.

Once you know this naming logic, the next time you lay out a schematic, route a PCB, or place decoupling capacitors, you will know which capacitor belongs closest to which pin and which trace needs to be wider and isolated.

![IMX678 reference design power and decoupling layout: AVDD33, DVDD 1.1 V, OVDD 1.8 V supplied in groups](/images/sony-cmos-power-pin-naming/03.png)

Next up: the ultimate guide to black-level optimization for starlight night-vision sensors such as the IMX678 and IMX585. Related reading: [Black Level Correction (BLC) and Optical Black (OB) Explained](/en/articles/blc-ob-black-level-calibration/) and [Fixing IMX678 Horizontal Banding and High BLC Black Level](/en/articles/imx678-banding-black-level-power-fix/).
