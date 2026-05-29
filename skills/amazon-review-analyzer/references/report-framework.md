# Report Framework

Use this framework when turning Amazon written reviews into business insight. It supports both low-star negative analysis and full written-review VOC analysis.

## Four Value Layers

### 人群场景

Who is using the product, in what situation, and whether the product fits that use case.

Examples:
- user type or environment
- problem severity
- expected use scenario
- mismatch between actual product and user expectation

### 功能价值

Whether the product delivers its promised core functions.

Examples:
- performance
- effectiveness
- feature reliability
- fit with listing claims
- product mechanism or design constraints

### 保障价值

Whether the user feels protected from purchase risk.

Examples:
- quality and durability
- safety
- authenticity
- delivery condition
- missing parts
- customer service, refund, warranty

### 体验价值

The user’s subjective experience across setup, usage, maintenance, cost, and emotional satisfaction.

Examples:
- ease of use
- setup or cleaning
- size, noise, brightness, smell, appearance
- refill/consumable costs
- price/value perception

## Priority Levels

- `P0`: High-frequency issue or directly harms core product promise/conversion. Needs product/listing/action-owner attention.
- `P1`: Meaningful issue that affects satisfaction or repeat purchase, but may be mitigated by expectation-setting, FAQ, support, or accessory changes.
- `P2`: Lower-frequency or segment-specific issue. Track and address if cheap to fix.

## Tagging Principles

- Tags should be objective topics, not emotional conclusions.
  - Good: `漏水/不防漏`, `虫种适配`, `到货瑕疵`
  - Weak: `用户很生气`, `产品很差`
- Tags should be specific enough to support action.
- One review can have multiple tags.
- Use the product’s listing claims to shape tags.
- Keep a separate `action` for each theme: what should Product, Listing, QA, Supply Chain, Customer Support, or Marketing do?

## Recommended Report Structure

1. Header: product name, ASIN, generated time.
2. Metrics:
   - Amazon global ratings
   - estimated low-star ratings
   - written-review sample size
   - 1/2/3-star sample distribution
   - verified purchase count
3. Method and limitations.
4. Core conclusion.
5. Four value layer summary.
6. Theme ranking table.
7. Business action table.
8. Theme detail sections with typical review excerpts.
9. Crawl log.
10. Final caveat that written-review analysis does not cover all global ratings.

## Multi-ASIN Report Structure

When the user provides two or more ASINs, generate both individual product reports and a separate cross-product summary report.

### Per-product reports

Use the standard report structure for each ASIN. Each product must be understandable on its own, with its own sample size, star distribution, theme ranking, excerpts, limitations, and action items.

### Cross-product summary report

Use this structure:

1. Header: compared ASINs, mode, generated time.
2. Comparison metrics:
   - product title and ASIN
   - price and variant when available
   - Amazon rating average and global ratings
   - estimated low-star ratings
   - written-review sample size
   - verified purchase count
3. Executive conclusion:
   - best-performing product from a review-risk perspective
   - highest-risk product
   - most important category-wide opportunity
4. Shared theme comparison:
   - themes appearing across multiple products
   - count and sample share per ASIN
   - what the common theme means for the category
5. Product-specific theme comparison:
   - issues or strengths that are unusually concentrated in one ASIN
   - whether they point to product design, listing expectation, packaging/QA, or support
6. Star-level comparison:
   - in `negative` mode, compare 1/2/3-star pain points by ASIN.
   - in `full` mode, compare 4/5-star satisfaction drivers and 1/2/3-star dissatisfaction drivers by ASIN.
7. Action roadmap:
   - `Shared`: category-level fixes or listing clarifications.
   - `Product-specific`: actions for individual ASINs.
   - `Test`: hypotheses to A/B test in listing images, bullets, A+ content, or ads.
   - `Monitor`: issues to track in future review pulls.
8. Final caveat:
   - Cross-ASIN comparisons are based on available written-review samples and may be affected by sample size, review age, variant mix, and Amazon/Woot availability.

## Full Review Mode Additions

When analyzing all written reviews, add these sections:

1. **Satisfaction drivers**
   - What 4/5-star reviewers repeatedly praise.
   - Which claims appear validated by real users.
   - Which use cases produce the happiest users.

2. **Dissatisfaction drivers**
   - What 1/2/3-star reviewers reject.
   - Which expectations or scenarios lead to disappointment.
   - Which issues are product defects vs expectation mismatch.

3. **Star-level contrast**
   - Compare 5-star praise against 1-star complaints.
   - Example: “5-star users praise fruit fly capture after continuous kitchen use; 1-star users complain it does not solve housefly infestation.”

4. **Opportunity map**
   - `Keep`: strengths to preserve.
   - `Fix`: product/quality issues to improve.
   - `Clarify`: listing expectations to adjust.
   - `Amplify`: marketing claims supported by positive reviews.

5. **Audience and scenario fit**
   - Identify who should buy this product and who may be disappointed.
   - Translate this into listing copy, FAQ, and ad targeting.

## Wording Guardrails

Use:
- “written-review sample”
- “theme mentions”
- “low-star rating estimate”
- “based on available written reviews”
- “cross-ASIN comparison”
- “per-product standalone report”

Avoid:
- “all negative reviews”
- “all low-star users”
- “X% of customers”
- “complete coverage”
- “Product A is objectively better” unless the evidence is explicitly scoped to review samples and the compared dimensions.
