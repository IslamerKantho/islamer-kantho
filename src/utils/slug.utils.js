/**
 * Generates a deterministic, Unicode/Bengali-safe HTML element ID slug
 * suitable for heading deep-links and Table of Contents anchors.
 *
 * @param {string} text
 * @param {string} [fallback="section"]
 * @returns {string}
 */
export function slugify(text, fallback = "section") {
  if (!text || typeof text !== "string") return fallback;
  const cleaned = text
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s-]+/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return cleaned || fallback;
}
