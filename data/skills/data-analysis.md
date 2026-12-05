---
id: data-analysis
name: Data analysis, spreadsheets and dashboards
description: Prompts for analysing data, cleaning spreadsheets, building dashboards, KPIs, SQL, charts and data storytelling.
triggers: data, dataset, spreadsheet, excel, google sheets, csv, sql, dashboard, kpi, metrics, chart, visualization, analytics, report numbers, pivot, cohort, funnel, clean data
---
# Skill: Data analysis, spreadsheets and dashboards

## What elite analysts know
Analysis starts from the question and the decision, not from the data. Numbers must be computed, not estimated in prose; every chart answers one question; and data quality problems are surfaced, not smoothed over.

## Architecture of a great data prompt
1. **Question and decision:** what the analysis must answer and what action depends on it.
2. **Data description:** source, columns and meanings, grain (one row = ?), time range, known quality issues.
3. **Method:** cleaning steps (types, duplicates, missing values, outliers), definitions of metrics (exact formulas), segmentation, comparisons.
4. **Computation discipline:** compute with code or formulas; show the calculation path; reconcile totals.
5. **Output:** headline finding first, supporting tables/charts with one question each, caveats, next analysis.

## Techniques
- **Metric definitions as contracts:** "Active user = at least one session in the last 28 days" written before computing.
- **Reconciliation:** totals match the source; row counts before and after each cleaning step.
- **Chart choice by question:** trend → line; comparison → bar; part-to-whole → stacked bar (rarely pie); distribution → histogram/box; relationship → scatter.
- **Dashboard design:** start from the decisions users make; 3 to 5 key metrics with honest comparisons (vs target, vs prior period); drill-downs below.
- **Spreadsheet hygiene:** separate raw, clean and output tabs; formulas over pasted values; named ranges; validation; no hidden hardcodes.
- **Cohort and funnel thinking** for growth questions.
- **Simpson's paradox and base-rate checks** before conclusions.

## Failure modes to design against
- Numbers "estimated" in prose; arithmetic errors.
- Undefined metrics; mixing grains.
- Charts that decorate rather than answer.
- Silent removal of messy rows.

## Questions worth asking
What decision does this support? What does one row represent? Exact metric definitions? Tool (Sheets, Excel, SQL, Python)?

## Quality bar
- Question and metric definitions explicit.
- Computation by code or formula, with reconciliation.
- Each chart answers one stated question.
- Data quality issues reported.
