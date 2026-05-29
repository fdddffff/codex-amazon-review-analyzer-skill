---
name: amazon-review-analyzer
description: Analyze Amazon product reviews for one or more ASINs, including low-star negative review analysis, full written-review voice-of-customer analysis, and multi-product comparison reports. Use when Codex needs to fetch Amazon review text through the Woot Reviews JSON endpoint, distinguish global ratings from written reviews, throttle requests, choose negative vs full-review mode, build a product-specific tag framework, summarize review themes, compare review issues against listing claims, identify positive/negative drivers, or generate local HTML reports with per-product analysis, cross-ASIN summary, sample-size caveats, topic counts, typical review excerpts, priority levels, and business recommendations.
---

# Amazon Review Analyzer

Use this skill to analyze Amazon customer reviews for one or more ASINs. It supports two modes:

- `negative`: analyze 1/2/3-star written reviews for complaints, risks, and corrective actions.
- `full`: analyze 1/2/3/4/5-star written reviews for full voice-of-customer insight, including purchase drivers, satisfaction drivers, pain points, and opportunities.

It also supports multi-ASIN reporting:

- `single`: one ASIN, one report.
- `multi`: two or more ASINs, with one standalone report per ASIN plus one cross-product summary report.

## Core Rules

- Always distinguish **global ratings** from **written reviews**.
  - Amazon `global ratings` include users who only clicked a star rating.
  - Woot endpoint results are written review records only.
  - Do not claim written-review samples cover all low-star ratings.
- Prefer the Woot Reviews JSON endpoint for review text:
  - `https://www.woot.com/review/Reviews/{ASIN}`
  - Query with `filter=1|2|3|4|5`, `sort=0..3`, `isVerified=false`, `page=1`, then continue with `pagingNext`.
- Do not run concurrent review requests. Use a delay between page requests and between star/sort combinations.
- Keep raw data and generated reports local to the current workspace unless the user asks otherwise.
- Generate timestamped HTML versions under `report_versions/` whenever updating a report, while also maintaining a `latest` HTML file. Include the mode in filenames when useful.
- For two or more ASINs, generate per-ASIN HTML reports first, then generate a separate cross-ASIN summary HTML. Do not collapse all product details into only one combined report.
- If analyzing a product page, browse Amazon for current product metadata, price, title, rating count, star distribution, seller/shipper, variant, and visible customer-summary signals.
- If Amazon blocks rating filters or login is required, avoid forcing the page; use Woot for written reviews and document the limitation.
- If the user says they are logged in and asks for current Amazon prices, prefer the Chrome plugin/skill because Amazon often hides or varies price by session, location, offer, coupon, and buying box state. Use the user's logged-in Chrome session when available.

## Standard Workflow

1. **Collect Product Metadata**
   - Open `https://www.amazon.com/dp/{ASIN}/`.
   - Capture product title, brand, price, variant, seller/shipper, rating average, rating count, star distribution, and Amazon customer-summary topics when visible.
   - For price, distinguish:
     - main displayed buy-box price
     - coupon-adjusted price when visible
     - list price / discount badge when visible
     - buying-options/no-featured-offer state when no main price is available
   - Compute low-star rating estimate: `global ratings * (1-star% + 2-star% + 3-star%)`.

### Logged-In Chrome Price Capture

Use this when the user explicitly says Chrome is logged in, asks to use the Chrome plugin, or when unauthenticated Amazon pages hide current prices.

- Use the `Chrome` skill/plugin, not generic web search, because the target is session-dependent Amazon page content.
- Prefer opening a **fresh Chrome tab** with `browser.tabs.new()` and `tab.goto("https://www.amazon.com/dp/{ASIN}/")`.
  - This worked more reliably than claiming and refreshing existing user tabs.
  - After navigation, wait for `domcontentloaded` and then a short timeout so buy-box pricing can render.
- Extract price text from likely price/buy-box regions:
  - `#corePriceDisplay_desktop_feature_div`
  - `#corePrice_feature_div`
  - `#apex_desktop`
  - `#tp_price_block_total_price_ww`
  - `#price_inside_buybox`
  - `#newBuyBoxPrice`
  - `#sns-base-price`
  - `.a-price .a-offscreen`
  - `#desktop_buybox`
  - `#availability`
- Also scan visible body text for nearby lines containing `$`, `Price`, `Coupon price`, `List Price`, `Limited time deal`, `In Stock`, `Buying options`, or `No featured offers`.
- Record price conservatively in the report, e.g.:
  - `$32.99; page also shows $3 coupon, coupon price $29.99`
  - `$29.96; Limited time deal -40%; List Price $49.99`
  - `No featured offers visible; buying-options price not captured`
- Do not treat related-item carousel prices, frequently-bought-together totals, Amazon Visa promo amounts, or shipping thresholds as the product price.
- If Chrome/browser security policy blocks the Amazon page, do not bypass it through other browser surfaces or raw protocol workarounds. State the limitation and ask the user to provide the visible price.
- Close or finalize temporary Chrome tabs after extracting the price unless the user asks to keep them open.

