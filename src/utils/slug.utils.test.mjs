import test from "node:test";
import assert from "node:assert/strict";
import { slugify } from "./slug.utils.js";

test("slugify creates clean anchors for Bengali headings", () => {
  assert.equal(
    slugify("তাকওয়ার গুরুত্ব ও ফজিলত"),
    "তাকওয়ার-গুরুত্ব-ও-ফজিলত".normalize("NFC")
  );
  assert.equal(
    slugify("কুরআনের আলোকে তাকওয়া (২য় পর্ব)!"),
    "কুরআনের-আলোকে-তাকওয়া-২য়-পর্ব".normalize("NFC")
  );
});

test("slugify handles English and mixed headings and falls back safely", () => {
  assert.equal(slugify("  Introduction: Chapter 1  "), "introduction-chapter-1");
  assert.equal(slugify(""), "section");
  assert.equal(slugify("!!!"), "section");
  assert.equal(slugify(null, "custom-fallback"), "custom-fallback");
});
