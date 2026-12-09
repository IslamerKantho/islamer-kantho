import { slugify } from "./slug.utils.js";

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const HEADING_STYLES = new Set(["h1", "h2", "h3", "h4"]);
const MAX_BOLD_SUBHEADING_LENGTH = 110;

export function toBengaliNumber(num) {
  if (num === undefined || num === null) return "";
  return String(num)
    .split("")
    .map((ch) => (/\d/.test(ch) ? BENGALI_DIGITS[Number(ch)] : ch))
    .join("");
}

/**
 * Extracts plain text from a Portable Text standard block.
 */
export function extractBlockText(block) {
  if (!block || !Array.isArray(block.children)) return "";
  return block.children
    .map((child) => (typeof child?.text === "string" ? child.text : ""))
    .join("")
    .trim();
}

/**
 * Determines whether a Portable Text normal block is a standalone bold subheading
 * (entire non-whitespace text is marked `strong`, concise, single-line, no links,
 * and not full declarative sentence prose).
 */
export function isStandaloneBoldSubheading(block) {
  if (!block || block._type !== "block") return false;
  if (block.listItem) return false;

  const style = block.style || "normal";
  if (style !== "normal") return false;
  if (!Array.isArray(block.children) || block.children.length === 0) return false;

  const linkMarkKeys = new Set(
    Array.isArray(block.markDefs)
      ? block.markDefs
          .filter((def) => def?._type === "link" && def?._key)
          .map((def) => def._key)
      : []
  );

  const nonEmptySpans = block.children.filter(
    (child) => typeof child?.text === "string" && child.text.trim().length > 0
  );
  if (nonEmptySpans.length === 0) return false;

  const allBoldAndUnlinked = nonEmptySpans.every((span) => {
    const marks = Array.isArray(span.marks) ? span.marks : [];
    const hasStrong = marks.includes("strong");
    const hasLink = marks.some((mark) => linkMarkKeys.has(mark));
    return hasStrong && !hasLink;
  });
  if (!allBoldAndUnlinked) return false;

  const text = extractBlockText(block);
  if (!text || text.length > MAX_BOLD_SUBHEADING_LENGTH || text.includes("\n")) {
    return false;
  }

  // Strip optional leading list numbering like "১." or "2)" before checking sentence punctuation
  const withoutPrefix = text.replace(/^[\d০-৯]+[.)।]\s*/, "").trim();
  if (!withoutPrefix) return false;

  // Exclude trailing comma/semicolon fragments or declarative sentences ending in dari/period
  if (/[,;।.]$/.test(withoutPrefix)) return false;

  // Exclude multi-sentence text blocks
  if (/[।?!]\s+\S/.test(withoutPrefix)) return false;

  return true;
}

/**
 * Classifies a Portable Text block for Table of Contents inclusion.
 */
export function classifyTocBlock(block) {
  if (!block || block._type !== "block") {
    return { isHeading: false, level: "normal", isBoldSubheading: false, text: "" };
  }

  const text = extractBlockText(block);
  if (!text) {
    return { isHeading: false, level: block.style || "normal", isBoldSubheading: false, text: "" };
  }

  const style = block.style || "normal";
  if (HEADING_STYLES.has(style)) {
    return { isHeading: true, level: style, isBoldSubheading: false, text };
  }

  if (isStandaloneBoldSubheading(block)) {
    return { isHeading: true, level: "h3", isBoldSubheading: true, text };
  }

  return { isHeading: false, level: style, isBoldSubheading: false, text };
}

/**
 * Computes deterministic, collision-free heading/block anchor IDs
 * shared between SingleArticleContent and TableOfContents.
 */
export function buildBlockAnchorMap(blocks = []) {
  const anchorMap = {};
  if (!Array.isArray(blocks)) return anchorMap;

  const usedIds = new Map();

  blocks.forEach((block, index) => {
    const blockKey = block?._key || `block-${index}`;
    const { isHeading, text } = classifyTocBlock(block);

    if (isHeading) {
      const baseSlug = slugify(text, `section-${index + 1}`);
      const count = usedIds.get(baseSlug) || 0;
      usedIds.set(baseSlug, count + 1);
      anchorMap[blockKey] = count > 0 ? `${baseSlug}-${count + 1}` : baseSlug;
    } else {
      anchorMap[blockKey] = `article-block-${blockKey}`;
    }
  });

  return anchorMap;
}

/**
 * Extracts explicit headings (h1-h4) and standalone bold subheadings
 * with matching heading anchor IDs for TableOfContents.
 */
export function extractToc(body = []) {
  if (!Array.isArray(body)) return [];
  const anchorMap = buildBlockAnchorMap(body);

  const rawEntries = body
    .map((block, index) => {
      const blockKey = block?._key || `block-${index}`;
      const info = classifyTocBlock(block);
      return { blockKey, ...info };
    })
    .filter((item) => item.isHeading && item.text.length > 0);

  const hasExplicitPrimaryHeading = rawEntries.some(
    (item) => !item.isBoldSubheading && (item.level === "h1" || item.level === "h2")
  );

  return rawEntries.map((item) => {
    const isNested = item.isBoldSubheading
      ? hasExplicitPrimaryHeading
      : item.level === "h3" || item.level === "h4";

    return {
      id: anchorMap[item.blockKey] || `article-block-${item.blockKey}`,
      blockKey: item.blockKey,
      text: item.text,
      level: isNested ? 3 : 2,
    };
  });
}

