import test from "node:test";
import assert from "node:assert/strict";
import {
  buildBlockAnchorMap,
  extractToc,
  buildArticleReadingData,
  isStandaloneBoldSubheading,
} from "./articleContent.utils.js";

test("buildBlockAnchorMap creates unique slug anchors for duplicate headings and bold subheadings", () => {
  const blocks = [
    { _key: "a", _type: "block", style: "h2", children: [{ text: "উপসংহার" }] },
    { _key: "b", _type: "block", style: "h3", children: [{ text: "উপসংহার" }] },
    {
      _key: "sub1",
      _type: "block",
      style: "normal",
      children: [{ text: "তাকওয়ার ফজিলত", marks: ["strong"] }],
    },
    { _key: "c", _type: "block", style: "normal", children: [{ text: "বিস্তারিত বিবরণ।" }] },
  ];

  const map = buildBlockAnchorMap(blocks);
  assert.equal(map.a, "উপসংহার".normalize("NFC"));
  assert.equal(map.b, `${"উপসংহার".normalize("NFC")}-2`);
  assert.equal(map.sub1, "তাকওয়ার-ফজিলত".normalize("NFC"));
  assert.equal(map.c, "article-block-c");
});

test("isStandaloneBoldSubheading accepts concise bold headings and rejects prose/links/lists", () => {
  assert.equal(
    isStandaloneBoldSubheading({
      _type: "block",
      style: "normal",
      children: [{ text: "১. তাকওয়ার অর্থ ও তাৎপর্য:", marks: ["strong"] }],
    }),
    true
  );

  assert.equal(
    isStandaloneBoldSubheading({
      _type: "block",
      style: "normal",
      children: [{ text: "তাকওয়া কী?", marks: ["strong"] }],
    }),
    true
  );

  // Rejects full declarative sentence ending in dari
  assert.equal(
    isStandaloneBoldSubheading({
      _type: "block",
      style: "normal",
      children: [
        {
          text: "মুমিনের প্রতিটি আমল আল্লাহর দরবারে কবুল হওয়ার জন্য তাকওয়া অপরিহার্য।",
          marks: ["strong"],
        },
      ],
    }),
    false
  );

  // Rejects mixed bold + regular paragraph
  assert.equal(
    isStandaloneBoldSubheading({
      _type: "block",
      style: "normal",
      children: [
        { text: "মূল কথা:", marks: ["strong"] },
        { text: " এটি একটি সাধারণ অনুচ্ছেদ।" },
      ],
    }),
    false
  );

  // Rejects list items and linked lines
  assert.equal(
    isStandaloneBoldSubheading({
      _type: "block",
      style: "normal",
      listItem: "bullet",
      children: [{ text: "তালিকার আইটেম", marks: ["strong"] }],
    }),
    false
  );

  assert.equal(
    isStandaloneBoldSubheading({
      _type: "block",
      style: "normal",
      markDefs: [{ _key: "lnk1", _type: "link", href: "https://example.com" }],
      children: [{ text: "আরও পড়ুন", marks: ["strong", "lnk1"] }],
    }),
    false
  );
});

test("extractToc extracts explicit headings and bold subheadings cleanly", () => {
  const body = [
    { _key: "k1", _type: "block", style: "h2", children: [{ text: "ভূমিকা" }] },
    { _key: "k2", _type: "block", style: "normal", children: [{ text: "মূল পাঠের একটি সাধারণ বাক্য।" }] },
    {
      _key: "k2b",
      _type: "block",
      style: "normal",
      children: [{ text: "গুরুত্বপূর্ণ দিক", marks: ["strong"] }],
    },
    { _key: "k3", _type: "block", style: "h3", children: [{ text: "উপ-অধ্যায়" }] },
  ];

  const toc = extractToc(body);
  assert.equal(toc.length, 3);
  assert.deepEqual(toc[0], {
    id: "ভূমিকা",
    blockKey: "k1",
    text: "ভূমিকা",
    level: 2,
  });
  assert.deepEqual(toc[1], {
    id: "গুরুত্বপূর্ণ-দিক".normalize("NFC"),
    blockKey: "k2b",
    text: "গুরুত্বপূর্ণ দিক",
    level: 3,
  });
  assert.deepEqual(toc[2], {
    id: "উপ-অধ্যায়".normalize("NFC"),
    blockKey: "k3",
    text: "উপ-অধ্যায়",
    level: 3,
  });
});

test("buildArticleReadingData excludes regular paragraphs from tocItems while keeping full TTS segments", () => {
  const post = {
    title: "তাকওয়ার শিক্ষা",
    excerpt: "সংক্ষিপ্ত ভূমিকা",
    body: [
      { _key: "p1", _type: "block", style: "normal", children: [{ text: "প্রথম সাধারণ অনুচ্ছেদ।" }] },
      { _key: "h1", _type: "block", style: "h2", children: [{ text: "প্রথম অধ্যায়" }] },
      { _key: "p2", _type: "block", style: "normal", children: [{ text: "দ্বিতীয় সাধারণ অনুচ্ছেদ।" }] },
      {
        _key: "sub1",
        _type: "block",
        style: "normal",
        children: [{ text: "আত্মশুদ্ধির উপায়", marks: ["strong"] }],
      },
      {
        _key: "q1",
        _type: "hadith",
        source: "সহীহ বুখারী",
        narrator: "উমর (রা.)",
        banglaText: "কাজের ফলাফল নিয়তের উপর নির্ভরশীল।",
      },
    ],
  };

  const data = buildArticleReadingData(post);
  assert.equal(data.tocItems.length, 2);
  assert.equal(data.tocItems[0].title, "প্রথম অধ্যায়");
  assert.equal(data.tocItems[1].title, "আত্মশুদ্ধির উপায়");
  assert.equal(data.tocItems[1].isNested, true);

  // Intro + 2 paragraphs + 2 headings + 1 hadith = 6 TTS audio segments
  assert.equal(data.ttsSegments.length, 6);
  assert.equal(data.audioChunks.length, 6);
  assert.equal(data.verseItems.length, 1);
  assert.equal(data.verseItems[0].type, "hadith");
});

test("buildArticleReadingData returns empty tocItems when article has no headings while keeping verseItems", () => {
  const post = {
    title: "শুধু অনুচ্ছেদ",
    excerpt: "সারসংক্ষেপ",
    body: [
      { _key: "p1", _type: "block", style: "normal", children: [{ text: "একটি সাধারণ অনুচ্ছেদ।" }] },
      {
        _key: "v1",
        _type: "quranVerse",
        source: "সূরা বাকারাহ: ২",
        translation: "এটি সেই কিতাব যাতে কোনো সন্দেহ নেই।",
      },
    ],
  };

  const data = buildArticleReadingData(post);
  assert.equal(data.tocItems.length, 0);
  assert.equal(data.verseItems.length, 1);
  assert.equal(data.ttsSegments.length, 3);
});
