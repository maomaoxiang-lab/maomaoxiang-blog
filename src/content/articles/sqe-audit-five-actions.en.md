---
title: '"We Are a Small Factory, We Cannot Do That": Stop Using It as an Excuse for Out-of-Control Production (SQE Line Audit: BOM, IQC, SOP, Zoning & Traceability)'
description: 'A customer SQE audit checklist turned into five quality basics any small hardware factory can implement: complete BOM, incoming inspection (IQC), visual SOP, four-zone defect control, and SN-level test traceability.'
date: 2026-11-12
category: tools
lang: en
translationKey: sqe-audit-five-actions
tags: ['SQE audit', 'supplier quality engineer', 'IQC incoming quality control', 'BOM bill of materials', 'SOP standard operating procedure', 'production line zoning', 'defect control', 'test traceability', 'quality management', 'electronics manufacturing', 'mass production']
---

> Written for every hardware engineer who has ever thought, "Our factory is too small for all that."

## The Setup

A few days ago, our customer's SQE (Supplier Quality Engineer) came to our factory to follow the production line.

Not a walk-through — he stood right beside the workstation, watching us install a screw, plug in a cable, test a unit, and writing down every issue he found. By the time he left, the list was a full page long.

![Live temperature curve from an environmental / burn-in test chamber — test records are a key focus of an SQE line audit](/images/sqe-audit-five-actions/01.jpg)

Honestly, every single item on that page was simple on its own: incomplete BOM, no incoming inspection records, SOP not matching actual practice, defective units piled up on the line without labels, no test logs. Not one of them was "this technology is too hard for us." Every one was "we simply never did it."

I am not here to assign blame. I care about one question only: **if the SQE comes back next time, can we make that list shorter?**

So here are the five most basic actions I distilled from that experience. None of them is glamorous or advanced, but every one maps directly to a real failure we lived through.

## The Big Picture: Five Actions, One Chain

| # | Action | What you must have | Most common mistake |
|---|--------|-------------------|---------------------|
| 1 | Complete BOM | Covers PCBA (down to hardware version), mechanical parts, cables, screws, and firmware version | BOM lists electronics only; screws and cables rely on "the veteran remembers" |
| 2 | Incoming inspection (IQC) | Measured critical dimensions + inspection record | Goods go straight to the warehouse because "the supplier said it's fine" |
| 3 | SOP | A work instruction clear enough to understand from pictures | One SOP in the cabinet, another method on the line |
| 4 | Line zoning | Good / Defect / Pending / Rework zones + labels + red defect bin | Defectives mixed with good units, sorted by human memory |
| 5 | Test records | Per-unit test data traceable by serial number | "We tested it" — with no data and no signature |

These five form a chain: **BOM defines what exists, IQC ensures what arrived is right, SOP defines how to assemble, zoning keeps bad units out of good boxes, and test records make failures traceable.** Break any link and the chain fails.

## 1. BOM: If a Project Has No BOM, It Is Already a Mess

A BOM (Bill of Materials) is the bare minimum. If a project cannot produce one, it is disordered — not "might be," but **certainly is**.

The usual problem is a "half BOM": electronic parts are listed, everything else is missing. A BOM that can actually support production must cover at least these categories:

| Category | Level of detail required | Why |
|---------|-------------------------|-----|
| PCBA | Board number + **hardware version** (e.g. HW V2.1) | Mixing old and new revisions is a classic disaster: pads and component designators may not match |
| Mechanical parts | Part number + drawing revision + material + surface finish | The same housing can have different standoff positions after a mold revision |
| Cables | Gauge, length, connector model, crimping orientation | Cables are the "least part-like parts" and the easiest to reverse or miswire |
| Screws | Spec (e.g. M2×5) + quantity + workstation | M2×5 and M2×6 look nearly identical; the wrong one either pierces the shell or fails to clamp |
| Software | **Firmware version + compatible model** | Flashing V1 firmware onto a V2 board causes mysterious test failures |

Note that firmware belongs in the BOM too. Many engineers still treat BOMs as "hardware-only," but a wrong firmware flash costs just as much to debug on the line as a wrong screw.

**In short: the granularity of your BOM sets the error tolerance of your line.** Anything left vague in the BOM eventually turns into "the veteran will handle it" — and veterans take vacations.

## 2. Incoming Inspection: Parts Arrived — Do Not Send Them Straight to the Warehouse

Once the BOM is complete and parts are purchased, are we done?

No. **Incoming Quality Control (IQC) happens before stocking.** Different materials need different checks, but one principle applies: never take the supplier's "no problem" at face value.

Take CNC metal enclosures, the most common mechanical part in our factory: critical dimensions must be physically measured and fall within drawing tolerances. Which dimensions are critical? Look for "critical characteristic" callouts on the drawing — usually mating holes, locating holes, and mounting surfaces.

This is not a theoretical risk. We actually hit it: **a batch of CNC metal parts had locating holes designed at 3.3 mm but machined at 3.0 mm — 0.3 mm too small**, so they would not align with the mating part:

![Real photo of a defective locating hole on a CNC metal part: specified 3.3 mm but machined to 3.0 mm, marked with red circles](/images/sqe-audit-five-actions/02.jpg)

We only found out on the assembly line. The entire batch had to go back to the machine shop for re-cutting, with the line stopped halfway through. A plug gauge or caliper check at IQC would have caught it at the warehouse door — the cost of interception and the cost of rework differ by an order of magnitude.

<div class="chain">Incoming parts → IQC catch (caliper/plug gauge, minutes) ⇄ Escape to line → stop & investigate → whole batch re-machined (days)</div>

Equally important: **keep an inspection record.** Log the lot number, sample size, inspection items, measured values, pass/fail verdict, inspector, and date. It looks like bureaucracy on a good day, but when a supplier argues "our outgoing inspection was fine," that sheet is the only evidence in your hand.

