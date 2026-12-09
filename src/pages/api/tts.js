const ALLOWED_LANGS = new Set(["bn", "bn-BD", "bn-IN", "ar", "en"]);
const MAX_TTS_TEXT_LENGTH = 240;

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const rawText = typeof req.query?.q === "string" ? req.query.q.trim() : "";
  const rawLang = typeof req.query?.lang === "string" ? req.query.lang.trim() : "bn";
  const lang = ALLOWED_LANGS.has(rawLang) ? rawLang : "bn";

  if (!rawText) {
    return res.status(400).json({ error: "Missing text query parameter 'q'" });
  }

  const text = rawText.slice(0, MAX_TTS_TEXT_LENGTH);
  const ttsLang = lang.toLowerCase().startsWith("bn") ? "bn" : lang;

  try {
    const upstreamUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(
      ttsLang
    )}&q=${encodeURIComponent(text)}`;

    const upstreamRes = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        Accept: "audio/mpeg, audio/*;q=0.9, */*;q=0.8",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!upstreamRes.ok) {
      return res.status(502).json({
        error: `TTS upstream failed with status ${upstreamRes.status}`,
      });
    }

    const audioBuffer = Buffer.from(await upstreamRes.arrayBuffer());
    if (!audioBuffer.length) {
      return res.status(502).json({ error: "Empty audio response from TTS" });
    }

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", String(audioBuffer.length));
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400");
    if (req.method === "HEAD") {
      return res.status(200).end();
    }
    return res.status(200).send(audioBuffer);
  } catch (err) {
    return res.status(502).json({
      error: err?.name === "TimeoutError" ? "TTS request timed out" : "Failed to synthesize speech audio",
    });
  }
}