/**
 * Builds structured metadata from an article's title, excerpt, and Portable Text body:
 * - ttsSegments: Ordered array of segments for the Read Out Loud (Web Speech API) player
 * - tocItems: Section headings and standalone bold subheadings only (never normal paragraphs)
 * - verseItems: Array of Key Verses / Hadith / Callouts
 * - audioChunks: Plain-text array for standalone AudioReader
 */
export function buildArticleReadingData(post) {
  if (!post) {
    return { ttsSegments: [], tocItems: [], verseItems: [], audioChunks: [] };
  }

  const ttsSegments = [];
  const tocItems = [];
  const verseItems = [];

  const introText = [post.title, post.excerpt].filter(Boolean).join("। ");
  if (introText) {
    ttsSegments.push({
      id: "tts-intro",
      blockKey: "intro",
      anchorId: "article-header-top",
      label: "শিরোনাম ও সারসংক্ষেপ",
      text: introText,
      type: "intro",
    });
  }

  const bodyBlocks = Array.isArray(post.body) ? post.body : [];
  const anchorMap = buildBlockAnchorMap(bodyBlocks);

  const hasExplicitPrimaryHeading = bodyBlocks.some(
    (b) => b?._type === "block" && (b.style === "h1" || b.style === "h2")
  );

  let headingCounter = 0;
  let paragraphCounter = 0;

  bodyBlocks.forEach((block, index) => {
    const blockKey = block?._key || `block-${index}`;
    const anchorId = anchorMap[blockKey] || `article-block-${blockKey}`;

    if (block?._type === "block") {
      const { isHeading, level, isBoldSubheading, text } = classifyTocBlock(block);
      if (!text) return;

      const cleanSnippet =
        text.length > 62 ? `${text.slice(0, 62).trim()}...` : text;

      if (isHeading) {
        headingCounter += 1;
        const bnIndex = toBengaliNumber(headingCounter);
        const isNested = isBoldSubheading
          ? hasExplicitPrimaryHeading
          : level === "h3" || level === "h4";

        tocItems.push({
          id: `toc-${blockKey}`,
          blockKey,
          anchorId,
          index: headingCounter,
          bnIndex,
          isHeading: true,
          isNested,
          level,
          title: text,
          type: "heading",
        });

        ttsSegments.push({
          id: `tts-${blockKey}`,
          blockKey,
          anchorId,
          label: `শিরোনাম: ${cleanSnippet}`,
          text,
          type: "heading",
        });
      } else {
        paragraphCounter += 1;
        const bnParagraphIndex = toBengaliNumber(paragraphCounter);

        ttsSegments.push({
          id: `tts-${blockKey}`,
          blockKey,
          anchorId,
          label: `অনুচ্ছেদ ${bnParagraphIndex}`,
          text,
          type: "paragraph",
        });
      }
    } else if (block?._type === "quranVerse") {
      const source = block.surahInfo || block.source || "কুরআন ও হাদীসের দলিল";
      const translation = block.translation || block.banglaTranslation || "";
      const spokenText = [
        source ? `${source}-এ বর্ণিত হয়েছে:` : "",
        translation,
      ]
        .filter(Boolean)
        .join(" ");

      verseItems.push({
        id: `verse-${blockKey}`,
        blockKey,
        anchorId,
        source,
        translation,
        arabicText: block.arabicText || "",
        type: "quranVerse",
      });

      if (spokenText) {
        ttsSegments.push({
          id: `tts-${blockKey}`,
          blockKey,
          anchorId,
          label: `দলিল: ${source}`,
          text: spokenText,
          type: "quranVerse",
        });
      }
    } else if (block?._type === "hadith") {
      const source = block.source || "হাদীস শরীফ";
      const translation = block.banglaText || block.translation || "";
      const spokenText = [
        block.narrator ? `হযরত ${block.narrator} (রা.) থেকে বর্ণিত:` : "",
        translation,
      ]
        .filter(Boolean)
        .join(" ");

      verseItems.push({
        id: `hadith-${blockKey}`,
        blockKey,
        anchorId,
        source,
        translation,
        arabicText: block.arabicText || "",
        type: "hadith",
      });

      if (spokenText) {
        ttsSegments.push({
          id: `tts-${blockKey}`,
          blockKey,
          anchorId,
          label: `হাদীস: ${source}`,
          text: spokenText,
          type: "hadith",
        });
      }
    } else if (block?._type === "callout") {
      const title = block.title || "বিশেষ নির্দেশনা";
      const content = block.content || block.text || "";
      const spokenText = [title, content].filter(Boolean).join("। ");

      verseItems.push({
        id: `callout-${blockKey}`,
        blockKey,
        anchorId,
        source: title,
        translation: content,
        type: "callout",
      });

      if (spokenText) {
        ttsSegments.push({
          id: `tts-${blockKey}`,
          blockKey,
          anchorId,
          label: `মূল শিক্ষা: ${title}`,
          text: spokenText,
          type: "callout",
        });
      }
    } else if (block?._type === "pullQuote") {
      const spokenText = [block.quote, block.author]
        .filter(Boolean)
        .join(" — ");
      if (spokenText) {
        ttsSegments.push({
          id: `tts-${blockKey}`,
          blockKey,
          anchorId,
          label: "গুরুত্বপূর্ণ উদ্ধৃতি",
          text: spokenText,
          type: "pullQuote",
        });
      }
    }
  });

  return {
    ttsSegments,
    tocItems,
    verseItems,
    audioChunks: ttsSegments.map((s) => s.text).filter(Boolean),
  };
}
