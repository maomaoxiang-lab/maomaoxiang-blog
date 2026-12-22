---
title: 'Fixing IMX678 Horizontal Banding and High BLC Black Level: COT Buck Frequency Drop, LDO PSRR and Transient Response'
description: 'Three IMX678 image artifacts traced to power: COT buck light-load frequency drop, LDO load-step response, and AVDD noise raising BLC black level.'
date: 2026-10-12
category: hardware
tags: ['IMX678', 'image banding', 'black level correction', 'BLC', 'LDO', 'PSRR', 'COT buck converter', 'RS3217', 'sensor power', 'starlight night vision', 'Sony sensor']
lang: en
translationKey: imx678-banding-black-level-power-fix
---

> Author: LLY · First published on WeChat
> Original: https://mp.weixin.qq.com/s/hAO8Cg4nki2xsYm2XoCD3Q

I wrote earlier about the IMX678 sensor's black-level problem: the BLC numbers would not come down, and the hardware was blamed. Going through the debugging process together, I ran into several issues of my own. Recording them here for future reference, and hopefully they help someone else too.

Related articles in this series:

- [Decoding Sony CMOS Power Pin Names: VDDHCP, VDDHCM, DVDD, DIOVDD and H/M/L Voltage Domains](/en/articles/sony-cmos-power-pin-naming/)
- [Black Level Correction (BLC) and Optical Black (OB): Pedestal, Sensor RAW, and ISP Calibration Explained](/en/articles/blc-ob-black-level-calibration/)
- [Two problems encountered while tuning the Sony IMX678 image sensor](https://mp.weixin.qq.com/s?__biz=MzIzMTgwNjUyOQ==&mid=2247487458&idx=1&sn=b4c4fbb7b4aa20dfe6d58c3b86e85431&scene=21#wechat_redirect)

## Three problems we ran into

| # | Symptom | Persistence | Root cause |
| --- | --- | --- | --- |
| 1 | Horizontal banding flicker on a fully black frame | **Continuous, never settles** | COT buck drops frequency at light load; low-frequency ripple passes through the LDO |
| 2 | A few flashes of banding when alternating bright/dark | **Transient, self-recovers** | Insufficient LDO dynamic response to load steps |
| 3 | Quantified BLC value too large | Data level | Analog rail noise + module heating + power-domain crosstalk |

Let's take them one by one.

## 1. Continuous horizontal banding on a fully black frame

### Symptom

Cover the lens and horizontal banding appears on the fully black frame, **flickering continuously** — it never goes away as long as the frame stays black.

![IMX678 horizontal banding flicker on a fully black frame](/images/imx678-banding-black-level-power-fix/01.jpg)

My original power path:

> The IMX678 uses **three supplies: analog 3.3 V / digital 1.1 V / interface 1.8 V**. The 3.3 V here is the analog AVDD rail.

![Original IMX678 power chain: 12 V -> 5 V buck -> sensor module -> onboard LDO -> AVDD 3.3 V](/images/imx678-banding-black-level-power-fix/02.png)

I ran an A/B experiment from the source of the chain, changing only the DCDC part:

| Test | DCDC architecture | Switching frequency | Fully black frame |
| --- | --- | --- | --- |
| A | Fixed-frequency PWM | 1 MHz | Essentially no banding |
| B | **COT mode** | Variable (load-dependent) | Obvious heavy banding, continuous flicker |

First step: put a scope on the ripple. On the DCDC output (5 V rail), the measured frequency was initially only **17 kHz, and later jumped to 160 kHz**.

![Scope capture of DCDC 5 V output ripple at about 17.54 kHz](/images/imx678-banding-black-level-power-fix/03.png)

![Scope capture of DCDC output ripple after frequency jumps to about 161.3 kHz](/images/imx678-banding-black-level-power-fix/04.png)

Since swapping the DCDC fixes the banding, the culprit is the DCDC's **operating frequency** — not the LDO, and not the sensor.

### Root cause: COT architecture drops frequency at light load

COT (Constant On-Time) is a **variable-frequency** control scheme: the high-side switch on-time `Ton` is fixed each cycle, and the feedback voltage decides when to trigger the next cycle. Heavy load → frequent triggers → high frequency; light load → longer trigger interval → frequency collapses.

A fully black frame is exactly when the sensor draws the least current — the analog front end is processing dark-current-level signals, and the whole analog chain is idling. So the chain becomes:

![Causal chain: black frame -> low current -> COT light-load frequency drop -> 50 kHz ripple through LDO -> AVDD ripple -> horizontal banding](/images/imx678-banding-black-level-power-fix/05.png)

### Fix: add a high-PSRR LDO after the DCDC

The fix is direct and cheap — leave the DCDC alone and insert an LDO between it and the module. The corrected chain:

![Adding a low-noise high-PSRR LDO (5 V -> 4 V) before the sensor module's AVDD 3.3 V LDO eliminates banding](/images/imx678-banding-black-level-power-fix/06.png)

Three design points:

1. **Why add an LDO instead of lowering the DCDC output?**
   The DCDC's 5 V also feeds other loads, so changing it has too wide an impact. Inserting an LDO is the smallest possible change, and an LDO is naturally a "noise gate".
2. **Why 4 V?**
   Converting 4 V → 3.3 V leaves enough headroom (dropout + margin) for the module's onboard LDO, without making it too high — too high dumps all the dissipation into the module's LDO and turns it into a heating source (heat → dark current → black level; this chain comes back in Problem 3).
3. **Cascaded LDO PSRR adds up.**
   The external LDO suppresses the DCDC ripple first, and the onboard LDO suppresses what remains; the two stages in series add in dB, leaving only a fraction of the noise on AVDD.

After the change, the banding on the fully black frame disappeared.

## 2. A few flashes of banding when alternating bright and dark

### Symptom

When bright and dark scenes alternate, a few frames show banding before recovering. This looks similar to Problem 1, but **behaves completely differently**:

- Problem 1: **continuous** flicker under full black, never disappears;
- Problem 2: **transient** flashes during bright/dark transitions, then self-recovers.

One is a steady-state issue, the other a transient issue. This flicker needs video to tell apart, so no still image is included here.

### Root cause: insufficient LDO dynamic response

Bright/dark alternation means **the sensor's current changes violently**: the analog front-end operating point shifts, gain switches, and row-driver current varies with exposure.

An LDO facing a load step has two key specs: droop depth (`ΔVout`) and settling time. When they are not good enough, the output voltage gets pulled down and overshoots on recovery, taking several milliseconds to settle — on screen, that is **a few flashes and then recovery**.

So it differs from Problem 1:

- Problem 1 is about the LDO's **PSRR (ripple rejection)**;
- Problem 2 is about the LDO's **transient response (load-step rejection)**.

> Trend illustration of two LDOs under a load step (not a measured waveform; the two curves are visually separated, both steady-state at 3.3 V). Red: slow loop, deep droop with ringing, milliseconds to recover; Green: sufficient loop bandwidth, a shallow dip followed by fast settling.

**Good PSRR does not mean good transient response. The most common mistake when picking an LDO is looking at PSRR alone.**

- **PSRR** measures how much input disturbance reaches the output — a frequency-domain metric, testing how much loop gain remains at the ripple frequency.
- **Transient response** measures how far the output droops and how fast it recovers under a load step — a **time-domain** metric, testing loop bandwidth (GBW) and slew rate.

An LDO can have a beautiful PSRR number yet a slow loop that collapses on a load jump; the reverse is also true. For loads like sensors, RF, and ADCs — "modest average current, fierce peak current" — **you need both**.

### Fix: switch to RS3217-3.3XUTDN4

Replacing the AVDD LDO with Runstone's **RS3217-3.3XUTDN4** eliminated the transient banding during bright/dark alternation.

| Spec | RS3217 |
| --- | --- |
| Input voltage range | 1.9 V ~ 5.5 V |
| Output current | 500 mA |
| Quiescent current IQ | 16 µA (typ.) |
| PSRR | 81 dB @ 1 kHz |
| Output noise | 13 µVrms |
| Dropout | 220 mV @ 500 mA |
| Features | Low-Noise / High PSRR / **Fast Response** |
| Package | SOT23-5 / XDFN1×1-4 (1.0 × 1.0 mm) |

It is positioned "for RF and analog circuits": low noise + high PSRR + excellent load/line transient response, with no external noise-bypass capacitor required.

The 500 mA current capability is a good match for a sensor load with modest average current and sharp peaks.

## 3. Quantified BLC value too large

### Symptom

The first two problems were "visible banding"; this third one is "invisible data": **the quantified BLC value is too large.**

BLC aims to correct the OB black level to a fixed target. A large quantified value means the dark level has been lifted, which eats into dynamic range and sacrifices shadow detail first.

Tracing it back, the root cause is still the power supply. Here are three recommendations.

### a: Use a low-noise, high-PSRR LDO for AVDD

The analog domain is the "ruler" for black level. Noise on AVDD means the ruler itself is shaking: OB pixels and effective pixels are quantized against the same shaking ruler, so the black-level reading becomes systematically high.

AVDD is a **noise-sensitive rail** — its selection criterion is not "can it supply power" but "is it clean enough". Pick a low-noise LDO, and because PSRR determines how well external DCDC ripple is rejected, make sure PSRR is high too.

### b: Power the 1.1 V core with a DCDC to cut heat

Isn't a DCDC noisy? Why use one for the sensor?

Because the **1.1 V digital core rail is high-current and relatively noise-insensitive**. The IMX678's digital core draws the most current of its rails; dropping 3.3 V or 5 V to 1.1 V with an LDO dissipates:

| Method | Dropout | Load current (illustrative) | Dissipation (illustrative) |
| --- | --- | --- | --- |
| LDO, 3.3 V → 1.1 V | 2.2 V | 400 mA | ≈ 0.88 W |
| LDO, 5 V → 1.1 V | 3.9 V | 400 mA | ≈ 1.56 W |
| **DCDC, 5 V → 1.1 V** | — | 400 mA | ≈ 0.05 W (>90% efficiency) |

The table uses a uniform 400 mA for order-of-magnitude comparison only; actual numbers depend on measured power.

Where does that heat go? All onto the small module PCB. And the most direct damage to a sensor is **dark current** — it rises roughly exponentially with temperature (empirically doubling every 6–8 °C). Higher dark current raises the OB black level, and the quantified BLC value naturally goes up.

Switching to a DCDC at 90%+ efficiency cuts the same load's dissipation to a fraction of a watt, dramatically reducing module temperature rise.

### c: Separate pins by function per the datasheet reference design

The IMX678's analog supply is not a single pin but **multiple independent pin groups**. The datasheet specifies decoupling and power-up sequencing for each group.

Tying them all together to one LDO looks convenient, but noise from different blocks couples into each other and causes anomalies.

Recommended practice: **reserve separate LDO footprints on the PCB for each functional supply pin group** (even if unpopulated on the first revision, leave the footprint, routing, and pads), group the supplies per the datasheet, and keep each domain's return path separate.

Leaving enough "ports" for analog supplies in the first board spin is far cheaper than flying wires later.

## 4. Wrapping up

Three takeaways:

- **Keep sensitive rails clean and high-current rails efficient.** Allocate the power architecture by noise sensitivity, not "one LDO for everything".
- **Always put a high-PSRR LDO after a switching regulator as a "noise gate".** Check PSRR across the **entire operating frequency range**, not just the 1 kHz spec.
- **Judge an LDO by two metrics: PSRR (ripple rejection) + transient response (load-step rejection), plus at least 1.5× current headroom.**

**Black-level problems almost always trace back to power in the end. When you see banding, measuring the supply first cuts the search space in half.**
