import {
  BANGLADESH_CITIES,
  findNearestBangladeshDivision,
  isInsideBangladesh,
  matchBangladeshDivisionByName,
} from "../../utils/prayerTimes.utils";

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^::1$/,
  /^fc/i,
  /^fd/i,
  /^fe80:/i,
];

function extractClientIp(req) {
  const candidates = [
    req.headers["cf-connecting-ip"],
    req.headers["x-real-ip"],
    req.headers["x-forwarded-for"],
    req.socket?.remoteAddress,
  ];

  for (const raw of candidates) {
    if (!raw || typeof raw !== "string") continue;
    const first = raw.split(",")[0].trim().replace(/^::ffff:/, "");
    if (!first) continue;
    const isPrivate = PRIVATE_IP_PATTERNS.some((pattern) =>
      pattern.test(first)
    );
    if (!isPrivate) return first;
  }

  return null;
}

function resolveFromEdgeHeaders(req) {
  const country = String(
    req.headers["x-vercel-ip-country"] ||
      req.headers["cf-ipcountry"] ||
      req.headers["x-appengine-country"] ||
      ""
  )
    .trim()
    .toUpperCase();

  if (country && country !== "BD" && country !== "BANGLADESH" && country !== "XX") {
    return { index: 0, source: "default", decidedOutsideBd: true };
  }

  const rawLat =
    req.headers["x-vercel-ip-latitude"] || req.headers["cf-iplatitude"];
  const rawLng =
    req.headers["x-vercel-ip-longitude"] || req.headers["cf-iplongitude"];

  const lat = rawLat !== undefined ? Number(rawLat) : NaN;
  const lng = rawLng !== undefined ? Number(rawLng) : NaN;

  if (isInsideBangladesh(lat, lng)) {
    const resolved = findNearestBangladeshDivision(lat, lng);
    return { index: resolved.index, source: "ip", decidedOutsideBd: false };
  }

  const rawCity = decodeHeaderValue(
    req.headers["x-vercel-ip-city"] ||
      req.headers["cf-ipcity"] ||
      req.headers["x-appengine-city"]
  );
  const rawRegion = decodeHeaderValue(
    req.headers["x-vercel-ip-country-region"] ||
      req.headers["cf-region"] ||
      req.headers["x-appengine-region"]
  );

  const cityMatch = matchBangladeshDivisionByName(rawCity);
  if (cityMatch >= 0) {
    return { index: cityMatch, source: "ip", decidedOutsideBd: false };
  }

  const regionMatch = matchBangladeshDivisionByName(rawRegion);
  if (regionMatch >= 0) {
    return { index: regionMatch, source: "ip", decidedOutsideBd: false };
  }

  return null;
}

function decodeHeaderValue(val) {
  if (!val || typeof val !== "string") return "";
  try {
    return decodeURIComponent(val).trim();
  } catch {
    return val.trim();
  }
}

async function resolveFromIpApi(clientIp) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const url = `https://ipwho.is/${encodeURIComponent(clientIp)}`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data || data.success === false) return null;

    const countryCode = String(data.country_code || "").toUpperCase();
    if (countryCode && countryCode !== "BD") {
      return { index: 0, source: "default" };
    }

    const lat = Number(data.latitude);
    const lng = Number(data.longitude);
    if (isInsideBangladesh(lat, lng)) {
      const resolved = findNearestBangladeshDivision(lat, lng);
      return { index: resolved.index, source: "ip" };
    }

    const byCity = matchBangladeshDivisionByName(data.city);
    if (byCity >= 0) return { index: byCity, source: "ip" };

    const byRegion = matchBangladeshDivisionByName(data.region);
    if (byRegion >= 0) return { index: byRegion, source: "ip" };

    return countryCode === "BD" ? { index: 0, source: "ip" } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export default async function handler(req, res) {
  if (req.method && req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", "private, no-store, max-age=0");

  let divisionIndex = 0;
  let source = "default";

  const edgeMatch = resolveFromEdgeHeaders(req);
  if (edgeMatch) {
    divisionIndex = edgeMatch.index;
    source = edgeMatch.source;
  } else {
    const clientIp = extractClientIp(req);
    if (clientIp) {
      const ipMatch = await resolveFromIpApi(clientIp);
      if (ipMatch) {
        divisionIndex = ipMatch.index;
        source = ipMatch.source;
      }
    }
  }

  const division =
    BANGLADESH_CITIES[divisionIndex] || BANGLADESH_CITIES[0];

  return res.status(200).json({
    divisionIndex: BANGLADESH_CITIES.indexOf(division),
    divisionName: division.name,
    divisionNameEn: division.nameEn,
    latitude: division.latitude,
    longitude: division.longitude,
    source,
  });
}
