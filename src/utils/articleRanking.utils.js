/**
 * @fileoverview Pure deterministic utilities for chronological article sorting
 * and multi-factor ranking ("trending" vs "allTime") used across the homepage
 * feed and Top Article Ranking sidebar widget.
 */

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseEpochMs(rawValue) {
  if (!rawValue || typeof rawValue !== "string") return 0;
  const parsed = Date.parse(rawValue.trim());
  return Number.isNaN(parsed) ? 0 : parsed;
}

function getCreatedTimestamp(post) {
  return parseEpochMs(
    post?.date?.createdAt || post?._createdAt || post?.createdAt
  );
}

function isSameCalendarDay(dateOnlyStr, epochMs) {
  if (!DATE_ONLY_PATTERN.test(dateOnlyStr) || !epochMs) return false;
  const utcDate = new Date(epochMs).toISOString().slice(0, 10);
  if (utcDate === dateOnlyStr) return true;
  // Also match Asia/Dhaka (UTC+6) calendar date for late-night UTC / morning BD publishes
  const bstDate = new Date(epochMs + 6 * 3600 * 1000)
    .toISOString()
    .slice(0, 10);
  return bstDate === dateOnlyStr;
}

/**
 * Resolves the canonical ISO publication date/time string for an article,
 * matching the exact priority used for chronological sorting.
 *
 * @param {Object} post
 * @returns {string|null}
 */
export function getArticlePublishDateString(post) {
  const rawPublished =
    typeof post?.publishedAt === "string" ? post.publishedAt.trim() : "";
  const rawCreated =
    (typeof post?.date?.createdAt === "string" && post.date.createdAt.trim()) ||
    (typeof post?._createdAt === "string" && post._createdAt.trim()) ||
    (typeof post?.createdAt === "string" && post.createdAt.trim()) ||
    "";
  const createdMs = parseEpochMs(rawCreated);

  if (rawPublished) {
    const publishedMs = parseEpochMs(rawPublished);
    if (publishedMs > 0) {
      if (isSameCalendarDay(rawPublished, createdMs)) {
        return rawCreated;
      }
      return rawPublished;
    }
  }

  if (createdMs > 0) return rawCreated;

  const rawUpdated =
    (typeof post?.date?.updatedAt === "string" && post.date.updatedAt.trim()) ||
    (typeof post?._updatedAt === "string" && post._updatedAt.trim()) ||
    (typeof post?.updatedAt === "string" && post.updatedAt.trim()) ||
    "";
  return parseEpochMs(rawUpdated) > 0 ? rawUpdated : null;
}

/**
 * Extracts the canonical publication timestamp (epoch ms) for an article,
 * combining both date and time of publish.
 *
 * Priority:
 * 1. `publishedAt` (if date-only YYYY-MM-DD and `createdAt` shares the same UTC or BST date, uses `createdAt` time)
 * 2. `date.createdAt` / `_createdAt`
 * 3. `date.updatedAt` / `_updatedAt`
 *
 * @param {Object} post
 * @returns {number} Epoch milliseconds (0 if invalid/missing)
 */
export function getArticleTimestamp(post) {
  const canonical = getArticlePublishDateString(post);
  return canonical ? parseEpochMs(canonical) : 0;
}

/**
 * Sorts articles strictly chronologically from newest (top) to oldest (bottom)
 * by publication date and time, breaking identical timestamp ties via creation
 * time descending and deduplicating by slug or _id when present.
 *
 * @param {Array<Object>} posts
 * @returns {Array<Object>}
 */
export function sortArticlesChronologically(posts = []) {
  if (!Array.isArray(posts)) return [];
  const seen = new Set();
  const unique = [];

  for (const post of posts) {
    if (!post) continue;
    const key = post.slug || post._id;
    if (key) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    unique.push(post);
  }

  return unique.sort((a, b) => {
    const publishDiff = getArticleTimestamp(b) - getArticleTimestamp(a);
    if (publishDiff !== 0) return publishDiff;
    return getCreatedTimestamp(b) - getCreatedTimestamp(a);
  });
}

/**
 * Counts words in an article's title, excerpt, and optional Portable Text body
 * to estimate scholarly content depth.
 *
 * @param {Object} post
 * @returns {number}
 */
