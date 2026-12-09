import test from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeTextForSpeech,
  splitSpeechChunks,
  selectBestBengaliVoice,
  normalizeSpeechSegments,
} from "./tts.utils.js";

test("sanitizeTextForSpeech expands Islamic ligatures and cleans punctuation", () => {
  const input = "রাসূলুল্লাহ (ﷺ)-এর সুন্নাহ ও সাহাবায়ে কেরাম (রা.) — “অমূল্য আদর্শ”।";
  const output = sanitizeTextForSpeech(input);
  assert.equal(output.includes("ﷺ"), false);
  assert.equal(output.includes("সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম"), true);
  assert.equal(output.includes("রাযিয়াল্লাহু আনহু"), true);
  assert.equal(output.includes("“"), false);
});

test("splitSpeechChunks keeps every spoken chunk within maxChars and splits cleanly on Bengali boundaries", () => {
  const paragraph =
    "ইসলামী শরীয়তে তাকওয়া বা আল্লাহভীতি এমন এক মৌলিক গুণ, যার ওপর মানুষের ইহকালীন কল্যাণ ও পরকালীন মুক্তি নির্ভরশীল। তাকওয়া শব্দের আভিধানিক অর্থ বিরত থাকা, বেঁচে থাকা বা আত্মরক্ষা করা। শরীয়তের পরিভাষায় আল্লাহ তাআলার ভয়ে যাবতীয় গুনাহ ও নিষিদ্ধ কাজ থেকে নিজেকে রক্ষা করে তাঁর আদেশ-নিষেধ মেনে চলার নামই তাকওয়া।";

  const chunks = splitSpeechChunks(paragraph, 140);
  assert.equal(chunks.length >= 3, true);
  for (const chunk of chunks) {
    assert.equal(chunk.length <= 140, true, `Chunk too long: ${chunk.length}`);
    assert.equal(chunk.length > 0, true);
  }
});

test("selectBestBengaliVoice prefers bn-BD and never falls back to English voices", () => {
  const englishOnly = [
    { name: "Google US English", lang: "en-US", default: true },
    { name: "Daniel", lang: "en-GB", default: false },
  ];
  assert.equal(selectBestBengaliVoice(englishOnly), null);

  const mixed = [
    { name: "Google US English", lang: "en-US", default: true },
    { name: "Microsoft Tanishaa", lang: "bn-IN", localService: true },
    { name: "Google বাংলা", lang: "bn-BD", localService: false },
  ];
  const best = selectBestBengaliVoice(mixed);
  assert.equal(best?.lang, "bn-BD");
  assert.equal(best?.name, "Google বাংলা");
});

test("normalizeSpeechSegments supports both segment objects and plain string chunks", () => {
  const normalized = normalizeSpeechSegments([
    { id: "s1", blockKey: "b1", label: "শিরোনাম", text: "কুরআন ও সুন্নাহর আলোকে তাকওয়া।" },
    "দ্বিতীয় অনুচ্ছেদের সংক্ষিপ্ত পাঠ।",
    { id: "empty", blockKey: "b2", label: "খালি", text: "   " },
  ]);

  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].blockKey, "b1");
  assert.equal(normalized[0].chunks.length, 1);
  assert.equal(normalized[1].blockKey, null);
  assert.equal(normalized[1].chunks[0], "দ্বিতীয় অনুচ্ছেদের সংক্ষিপ্ত পাঠ।");
});
