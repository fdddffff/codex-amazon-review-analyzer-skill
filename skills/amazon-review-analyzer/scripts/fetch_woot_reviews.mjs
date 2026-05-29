#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";

function parseArgs(argv) {
  const args = {
    stars: "1,2,3",
    sorts: "0,1,2,3",
    requestDelayMs: 900,
    comboDelayMs: 1400,
    maxPages: 20,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    const value = argv[i + 1];
    if (value == null || value.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = value;
      i += 1;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.asin) {
  console.error("Usage: node fetch_woot_reviews.mjs --asin ASIN [--out output.json]");
  process.exit(2);
}

const ASIN = String(args.asin).trim();
const WOOT_BASE = `https://www.woot.com/review/Reviews/${ASIN}`;
const OUT = args.out || `amazon-${ASIN}-low-star-reviews.json`;
const STARS = String(args.stars)
  .split(",")
  .map((s) => Number(s.trim()))
  .filter((n) => Number.isFinite(n));
const SORTS = String(args.sorts)
  .split(",")
  .map((s) => Number(s.trim()))
  .filter((n) => Number.isFinite(n));
const REQUEST_DELAY_MS = Number(args.requestDelayMs);
const COMBO_DELAY_MS = Number(args.comboDelayMs);
const MAX_PAGES = Number(args.maxPages);

const headers = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
  Accept: "application/json, text/javascript, */*; q=0.01",
  "X-Requested-With": "XMLHttpRequest",
  Referer: `https://www.woot.com/review/${ASIN}`,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function decodeHtml(value = "") {
  return String(value)
    .replace(/&#39;/g, "'")
    .replace(/&#34;/g, '"')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function reviewKey(review) {
  return [
    review.Author || "",
    review.OverallRating || "",
    review.Title || "",
    (review.Text || "").slice(0, 120),
  ].join("|");
}

function normalizeReview(review, source) {
  return {
    author: decodeHtml(review.Author || ""),
    rating: review.OverallRating,
    title: decodeHtml(review.Title || ""),
    text: decodeHtml(review.Text || "").replace(/\s+/g, " ").trim(),
    helpfulVotes: review.HelpfulVotes || 0,
    verified: Boolean(review.IsVerifiedPurchase),
    vine: Boolean(review.IsVineReview),
    origin: decodeHtml(review.OriginDescription || ""),
    imageCount: Array.isArray(review.ImageUrls) ? review.ImageUrls.length : 0,
    videoCount: Array.isArray(review.MediaUrls) ? review.MediaUrls.length : 0,
    source,
  };
}

async function fetchCombination(star, sort) {
  const reviews = [];
  let pagingNext = null;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const params = new URLSearchParams({
      filter: String(star),
      isVerified: "false",
      sort: String(sort),
    });
    if (pagingNext) params.set("pagingNext", pagingNext);
    else params.set("page", "1");

    const url = `${WOOT_BASE}?${params.toString()}`;
    const response = await fetch(url, { headers });
    const body = await response.text();
    if (!response.ok) {
      throw new Error(`Woot request failed ${response.status}: ${body.slice(0, 180)}`);
    }

    const data = JSON.parse(body);
    const batch = Array.isArray(data.Reviews) ? data.Reviews : [];
    reviews.push(...batch);
    pagingNext = data.PagingNext || null;

    if (!pagingNext || batch.length === 0) break;
    await sleep(REQUEST_DELAY_MS);
  }

  return reviews;
}

const seen = new Set();
const reviews = [];
const comboStats = [];

for (const star of STARS) {
  for (const sort of SORTS) {
    const batch = await fetchCombination(star, sort);
    let added = 0;
    for (const raw of batch) {
      const key = reviewKey(raw);
      if (seen.has(key)) continue;
      seen.add(key);
      reviews.push(normalizeReview(raw, { star, sort }));
      added += 1;
    }
    comboStats.push({ star, sort, fetched: batch.length, added });
    await sleep(COMBO_DELAY_MS);
  }
}

const distribution = reviews.reduce((acc, review) => {
  acc[review.rating] = (acc[review.rating] || 0) + 1;
  return acc;
}, {});

const payload = {
  asin: ASIN,
  source: WOOT_BASE,
  generatedAt: new Date().toISOString(),
  requestDelayMs: REQUEST_DELAY_MS,
  comboDelayMs: COMBO_DELAY_MS,
  stars: STARS,
  sorts: SORTS,
  summary: {
    totalWrittenReviews: reviews.length,
    distribution,
    verifiedPurchases: reviews.filter((review) => review.verified).length,
    withImages: reviews.filter((review) => review.imageCount > 0).length,
    withVideos: reviews.filter((review) => review.videoCount > 0).length,
  },
  comboStats,
  reviews,
};

await fs.mkdir(path.dirname(path.resolve(OUT)), { recursive: true });
await fs.writeFile(OUT, JSON.stringify(payload, null, 2), "utf8");
console.log(JSON.stringify({ out: path.resolve(OUT), total: reviews.length, distribution }, null, 2));

