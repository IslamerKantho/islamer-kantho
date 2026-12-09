import test from "node:test";
import assert from "node:assert/strict";
import {
  computeArticleRankScore,
  getArticlePublishDateString,
  getArticleTimestamp,
  rankArticles,
  sortArticlesChronologically,
} from "./articleRanking.utils.js";

const SAMPLE_POSTS = [
  {
    _id: "old-popular",
    slug: "old-popular",
    title: "Classic Research Monograph on Islamic Jurisprudence",
    publishedAt: "2024-06-01T08:00:00Z",
    featured: true,
    recommended: true,
    views: 4200,
    likes: 310,
    commentCount: 28,
    referenceCount: 5,
    excerpt:
      "A comprehensive foundational treatise covering classical legal maxims, maqasid al-shariah, and methodology across centuries of scholarship.",
  },
  {
    _id: "newest-trending",
    slug: "newest-trending",
    title: "Fresh Analysis of Contemporary Taqwa and Character",
    publishedAt: "2025-02-20T08:00:00Z",
    featured: true,
    recommended: true,
    views: 1150,
    likes: 95,
    commentCount: 12,
    referenceCount: 3,
    excerpt:
      "Detailed commentary on spiritual purification in light of Quranic principles and Prophetic guidance.",
  },
  {
    _id: "mid-quiet",
    slug: "mid-quiet",
    title: "Brief Note on Time Management",
    publishedAt: "2025-02-02T09:00:00Z",
    featured: false,
    recommended: false,
    views: 180,
    likes: 9,
    commentCount: 1,
    referenceCount: 0,
    excerpt: "Short reflections for students.",
  },
  {
    _id: "recent-second",
    slug: "recent-second",
    title: "Preservation of Hadith Through Chains of Narration",
    publishedAt: "2025-02-18T10:30:00Z",
    featured: true,
    recommended: false,
    views: 920,
    likes: 64,
    commentCount: 7,
    referenceCount: 2,
    excerpt: "Historical overview of hadith verification methodology.",
  },
];

test("getArticleTimestamp prefers publish date and time over updatedAt and enriches same-day date-only publishedAt", () => {
  assert.equal(
    getArticleTimestamp({ publishedAt: "2025-02-20T08:00:00Z" }),
    Date.parse("2025-02-20T08:00:00Z")
  );
  assert.equal(
    getArticleTimestamp({
      date: {
        createdAt: "2025-02-05T09:00:00Z",
        updatedAt: "2025-02-25T15:00:00Z",
      },
    }),
    Date.parse("2025-02-05T09:00:00Z")
  );
  assert.equal(
    getArticleTimestamp({
      publishedAt: "2025-02-20",
      date: { createdAt: "2025-02-20T16:45:00Z" },
    }),
    Date.parse("2025-02-20T16:45:00Z")
  );
  assert.equal(
    getArticleTimestamp({ date: { updatedAt: "2025-02-10T00:00:00Z" } }),
    Date.parse("2025-02-10T00:00:00Z")
  );
  assert.equal(getArticleTimestamp({}), 0);
  assert.equal(
    getArticlePublishDateString({
      publishedAt: "2025-02-20",
      date: { createdAt: "2025-02-19T22:00:00Z" }, // 04:00 AM BST on Feb 20
    }),
    "2025-02-19T22:00:00Z"
  );
});

test("sortArticlesChronologically orders newest first by publish date and time and deduplicates slugs", () => {
  const input = [
    SAMPLE_POSTS[0],
    SAMPLE_POSTS[2],
    SAMPLE_POSTS[1],
    SAMPLE_POSTS[1], // duplicate slug
    SAMPLE_POSTS[3],
  ];
  const sorted = sortArticlesChronologically(input);
  assert.deepEqual(
    sorted.map((p) => p.slug),
    ["newest-trending", "recent-second", "mid-quiet", "old-popular"]
  );

  const sameDayPosts = [
    { slug: "morning", publishedAt: "2025-03-01T06:15:00Z" },
    {
      slug: "evening-date-only",
      publishedAt: "2025-03-01",
      date: { createdAt: "2025-03-01T21:10:00Z" },
    },
    { slug: "afternoon", publishedAt: "2025-03-01T14:30:00Z" },
    {
      slug: "unscheduled-older-edited-today",
      date: {
        createdAt: "2025-02-28T11:00:00Z",
        updatedAt: "2025-03-02T12:00:00Z",
      },
    },
  ];
  const sortedSameDay = sortArticlesChronologically(sameDayPosts);
  assert.deepEqual(
    sortedSameDay.map((p) => p.slug),
    [
      "evening-date-only",
      "afternoon",
      "morning",
      "unscheduled-older-edited-today",
    ]
  );
});

test("rankArticles('trending') prioritizes fresh high-momentum articles over old high-view posts", () => {
  const ranked = rankArticles(SAMPLE_POSTS, "trending", {
    limit: 4,
    referenceNowMs: Date.parse("2025-02-21T00:00:00Z"),
  });
  assert.equal(ranked[0].slug, "newest-trending");
  assert.equal(ranked[1].slug, "recent-second");
  assert.ok(ranked[0]._rankScore > ranked[1]._rankScore);
});

test("rankArticles('allTime') prioritizes cumulative popularity and scholarly authority", () => {
  const ranked = rankArticles(SAMPLE_POSTS, "allTime", {
    limit: 4,
    referenceNowMs: Date.parse("2025-02-21T00:00:00Z"),
  });
  assert.equal(ranked[0].slug, "old-popular");
  assert.ok(
    computeArticleRankScore(SAMPLE_POSTS[0], "allTime") >
      computeArticleRankScore(SAMPLE_POSTS[2], "allTime")
  );
});