function countArticleWords(post) {
  const parts = [post?.title || "", post?.excerpt || ""];
  if (Array.isArray(post?.body)) {
    for (const block of post.body) {
      if (Array.isArray(block?.children)) {
        for (const span of block.children) {
          if (typeof span?.text === "string") parts.push(span.text);
        }
      }
      if (typeof block?.translation === "string") parts.push(block.translation);
      if (typeof block?.content === "string") parts.push(block.content);
    }
  }
  return parts
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

/**
 * Computes a deterministic multi-factor ranking score for a single article.
 *
 * - `trending`: Time-decay gravity model balancing recent publication freshness
 *   against engagement (`views`, `likes`, `commentCount`), editorial priority
 *   (`featured`, `recommended`), and scholarly citations (`referenceCount`).
 *   Score = (EngagementSignal + EditorialDepthWeight) / (AgeInDays + 2)^1.35
 *
 * - `allTime` ("জনপ্রিয়"): Cumulative authority and popularity score prioritizing
 *   total reader engagement, editorial selection, scholarly depth/references, and
 *   evergreen readership without strong recency decay.
 *
 * @param {Object} post
 * @param {'trending'|'allTime'} [mode='trending']
 * @param {number} [referenceNowMs] - Anchor timestamp (defaults to newest post timestamp or Date.now())
 * @returns {number}
 */
export function computeArticleRankScore(
  post,
  mode = "trending",
  referenceNowMs = Date.now()
) {
  if (!post) return 0;

  const views = Math.max(0, Number(post.views) || 0);
  const likes = Math.max(0, Number(post.likes) || 0);
  const comments = Math.max(0, Number(post.commentCount ?? post.comments?.length) || 0);
  const references = Math.max(
    0,
    Number(post.referenceCount ?? post.referenceLinks?.length ?? post.references?.length) || 0
  );

  const isFeatured = Boolean(post.featured);
  const isRecommended = Boolean(post.recommended);
  const wordCount = countArticleWords(post);
  const depthScore = Math.min(wordCount / 15, 14);
  const citationScore = Math.min(references, 6) * 4;

  const publishedMs = getArticleTimestamp(post);
  const ageDays =
    publishedMs > 0
      ? Math.max(0, (referenceNowMs - publishedMs) / (1000 * 60 * 60 * 24))
      : 30;

  if (mode === "allTime") {
    // Cumulative popularity + scholarly authority + evergreen longevity bonus
    const engagementTotal = views * 0.12 + likes * 3.5 + comments * 7;
    const editorialTotal = (isFeatured ? 22 : 0) + (isRecommended ? 28 : 0);
    const evergreenBonus = Math.log10(ageDays + 1) * 8;
    return Number(
      (
        engagementTotal +
        editorialTotal +
        citationScore * 1.4 +
        depthScore +
        evergreenBonus
      ).toFixed(4)
    );
  }

  // Trending mode: time-decayed momentum score (gravity = 1.35)
  const recentEngagement = views * 0.18 + likes * 4.5 + comments * 8;
  const editorialMomentum = (isFeatured ? 28 : 0) + (isRecommended ? 16 : 0);
  const numerator =
    10 + recentEngagement + editorialMomentum + citationScore + depthScore * 0.6;
  const gravityDenominator = Math.pow(ageDays + 2, 1.35);

  return Number((numerator / gravityDenominator).toFixed(4));
}

/**
 * Ranks a list of articles using the computed multi-factor score for the selected mode.
 * Attaches `_rankScore` safely on cloned objects without mutating caller input.
 *
 * @param {Array<Object>} posts
 * @param {'trending'|'allTime'} [mode='trending']
 * @param {{ limit?: number, referenceNowMs?: number }} [options]
 * @returns {Array<Object>}
 */
export function rankArticles(posts = [], mode = "trending", options = {}) {
  if (!Array.isArray(posts) || posts.length === 0) return [];

  const { limit = 5, referenceNowMs } = options;

  // Deduplicate by slug or _id
  const seen = new Set();
  const uniquePosts = [];
  for (const post of posts) {
    if (!post) continue;
    const key = post.slug || post._id;
    if (key) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    uniquePosts.push(post);
  }

  // Use the latest article timestamp as anchor when referenceNowMs is not supplied,
  // ensuring relative decay remains meaningful even with archival datasets.
  const latestArticleMs = uniquePosts.reduce(
    (maxMs, item) => Math.max(maxMs, getArticleTimestamp(item)),
    0
  );
  const anchorMs =
    typeof referenceNowMs === "number"
      ? referenceNowMs
      : Math.max(latestArticleMs, 0) || Date.now();

  const scored = uniquePosts.map((post) => ({
    ...post,
    _rankScore: computeArticleRankScore(post, mode, anchorMs),
  }));

  scored.sort((a, b) => {
    const scoreDiff = b._rankScore - a._rankScore;
    if (Math.abs(scoreDiff) > 0.0001) return scoreDiff;
    return getArticleTimestamp(b) - getArticleTimestamp(a);
  });

  return limit > 0 ? scored.slice(0, limit) : scored;
}
