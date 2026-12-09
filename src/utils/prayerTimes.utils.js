export const BANGLADESH_CITIES = [
  {
    name: "ঢাকা",
    nameEn: "Dhaka",
    latitude: 23.8103,
    longitude: 90.4125,
    aliases: [
      "dhaka",
      "ঢাকা",
      "dacca",
      "gazipur",
      "narayanganj",
      "savar",
      "tongi",
      "tangail",
      "narsingdi",
      "manikganj",
      "munshiganj",
      "faridpur",
      "madaripur",
      "shariatpur",
      "gopalganj",
      "rajbari",
      "kishoreganj",
    ],
  },
  {
    name: "চট্টগ্রাম",
    nameEn: "Chattogram",
    latitude: 22.3569,
    longitude: 91.7832,
    aliases: [
      "chattogram",
      "chittagong",
      "চট্টগ্রাম",
      "comilla",
      "cumilla",
      "coxs bazar",
      "cox bazar",
      "coxsbazar",
      "noakhali",
      "feni",
      "chandpur",
      "brahmanbaria",
      "lakshmipur",
      "rangamati",
      "bandarban",
      "khagrachhari",
      "khagrachari",
    ],
  },
  {
    name: "সিলেট",
    nameEn: "Sylhet",
    latitude: 24.8949,
    longitude: 91.8687,
    aliases: [
      "sylhet",
      "সিলেট",
      "moulvibazar",
      "maulvibazar",
      "habiganj",
      "sunamganj",
      "srimangal",
      "sreemangal",
    ],
  },
  {
    name: "রাজশাহী",
    nameEn: "Rajshahi",
    latitude: 24.3745,
    longitude: 88.6042,
    aliases: [
      "rajshahi",
      "রাজশাহী",
      "bogra",
      "bogura",
      "pabna",
      "sirajganj",
      "natore",
      "naogaon",
      "chapainawabganj",
      "nawabganj",
      "joypurhat",
    ],
  },
  {
    name: "খুলনা",
    nameEn: "Khulna",
    latitude: 22.8456,
    longitude: 89.5403,
    aliases: [
      "khulna",
      "খুলনা",
      "jessore",
      "jashore",
      "kushtia",
      "satkhira",
      "bagerhat",
      "chuadanga",
      "jhenaidah",
      "magura",
      "meherpur",
      "narail",
      "benapole",
    ],
  },
  {
    name: "বরিশাল",
    nameEn: "Barishal",
    latitude: 22.701,
    longitude: 90.3535,
    aliases: [
      "barishal",
      "barisal",
      "বরিশাল",
      "patuakhali",
      "bhola",
      "pirojpur",
      "jhalokati",
      "jhalokathi",
      "barguna",
      "kuakata",
    ],
  },
  {
    name: "রংপুর",
    nameEn: "Rangpur",
    latitude: 25.7439,
    longitude: 89.2752,
    aliases: [
      "rangpur",
      "রংপুর",
      "dinajpur",
      "gaibandha",
      "kurigram",
      "lalmonirhat",
      "nilphamari",
      "panchagarh",
      "thakurgaon",
      "saidpur",
    ],
  },
  {
    name: "ময়মনসিংহ",
    nameEn: "Mymensingh",
    latitude: 24.7471,
    longitude: 90.4203,
    aliases: [
      "mymensingh",
      "ময়মনসিংহ",
      "ময়মনসিংহ",
      "jamalpur",
      "netrokona",
      "netrakona",
      "sherpur",
    ],
  },
];

const degToRad = (d) => (d * Math.PI) / 180;
const radToDeg = (r) => (r * 180) / Math.PI;

export function isInsideBangladesh(latitude, longitude) {
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return false;
  }
  return (
    latitude >= 20.2 &&
    latitude <= 26.8 &&
    longitude >= 87.9 &&
    longitude <= 92.8
  );
}

