# HCITEQ™ Assessment Scoring Methodology

This document explains how F-01 and A-01 calculate scores, and is explicit about which parts of the methodology come from *Beyond Epic 2* and which are implementation decisions made independently in the app. Use this as the basis for explaining or defending the scoring to clients, stakeholders, or reviewers.

## 1. Response scale

Every question uses a 5-point Likert scale: Strongly Disagree (1), Disagree (2), Neutral (3), Agree (4), Strongly Agree (5).

**Source:** This is a standard, well-established survey research method (Rensis Likert, 1932), not something specific to this book or app. It is the most common scale format used in organizational and attitude assessments, which is why it's a defensible, industry-standard choice rather than an invented one.

## 2. Reverse-scored items

About a third of the questions in each domain are phrased negatively (e.g., "Decisions get revisited repeatedly in meetings without reaching resolution"). For these, the raw answer is inverted before scoring: `adjusted = 6 - raw_value`. A "Strongly Disagree" (1) on a negative statement becomes a 5, so it points in the same direction as a positive question before anything is averaged.

**Source:** This is a standard survey design technique called reverse-coding, used to reduce acquiescence bias — the tendency of respondents to agree with statements regardless of content, especially in self-report surveys. It's not book- or product-specific; it's a recognized best practice in psychometrics.

## 3. Domain (section) scores

Each assessment is organized into domains — six for F-01, four for A-01. A domain's score is the average of its adjusted answers, scaled to 0–100:

```
domain_average = sum(adjusted_answers) / count(adjusted_answers)
domain_score_100 = round((domain_average / 5) * 100)
```

**Source:** The domains themselves (what's actually being measured) come directly from the book:
- **F-01** covers Leadership Alignment, Psychological Safety, Execution Readiness, Innovation Readiness, Decision Quality, and Organizational Trust — drawing on the "Five Conditions of Execution" (Ch. 3: Alignment, Ownership, Decision Flow, Information Flow, Risk Visibility) and language used throughout Ch. 13 and 15 for measures like "Leadership Alignment," "Decision Quality," and "Organizational Trust."
- **A-01** covers Decision-Making, Psychological Safety, Cross-Functional Trust, and Response to Failure — this maps directly and explicitly to the book's "Four Dimensions of Alignment" (Ch. 11).

The averaging/scaling math itself (mean of responses, converted to a percentage) is a standard, generic approach — not something the book specifies.

## 4. Overall score

**Current implementation:** the overall score is the average of *every individual question's* adjusted answer across the whole assessment, not an average of the domain scores:

```
overall_average = sum(all_adjusted_answers) / count(all_adjusted_answers)
overall_score_100 = round((overall_average / 5) * 100)
```

Because every domain in F-01 and A-01 currently has exactly six questions, this produces the same result as averaging the domain scores equally. **This is a coincidence of the current question counts, not a guarantee** — if a future assessment has domains with different numbers of questions, this method would implicitly give more weight to whichever domain has more questions, without that being an intentional design choice.

**Source:** This is purely an implementation decision in the app's code, not something derived from the book. If you want every domain to count equally toward the overall score regardless of question count (i.e., a true "average of domain averages"), that's a one-line change I can make — let me know if you'd like it applied.

## 5. Maturity bands

Scores are translated into four labels:

| Score range | Label |
|---|---|
| 85–100 | High Readiness |
| 70–84 | Moderate Readiness |
| 50–69 | Emerging Execution Risk |
| 0–49 | High Transformation Friction |

**Source:** These specific cutoffs (85 / 70 / 50) and label names were **not found in the book**. *Beyond Epic 2* references a conceptual "HCITEQ™ Maturity Scale" (Figure 11B, Ch. 11) that describes a progression "from reactive breakdown to adaptive execution under pressure," but the book does not publish specific numeric thresholds or these exact label names. These bands are proprietary to the app — reasonable and internally consistent, but they should be described as the product's own scoring design, not as a number pulled from the book. If asked to cite a source for the 85/70/50 cutoffs specifically, the honest answer is: they were set by the assessment's builders, not sourced from a published standard.

## 6. Comparable industry frameworks (for the maturity bands)

The book doesn't supply numeric thresholds, but there are two well-established, real industry frameworks worth citing if asked to justify having maturity bands at all — not as the literal source of the 85/70/50 cutoffs, but as precedent that stage/tier-based maturity scoring is standard practice, particularly in healthcare IT:

**HIMSS Digital Maturity Models (EMRAM, AMAM, INFRAM)** — HIMSS (the Healthcare Information and Management Systems Society) publishes staged maturity models specifically for healthcare IT, most notably EMRAM (Electronic Medical Record Adoption Model), scored Stage 0 through Stage 7, where Stage 6–7 represents fully embedded, outcome-linked digital maturity and Stage 0 means no EMR in place. This is the most directly relevant precedent available, since it's the dominant staged-maturity framework healthcare CIOs already recognize, and it validates the general idea of "stage-banded readiness scoring" in this exact industry. ([HIMSS EMRAM](https://www.himss.org/maturity-models/emram/))

**CMMI (Capability Maturity Model Integration)** — the most widely recognized general-purpose maturity model across industries, defining five levels: Initial, Managed, Defined, Quantitatively Managed, and Optimizing. It's the origin of the broader "maturity level" concept most business audiences already understand, even outside healthcare. Current version is CMMI V3.0 (2023). ([CMMI Institute](https://cmmiinstitute.com/learning/appraisals/levels))

**How to use this honestly:** neither framework defines your specific 85/70/50 cutoffs or your four label names — those remain HCITEQ's own scoring design. What these frameworks support is the *category* of what you're doing: staged/banded maturity scoring is standard, well-precedented practice in both healthcare IT specifically (HIMSS) and process improvement generally (CMMI). If pressed on where the exact numbers come from, the accurate answer is still "our own scoring design, informed by common practice in maturity assessment," not "sourced from HIMSS or CMMI directly."

If you want stronger, more literal grounding, two options: (1) explicitly reference HIMSS-style staging language in the product (e.g., calling out that your bands are "inspired by" or "modeled after" HIMSS-style maturity staging, if legally comfortable doing so), or (2) restructure to a 5-tier system that mirrors CMMI's five levels by name, which would let you cite CMMI directly rather than just by analogy. Happy to implement either if useful.

## 7. Summary — what's citable to what

| Element | Source |
|---|---|
| 5-point Likert scale | Standard survey methodology (Likert, 1932) |
| Reverse-coding to offset bias | Standard psychometric practice |
| Domain names & what they measure (F-01) | *Beyond Epic 2*, Ch. 3 (Five Conditions of Execution) + Ch. 13/15 |
| Domain names & what they measure (A-01) | *Beyond Epic 2*, Ch. 11 (Four Dimensions of Alignment) |
| Averaging formula (mean → percentage) | Generic/standard, not book-specific |
| Overall score = flat mean of all questions | App implementation choice (not book-sourced) |
| Maturity band cutoffs (85/70/50) and labels | App implementation choice (not book-sourced); staged/banded maturity scoring itself is precedented by HIMSS EMRAM (healthcare IT) and CMMI (general) |

If you're presenting this externally, the accurate framing is: *"The domains we measure and the framework behind them come directly from the Healthcare IT EQ model in Beyond Epic 2. The scoring mechanics — Likert scale, reverse-coding, and percentage conversion — follow standard survey research practice. The specific maturity thresholds are HCITEQ's own scoring design."*
