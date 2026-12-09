const DEFAULT_MAX_CHUNK_CHARS = 160;

/**
 * Normalizes Bengali & Islamic article text so TTS engines pronounce ligatures,
 * abbreviations, and punctuation naturally without stalling or reading symbols literally.
 * @param {string} rawText
 * @returns {string}
 */
export function sanitizeTextForSpeech(rawText) {
  if (!rawText || typeof rawText !== "string") return "";

  return rawText
    .replace(/\uFDFA/g, " সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম ")
    .replace(/\(\s*ﷺ\s*\)/g, " সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম ")
    .replace(/ﷺ/g, " সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম ")
    .replace(/\(\s*রা\.\s*\)/g, " রাযিয়াল্লাহু আনহু ")
    .replace(/\(\s*রহ\.\s*\)/g, " রহিমাহুল্লাহ ")
    .replace(/\(\s*আ\.\s*\)/g, " আলাইহিস সালাম ")
    .replace(/[“”"«»]/g, "")
    .replace(/[—–]/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits a segment text into natural spoken chunks <= maxChars
 * on Bengali/English sentence boundaries, then clauses, then word boundaries.
 * @param {string} text
 * @param {number} [maxChars=160]
 * @returns {string[]}
 */
export function splitSpeechChunks(text, maxChars = DEFAULT_MAX_CHUNK_CHARS) {
  const cleaned = sanitizeTextForSpeech(text);
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  const chunks = [];
  const sentences = cleaned
    .split(/(?<=[।?!.\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const pushClauseOrWords = (fragment) => {
    if (fragment.length <= maxChars) {
      chunks.push(fragment);
      return;
    }

    const clauses = fragment
      .split(/(?<=[,;:])\s+/)
      .map((c) => c.trim())
      .filter(Boolean);

    let buffer = "";
    const flushBuffer = () => {
      if (buffer.trim()) {
        chunks.push(buffer.trim());
        buffer = "";
      }
    };

    for (const clause of clauses) {
      if (clause.length > maxChars) {
        flushBuffer();
        const words = clause.split(/\s+/);
        let wordLine = "";
        for (const word of words) {
          if (!wordLine) {
            wordLine = word;
          } else if (`${wordLine} ${word}`.length <= maxChars) {
            wordLine = `${wordLine} ${word}`;
          } else {
            chunks.push(wordLine);
            wordLine = word;
          }
        }
        if (wordLine) chunks.push(wordLine);
      } else if (!buffer) {
        buffer = clause;
      } else if (`${buffer} ${clause}`.length <= maxChars) {
        buffer = `${buffer} ${clause}`;
      } else {
        flushBuffer();
        buffer = clause;
      }
    }
    flushBuffer();
  };

  let currentSentenceGroup = "";
  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (currentSentenceGroup) {
        chunks.push(currentSentenceGroup);
        currentSentenceGroup = "";
      }
      pushClauseOrWords(sentence);
    } else if (!currentSentenceGroup) {
      currentSentenceGroup = sentence;
    } else if (`${currentSentenceGroup} ${sentence}`.length <= maxChars) {
      currentSentenceGroup = `${currentSentenceGroup} ${sentence}`;
    } else {
      chunks.push(currentSentenceGroup);
      currentSentenceGroup = sentence;
    }
  }

  if (currentSentenceGroup) {
    chunks.push(currentSentenceGroup);
  }

  return chunks;
}

/**
 * Selects the best Bengali SpeechSynthesisVoice from browser voices.
 * Never returns an English/non-Bengali voice (which causes silent failures on Bengali text).
 * @param {Array<{lang?: string, name?: string, localService?: boolean}>} voices
 * @returns {object|null}
 */
export function selectBestBengaliVoice(voices = []) {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const isBengaliVoice = (voice) => {
    const lang = (voice?.lang || "").toLowerCase();
    const name = (voice?.name || "").toLowerCase();
    return (
      lang.startsWith("bn") ||
      name.includes("bengali") ||
      name.includes("bangla") ||
      name.includes("বাংলা")
    );
  };

  const bengaliVoices = voices.filter(isBengaliVoice);
  if (bengaliVoices.length === 0) return null;

  const scoreVoice = (voice) => {
    const lang = (voice?.lang || "").toLowerCase().replace("_", "-");
    const name = (voice?.name || "").toLowerCase();
    let score = 0;
    if (lang.startsWith("bn-bd")) score += 40;
    else if (lang.startsWith("bn-in")) score += 30;
    else if (lang.startsWith("bn")) score += 20;
    if (name.includes("google") || name.includes("natural") || name.includes("neural")) {
      score += 15;
    }
    if (voice?.localService === false) score += 5;
    return score;
  };

  return [...bengaliVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
}

/**
 * Normalizes either ttsSegments objects or plain string chunks into unified playback segments
 * with pre-split spoken sub-chunks.
 * @param {Array<object|string>} items
 * @param {number} [maxChars=160]
 * @returns {Array<{id: string, blockKey: string|null, label: string, text: string, chunks: string[]}>}
 */
export function normalizeSpeechSegments(items = [], maxChars = DEFAULT_MAX_CHUNK_CHARS) {
  if (!Array.isArray(items)) return [];

  return items
    .map((item, idx) => {
      const text = typeof item === "string" ? item : item?.text || "";
      const chunks = splitSpeechChunks(text, maxChars);
      if (chunks.length === 0) return null;

      return {
        id: typeof item === "object" && item?.id ? item.id : `segment-${idx}`,
        blockKey: typeof item === "object" && item?.blockKey ? item.blockKey : null,
        label:
          typeof item === "object" && item?.label
            ? item.label
            : `অংশ ${idx + 1}`,
        text: sanitizeTextForSpeech(text),
        chunks,
      };
    })
    .filter(Boolean);
}