2. **Choose Analysis Mode**
   - Use `negative` mode when the user asks about 差评, negative reviews, low-star reviews, risks, complaints, or why customers are unhappy.
   - Use `full` mode when the user asks about 全部评论, VOC, overall customer feedback, buyer personas, purchase drivers, full review analysis, or both positive and negative feedback.
   - If unclear, default to `negative` only when the user explicitly mentions 差评/低星/negative. Otherwise use `full`.

3. **Fetch Written Reviews**
   - Use `scripts/fetch_woot_reviews.mjs`.
   - In `negative` mode, default to stars `1,2,3`.
   - In `full` mode, default to stars `1,2,3,4,5` instead of `filter=0`, because per-star fetching gives clearer sample balance and avoids returning only top/recent majority-positive reviews.
   - Use all sort values `0,1,2,3` and de-duplicate by author, rating, title, and text prefix.
   - Preserve fields: rating, title, text, verified purchase, origin date string, helpful votes, image/video counts.

4. **Build a Product-Specific Tag System**
   - Do not rely only on generic keyword frequency.
   - Build tags from the product category, listing claims, visible review language, and business needs.
   - Use the four-layer framework from `references/report-framework.md`.
   - Keep tags objective and topic-based; sentiment is already implied by low-star context but can be marked separately if needed.
   - In `full` mode, include both positive and negative versions of the same topic where needed, or track sentiment separately.

5. **Classify and Count**
   - Allow one review to match multiple themes.
   - Report counts as “theme mentions among written-review sample,” not as exclusive percentages.
   - Include examples for each high-priority theme.
   - Use cautious phrasing when keyword rules may overmatch.
   - In `full` mode, show both:
     - Overall theme frequency.
     - Positive vs negative theme split, if feasible.
     - Satisfaction drivers from 4/5-star reviews.
     - Dissatisfaction drivers from 1/2/3-star reviews.

6. **Generate HTML Report**
   - Include:
     - Product identity and ASIN.
     - Current visible price, including coupon/list-price notes when captured.
     - Amazon global ratings, low-star rating estimate, written-review sample size, star distribution of sample, verified count.
     - Method and limitations.
     - Four value layers: `人群场景`, `功能价值`, `保障价值`, `体验价值`.
     - Theme ranking with counts, sample share, priority `P0/P1/P2`, owner, and action.
     - Typical review excerpts.
     - Crawl log by star/sort combination.
   - In `full` mode, also include:
     - Positive purchase/satisfaction drivers.
     - Negative pain points.
     - Opportunity map: “keep / fix / clarify / amplify”.
     - Star-level contrast, such as what 5-star users praise vs what 1-star users reject.
   - Save:
     - Negative latest: `amazon-{ASIN}-negative-review-report.html`
     - Full latest: `amazon-{ASIN}-full-review-report.html`
     - Versioned: `report_versions/amazon-{ASIN}-{mode}-review-report-YYYYMMDD-HHMMSS.html`
     - Raw data: `amazon-{ASIN}-{mode}-written-reviews.json`

7. **Generate Multi-ASIN Summary When Needed**
   - Use this step when the user provides two or more ASINs in one request.
   - Produce one per-product report for each ASIN using the standard structure above.
   - Produce one cross-product summary report that includes:
     - Product comparison table: ASIN, title, price, rating average, global ratings, written-review sample size, low-star estimate, verified count.
     - Shared problems: themes appearing across products.
     - Differentiated problems: themes unique or much stronger for one product.
     - Positive differentiators in `full` mode.
     - Risk ranking by product: which product has the highest review-risk areas.
     - Action roadmap: listing copy, product/QA, packaging, customer support, marketing claims.
     - Recommendation matrix: what to fix first, what to keep, what to test, and what to monitor.
   - Save:
     - Latest: `amazon-multi-{ASIN1}-{ASIN2}[...]-{mode}-summary-report.html`
     - Versioned: `report_versions/amazon-multi-{ASIN1}-{ASIN2}[...]-{mode}-summary-report-YYYYMMDD-HHMMSS.html`

## Running the Fetch Script

From the workspace:

```powershell
node C:\Users\SZ20210419\.codex\skills\amazon-review-analyzer\scripts\fetch_woot_reviews.mjs --asin B0DT41C2SZ --out amazon-B0DT41C2SZ-low-star-reviews.json
```

Useful options:

```text
--stars 1,2,3
--stars 1,2,3,4,5
--sorts 0,1,2,3
--request-delay-ms 900
--combo-delay-ms 1400
--max-pages 20
```

For `negative` mode, use `--stars 1,2,3`.

For `full` mode, use `--stars 1,2,3,4,5`.

The script only fetches and normalizes reviews. Codex should perform product-specific tagging and HTML generation after reading the JSON.

## Report Quality Checklist

- The report states the exact written-review sample size.
- The report states the Amazon low-star rating estimate separately.
- The report does not imply complete coverage of all low-star ratings.
- The report includes concrete business actions, not only topic names.
- The report explains which claims/listing expectations are causing negative reviews.
- The report has a timestamped version for comparison.
- In `full` mode, the report separates satisfaction drivers from pain points and avoids letting 5-star volume bury low-star risks.
- For multi-ASIN tasks, each product has its own standalone report.
- For multi-ASIN tasks, the summary report compares products instead of repeating each standalone report verbatim.
- For multi-ASIN tasks, recommendations distinguish product-specific fixes from shared category-level opportunities.