## 3. SOP: Write It Until It Cannot Be Misread, and Add Photos

Many people think an SOP (Standard Operating Procedure) is a document for audits. Exactly the opposite — **an SOP is written for the line worker, for someone on day one who knows nothing.**

Two iron rules:

**First, make the SOP as detailed as possible.** Break down the motion: which part to pick, from which direction to insert, what "fully seated" looks like, how much torque to apply. Do not write "tighten the screw"; write "use the electric driver set to 1.5 ± 0.2 kgf·cm, tighten in diagonal order." Every place that says "operate by experience" is a future defect hotspot.

**Second, the SOP method and the worker's actual method must be the same.** This is the most insidious and most lethal issue: a polished SOP in the cabinet, and a completely different "field method" on the line. If the SOP says use a fixture and the worker skips it to save time, the SOP is not just useless — it is an embarrassment during an audit. Walk the line after issuing an SOP: **the worker's hands are the real version of the SOP.**

Add photos for every high-risk step:

- **Photos of the correct method**: fully seated, right orientation, latches clicked in;
- **Photos of the wrong method**: reversed, not seated, wrong part — with a red X.

One "wrong example + red X" photo beats three paragraphs of text. Human eyes spot visual differences far faster than textual ones.

## 4. Line Zoning: Where Defectives Pile Up Reveals Your Management Level

Walk onto a production line. Before looking at the equipment, look at the floor: how are materials, WIP, and defectives arranged? **Where defectives are stacked tells you the real management level of a factory.**

The baseline is four-zone separation:

| Zone | What goes there | Label |
|------|----------------|-------|
| Good | Passed finished goods / semi-finished units | Green sign |
| Defective | Units judged non-conforming | **Red sign + red defect bin** |
| Pending | Tested but not yet judged | Yellow sign |
| Rework | Repairable units awaiting fix | Blue sign |

Two supporting disciplines:

1. **Defectives must go into the designated zone** — typically a red defect bin right at the workstation. Drop defectives into the red bin immediately; never mix them with good units, boxes, or lots.
2. **Defectives must be logged** — which part, what defect, how many, which workstation found it. This is not paperwork: it is the data source for Pareto analysis. If one station accounts for 60% of defects for a week straight, the problem is obvious.

Without zoning, defectives mix into good boxes with high probability. If a customer opens a carton and finds one bad unit, the whole batch gets re-inspected — at ten times the cost.

## 5. Test Records: Traceability, and "Stopping the Blame" Instead of Assigning It

Every test needs a test record. The emphasis is not on "test," it is on "**record**."

A unit may pass through several tests before shipment: functional test, burn-in, and safety compliance (where applicable). Each must log: **timestamp, unit SN, test items, measured values, verdict, operator ID, and the firmware / hardware version at test time.**

Why so obsessive? Because **the point of records is traceability**. Three months later a customer reports a dead-on-arrival unit; look up its SN and you see which measurement was borderline, which firmware it ran, and which shift tested it. You can immediately decide whether it is an isolated case or a batch issue requiring a wider sweep. Without records, you can only throw up your hands and re-test the entire batch — or worse, never find the cause at all.

One underrated bonus: **test records also monitor the health of your test fixtures.** If one station's fail rate suddenly jumps from 2% to 20%, chances are the product is fine and the fixture or test script broke. Without records, you would never even see that signal.

## Going Deeper: Why Audits Obsess Over "Paperwork"

Many engineers seeing an audit for the first time wonder: why stare at files, records, and signatures? Is the product itself not what matters?

It does. But from the SQE's perspective, the question is not "is this batch good?" — it is "**can your system consistently produce good batches?**" Was this batch good by luck or by process? Without records, that question is unanswerable:

- No IQC records → incoming quality depends on supplier goodwill; no incident today does not mean none tomorrow;
- No SOP sign-off records → nobody controls how workers assemble; staff turnover collapses quality;
- No test records → defects cannot be traced; one small issue can quietly ship to a thousand units.

**No record means every step is a guess** — even if today's result happens to be good, you have no way to prove it will be good next time. An audit examines not the past, but your **repeatability**.

That is the real gap between R&D and production: R&D faces one prototype; production faces one thousand or ten thousand units, where every "probably fine" is amplified into a disaster.

## Closing: It Is Not "Can't Do It," It Is "Didn't Think It Through"

By now someone will say: we understand the theory, but we are a small factory — we cannot do all this.

My view: **this is not a question of scale, but of whether you have thought it through and actually want to do it.**

A BOM is a spreadsheet; IQC is a caliper plus a log sheet; an SOP is a few photos laid out in a document; zoning is four signs plus a red plastic bin; test records are a printed table. All five together likely cost less than one repaired machine. What is genuinely expensive is **the price of not doing them**: re-machining an entire batch, re-inspecting mixed lots, and losing a customer's trust when the SQE returns.

So next time an SQE stands beside your line, do not panic. Every item on his list is a rehearsal for a future batch accident. Turn that page into five actions, and turn those five actions into daily habit — that is the real value of a line audit.

## Further Reading

- [Burn-in Test Explained: Bathtub Curve, Arrhenius Equation & Infant Mortality Screening](/en/articles/burn-in-test-bathtub-curve/)
- [25×25mm RV1106G3 Core Board Power Design Deep Dive](/en/articles/rv1106g3-25x25-core-board/)

---

> **Author's note**: The methods in this article are distilled from the author's real experience hosting a customer SQE audit at their factory. These five actions are general electronics-manufacturing quality practices (BOM control, IQC, SOP, production zoning, test records); adapt the implementation to your own product and line. The specific defect case described was personally experienced and is not directed at any particular company or individual.
