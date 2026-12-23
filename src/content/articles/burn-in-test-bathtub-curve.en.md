---
title: 'Functionality Passed and No Bugs — Ready to Ship? The Truth Behind Burn-in Testing (Bathtub Curve & Arrhenius Equation)'
description: 'Functionality passed and no bugs — ready to ship? Learn how the bathtub curve explains early failures, how the Arrhenius equation drives accelerated aging, and how burn-in cuts field failures from 1–3% to under 100 PPM.'
date: 2026-12-23
category: tools
lang: en
translationKey: burn-in-test-bathtub-curve
tags: ['burn-in test', 'bathtub curve', 'infant mortality', 'Arrhenius equation', 'accelerated aging', 'early failure rate', 'reliability testing', '100 PPM', 'environmental stress screening']
---

Every hardware team has the same wish: functionality is verified, no bugs remain, so ship it right away.

Then reality hits — the unit ran perfectly in the lab, but fails at the customer's site one week later.

What follows is complaints, RMAs, rework, and a damaged reputation.

How do we reduce that risk? Let's talk about **burn-in testing**.

## 1. Why Torture a Product? To Screen Out "Infant Mortality"

Some engineers worry: doesn't burn-in shorten the product's lifespan?

No. Burn-in is not meant to wear a product out — it exists to filter out units that are **born defective** before they ever leave the factory.

In reliability engineering there is a well-known **bathtub curve** (also called the failure rate curve):

![Bathtub curve showing infant mortality, useful life, and wear-out failure phases](/images/burn-in-test-bathtub-curve/01.png)

Electronic products face their highest failure rates in two periods:

- **Infant mortality (early failure period, right after shipment):** component defects, loose connectors, poor soldering, or weak parts.
- **Wear-out period (after years of service):** parts genuinely reach the end of their life.

The logic of burn-in is simple: **since early failures are unavoidable, reproduce years of customer use inside the factory using elevated temperature and electrical stress.**

Think of it as a boot camp. Units with hidden weaknesses fail early inside the test room, while the survivors enter the most stable phase of their life — the "useful life" plateau. Truly, a transition from **Burn to Born**. Only then is it reliable to ship.

## 2. "A Day in Heaven, a Year on Earth": The Science of Accelerated Aging

Customers ask for a 10-year product life. We obviously cannot test for 10 years before shipping, so we need to compress time.

Enter the **Arrhenius Equation**:

> Arrhenius equation: `k = A · e^(−Ea / RT)`

![Arrhenius equation k = A·e^(-Ea/RT), with A as a constant, Ea as activation energy, and R as the gas constant](/images/burn-in-test-bathtub-curve/02.png)

Here `k` is the reaction rate constant, `A` is the pre-exponential constant, `Ea` is activation energy, `R` is the molar gas constant, and `T` is absolute temperature. The reaction rate grows exponentially with temperature, so the curve gets steeper and steeper:

![Reaction rate constant k rising exponentially with temperature T](/images/burn-in-test-bathtub-curve/03.png)

A common engineering rule of thumb: **every 10°C rise roughly doubles the rate of chemical and physical degradation inside electronic components (Q10 ≈ 2)**.

For example, take a device rated for 10 years at 25°C. Place it in a 60°C chamber with full-load current and frequent power-cycling stress, and **24 hours of that "trial by fire" can equal months or even a year of normal home use**.

That is the "day in heaven, year on earth" effect: high stress compresses latent failures that would otherwise surface years later into a few hours before shipment.

> Note: The "doubling per 10°C" rule and the "24 hours ≈ months to a year" equivalence are engineering estimates. The actual acceleration factor depends strongly on the component's activation energy `Ea` and stress conditions. For qualification testing, calculate AF (Acceleration Factor) from measurements or datasheets rather than applying a blanket rule.

## 3. If It Survives Burn-in, How Low Is the Failure Rate?

"If a unit passes burn-in, is it safe?"

**Effectively yes — the probability of trouble is very low.**

Consider typical industry figures:

| Case | Early-life failure rate | What it means |
| --- | --- | --- |
| Without burn-in | ~1%–3% | Out of every 100 shipped units, 1–3 may trigger warranty rework |
| With rigorous burn-in screening | Typically under 100 PPM (0.01%) | In a mature process, weak units are screened out in-house |

**Dropping from 3% to 0.01% is roughly a 300× reduction — that is the value of burn-in testing.**

## Wrapping Up

Burn-in is not a waste of electricity or a drain on equipment life. It is **mine clearing**.

One or two days of power and test cost buys customer trust and brand reputation. Those extra 20 hours are the moat around your brand.

**Leave the problems in the factory, deliver the quality to the customer.** That is the most basic integrity of building hardware.

## Further Reading

- [The Day the Customer's SQE Walked Our Line: BOM, IQC, SOP, Zoning & Traceability](/en/articles/sqe-audit-five-actions/)
- [25×25mm RV1106G3 Core Board Power Design Deep Dive](/en/articles/rv1106g3-25x25-core-board/)