export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const earthRadiusKm = 6371;
  const dLat = degToRad(lat2 - lat1);
  const dLon = degToRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(degToRad(lat1)) *
      Math.cos(degToRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

/**
 * Resolves GPS coordinates strictly to the nearest Bangladesh division.
 * Coordinates outside Bangladesh fall back to Dhaka (index 0).
 */
export function findNearestBangladeshDivision(latitude, longitude) {
  if (!isInsideBangladesh(latitude, longitude)) {
    return {
      index: 0,
      city: BANGLADESH_CITIES[0],
      distanceKm: null,
      insideBangladesh: false,
    };
  }

  let bestIndex = 0;
  let minDistance = Infinity;

  for (let i = 0; i < BANGLADESH_CITIES.length; i++) {
    const city = BANGLADESH_CITIES[i];
    const dist = haversineDistanceKm(
      latitude,
      longitude,
      city.latitude,
      city.longitude
    );
    if (dist < minDistance) {
      minDistance = dist;
      bestIndex = i;
    }
  }

  return {
    index: bestIndex,
    city: BANGLADESH_CITIES[bestIndex],
    distanceKm: Math.round(minDistance * 10) / 10,
    insideBangladesh: true,
  };
}

const normalizeLocationToken = (value) => {
  if (!value || typeof value !== "string") return "";
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/['’`.]/g, "")
    .replace(/[-_]/g, " ")
    .replace(/\b(division|district|sadar|zila|zilla|city|bibhag)\b/g, " ")
    .replace(/(বিভাগ|জেলা|সদর)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

/**
 * Matches an English or Bengali division, city, or district name against
 * one of the 8 Bangladesh divisions. Returns index 0..7 or -1 if unmatched.
 */
export function matchBangladeshDivisionByName(nameOrRegion) {
  const token = normalizeLocationToken(nameOrRegion);
  if (!token) return -1;

  for (let i = 0; i < BANGLADESH_CITIES.length; i++) {
    const city = BANGLADESH_CITIES[i];
    if (
      normalizeLocationToken(city.nameEn) === token ||
      normalizeLocationToken(city.name) === token
    ) {
      return i;
    }
    const aliases = city.aliases || [];
    for (const alias of aliases) {
      if (normalizeLocationToken(alias) === token) {
        return i;
      }
    }
  }

  for (let i = 0; i < BANGLADESH_CITIES.length; i++) {
    const aliases = BANGLADESH_CITIES[i].aliases || [];
    for (const alias of aliases) {
      const normalizedAlias = normalizeLocationToken(alias);
      if (normalizedAlias.length >= 4 && token.includes(normalizedAlias)) {
        return i;
      }
    }
  }

  return -1;
}

export function parseLocationPreference(rawIndex, rawSource) {
  let index = null;
  if (rawIndex !== null && rawIndex !== undefined && rawIndex !== "") {
    const parsed = Number(rawIndex);
    if (
      Number.isInteger(parsed) &&
      parsed >= 0 &&
      parsed < BANGLADESH_CITIES.length
    ) {
      index = parsed;
    }
  }
  const source =
    rawSource === "manual" || rawSource === "auto" ? rawSource : null;
  return { index, source };
}

const normalizeMinutes = (decimalHours) => {
  let h = ((decimalHours % 24) + 24) % 24;
  let totalMinutes = Math.round(h * 60);
  if (totalMinutes >= 1440) totalMinutes -= 1440;
  return totalMinutes;
};

const formatMinutes12Hour = (totalMinutes) => {
  const hours24 = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const hours12 = hours24 % 12 || 12;
  const period = hours24 >= 12 ? "PM" : "AM";
  return `${hours12}:${String(minutes).padStart(2, "0")} ${period}`;
};

const parse24HourToMinutes = (rawTime) => {
  if (!rawTime || typeof rawTime !== "string") return null;
  const match = rawTime.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
};

const buildScheduleResult = (minutesMap, date = new Date()) => {
  const tz = 6; // Bangladesh Standard Time (UTC+6)
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  const bdMinutes = (utcMinutes + tz * 60) % 1440;

  const schedule = [
    { label: "ফজর", minutes: minutesMap.fajr },
    { label: "যোহর", minutes: minutesMap.dhuhr },
    { label: "আসর", minutes: minutesMap.asr },
    { label: "মাগরিব", minutes: minutesMap.maghrib },
    { label: "ইশা", minutes: minutesMap.isha },
  ];

  const upcoming = schedule.find((item) => item.minutes > bdMinutes);
  const nextEntry = upcoming || schedule[0];

  return {
    fajr: formatMinutes12Hour(minutesMap.fajr),
    dhuhr: formatMinutes12Hour(minutesMap.dhuhr),
    asr: formatMinutes12Hour(minutesMap.asr),
    maghrib: formatMinutes12Hour(minutesMap.maghrib),
    isha: formatMinutes12Hour(minutesMap.isha),
    nextPrayer: nextEntry.label,
    nextPrayerTime: formatMinutes12Hour(nextEntry.minutes),
  };
};

/**
 * Converts a server 24-hour timing payload ({ Fajr, Dhuhr, Asr, Maghrib, Isha })
 * into formatted 12-hour strings and computes nextPrayer in UTC+6.
 */
export function buildPrayerTimesFrom24HourMap(timings24, date = new Date()) {
  if (!timings24 || typeof timings24 !== "object") return null;
  const fajr = parse24HourToMinutes(timings24.Fajr ?? timings24.fajr);
  const dhuhr = parse24HourToMinutes(timings24.Dhuhr ?? timings24.dhuhr);
  const asr = parse24HourToMinutes(timings24.Asr ?? timings24.asr);
  const maghrib = parse24HourToMinutes(timings24.Maghrib ?? timings24.maghrib);
  const isha = parse24HourToMinutes(timings24.Isha ?? timings24.isha);

  if (
    fajr === null ||
    dhuhr === null ||
    asr === null ||
    maghrib === null ||
    isha === null
  ) {
    return null;
  }

  return buildScheduleResult({ fajr, dhuhr, asr, maghrib, isha }, date);
}

/**
 * Computes daily Islamic prayer times for a given coordinate using
 * University of Islamic Sciences, Karachi solar angles (Fajr 18 deg, Isha 18 deg)
 * and identifies the next upcoming prayer in Bangladesh Standard Time (UTC+6).
 *
 * @param {Date} [date=new Date()]
 * @param {number} [latitude=23.8103]
 * @param {number} [longitude=90.4125]
 * @returns {{ fajr: string, dhuhr: string, asr: string, maghrib: string, isha: string, nextPrayer: string, nextPrayerTime: string }}
 */
export function calculatePrayerTimes(
  date = new Date(),
  latitude = 23.8103,
  longitude = 90.4125
) {
  const tz = 6; // Bangladesh Standard Time (UTC+6)

  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  const diff = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / 86400000);

  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);

  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = degToRad(latitude);
  const noon = 12 + tz - longitude / 15 - eqTime / 60;

  const getHourAngle = (angleBelowHorizonDeg) => {
    const zenithRad = degToRad(90 + angleBelowHorizonDeg);
    const cosH =
      (Math.cos(zenithRad) - Math.sin(latRad) * Math.sin(decl)) /
      (Math.cos(latRad) * Math.cos(decl));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return radToDeg(Math.acos(clamped)) / 15;
  };

  const getAsrHourAngle = (shadowFactor = 1) => {
    const targetAlt = Math.atan(
      1 / (shadowFactor + Math.tan(Math.abs(latRad - decl)))
    );
    const sinAlt = Math.sin(targetAlt);
    const cosH =
      (sinAlt - Math.sin(latRad) * Math.sin(decl)) /
      (Math.cos(latRad) * Math.cos(decl));
    const clamped = Math.max(-1, Math.min(1, cosH));
    return radToDeg(Math.acos(clamped)) / 15;
  };

  const fajrMin = normalizeMinutes(noon - getHourAngle(18));
  const dhuhrMin = normalizeMinutes(noon + 0.03);
  const asrMin = normalizeMinutes(noon + getAsrHourAngle(1));
  const maghribMin = normalizeMinutes(noon + getHourAngle(0.833) + 0.03);
  const ishaMin = normalizeMinutes(noon + getHourAngle(18));

  return buildScheduleResult(
    {
      fajr: fajrMin,
      dhuhr: dhuhrMin,
      asr: asrMin,
      maghrib: maghribMin,
      isha: ishaMin,
    },
    date
  );
}
