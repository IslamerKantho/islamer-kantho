import { toBengaliNumber } from "./articleContent.utils";

const GREGORIAN_MONTHS_BN = {
  1: "জানুয়ারি",
  2: "ফেব্রুয়ারি",
  3: "মার্চ",
  4: "এপ্রিল",
  5: "মে",
  6: "জুন",
  7: "জুলাই",
  8: "আগস্ট",
  9: "সেপ্টেম্বর",
  10: "অক্টোবর",
  11: "নভেম্বর",
  12: "ডিসেম্বর",
  january: "জানুয়ারি",
  february: "ফেব্রুয়ারি",
  march: "মার্চ",
  april: "এপ্রিল",
  may: "মে",
  june: "জুন",
  july: "জুলাই",
  august: "আগস্ট",
  september: "সেপ্টেম্বর",
  october: "অক্টোবর",
  november: "নভেম্বর",
  december: "ডিসেম্বর",
};

const HIJRI_MONTHS_BY_NUMBER_BN = {
  1: "মুহাররম",
  2: "সফর",
  3: "রবিউল আউয়াল",
  4: "রবিউস সানি",
  5: "জুমাদাল উলা",
  6: "জুমাদাস সানি",
  7: "রজব",
  8: "শাবান",
  9: "রমজান",
  10: "শাওয়াল",
  11: "জিলকদ",
  12: "জিলহজ্জ",
};

export function toBanglaDigits(value) {
  return toBengaliNumber(value);
}

export function toBanglaGregorianMonth(monthEn, monthNumber) {
  if (monthNumber && GREGORIAN_MONTHS_BN[Number(monthNumber)]) {
    return GREGORIAN_MONTHS_BN[Number(monthNumber)];
  }
  if (!monthEn) return "";
  const normalized = String(monthEn).trim().toLowerCase();
  return GREGORIAN_MONTHS_BN[normalized] || monthEn;
}

export function toBanglaHijriMonth(monthEn, monthNumber) {
  if (monthNumber && HIJRI_MONTHS_BY_NUMBER_BN[Number(monthNumber)]) {
    return HIJRI_MONTHS_BY_NUMBER_BN[Number(monthNumber)];
  }
  if (!monthEn) return "জুমাদাল উলা";
  const normalized = String(monthEn)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (normalized.includes("muharram")) return "মুহাররম";
  if (normalized.includes("safar")) return "সফর";
  if (normalized.includes("rabi") && (normalized.includes("awwal") || normalized.includes("i")))
    return "রবিউল আউয়াল";
  if (normalized.includes("rabi")) return "রবিউস সানি";
  if (normalized.includes("jumada") && (normalized.includes("ula") || normalized.includes("i")))
    return "জুমাদাল উলা";
  if (normalized.includes("jumada")) return "জুমাদাস সানি";
  if (normalized.includes("rajab")) return "রজব";
  if (normalized.includes("sha") && normalized.includes("ban")) return "শাবান";
  if (normalized.includes("ramadan") || normalized.includes("ramazan")) return "রমজান";
  if (normalized.includes("shawwal")) return "শাওয়াল";
  if (normalized.includes("qa") || normalized.includes("qidah")) return "জিলকদ";
  if (normalized.includes("hijjah") || normalized.includes("hijja")) return "জিলহজ্জ";

  return "জুমাদাল উলা";
}

export function formatBanglaDate(dateString) {
  if (!dateString) return "";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return "";
  const day = toBanglaDigits(parsed.getDate());
  const month = GREGORIAN_MONTHS_BN[parsed.getMonth() + 1] || "";
  const year = toBanglaDigits(parsed.getFullYear());
  return `${day} ${month}, ${year}`;
}

export function estimateReadingTime(text = "") {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(2, Math.ceil(words / 180));
  return `${toBanglaDigits(minutes)} মি. পাঠ`;
}

export function gregorianToHijri(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    }).formatToParts(date);

    const day = parseInt(parts.find((p) => p.type === "day")?.value || "15", 10) || 15;
    const monthNumber = parseInt(parts.find((p) => p.type === "month")?.value || "5", 10) || 5;
    const yearStr = (parts.find((p) => p.type === "year")?.value || "1448").replace(/[^0-9]/g, "");
    const year = parseInt(yearStr || "1448", 10) || 1448;

    return {
      day,
      monthNumber,
      monthName: toBanglaHijriMonth("", monthNumber),
      year,
    };
  } catch {
    return {
      day: 15,
      monthNumber: 5,
      monthName: toBanglaHijriMonth("", 5),
      year: 1448,
    };
  }
}
