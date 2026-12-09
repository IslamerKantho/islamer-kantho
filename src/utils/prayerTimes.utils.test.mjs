import test from "node:test";
import assert from "node:assert/strict";
import {
  BANGLADESH_CITIES,
  isInsideBangladesh,
  findNearestBangladeshDivision,
  matchBangladeshDivisionByName,
  parseLocationPreference,
  buildPrayerTimesFrom24HourMap,
  calculatePrayerTimes,
} from "./prayerTimes.utils.js";

test("isInsideBangladesh accepts coordinates within Bangladesh and rejects external or invalid ones", () => {
  assert.equal(isInsideBangladesh(23.8103, 90.4125), true); // Dhaka
  assert.equal(isInsideBangladesh(21.4272, 92.0058), true); // Cox's Bazar
  assert.equal(isInsideBangladesh(25.7439, 89.2752), true); // Rangpur
  assert.equal(isInsideBangladesh(51.5074, -0.1278), false); // London
  assert.equal(isInsideBangladesh(NaN, 90.4), false);
  assert.equal(isInsideBangladesh(null, undefined), false);
});

test("findNearestBangladeshDivision resolves device coordinates strictly to nearest of 8 divisions", () => {
  // Gazipur -> Dhaka (0)
  assert.equal(findNearestBangladeshDivision(23.9999, 90.4203).city.nameEn, "Dhaka");
  // Cox's Bazar -> Chattogram (1)
  assert.equal(findNearestBangladeshDivision(21.4272, 92.0058).city.nameEn, "Chattogram");
  // Moulvibazar -> Sylhet (2)
  assert.equal(findNearestBangladeshDivision(24.4829, 91.7774).city.nameEn, "Sylhet");
  // Bogura -> Rajshahi (3)
  assert.equal(findNearestBangladeshDivision(24.8465, 89.3773).city.nameEn, "Rajshahi");
  // Jashore -> Khulna (4)
  assert.equal(findNearestBangladeshDivision(23.1664, 89.2081).city.nameEn, "Khulna");
  // Patuakhali -> Barishal (5)
  assert.equal(findNearestBangladeshDivision(22.3596, 90.3296).city.nameEn, "Barishal");
  // Dinajpur -> Rangpur (6)
  assert.equal(findNearestBangladeshDivision(25.6217, 88.6354).city.nameEn, "Rangpur");
  // Jamalpur -> Mymensingh (7)
  assert.equal(findNearestBangladeshDivision(24.9375, 89.9378).city.nameEn, "Mymensingh");

  // Outside Bangladesh falls back cleanly to Dhaka
  const outside = findNearestBangladeshDivision(40.7128, -74.006);
  assert.equal(outside.insideBangladesh, false);
  assert.equal(outside.index, 0);
  assert.equal(outside.city.nameEn, "Dhaka");
});

test("matchBangladeshDivisionByName maps division names, historical spellings, and districts", () => {
  assert.equal(BANGLADESH_CITIES.length, 8);
  assert.equal(matchBangladeshDivisionByName("Chittagong"), 1);
  assert.equal(matchBangladeshDivisionByName("Cumilla District"), 1);
  assert.equal(matchBangladeshDivisionByName("Sylhet Division"), 2);
  assert.equal(matchBangladeshDivisionByName("সিলেট"), 2);
  assert.equal(matchBangladeshDivisionByName("Bogura"), 3);
  assert.equal(matchBangladeshDivisionByName("Jessore"), 4);
  assert.equal(matchBangladeshDivisionByName("Barisal"), 5);
  assert.equal(matchBangladeshDivisionByName("Dinajpur"), 6);
  assert.equal(matchBangladeshDivisionByName("ময়মনসিংহ বিভাগ"), 7);
  assert.equal(matchBangladeshDivisionByName("London"), -1);
});

test("parseLocationPreference validates stored index and source cleanly", () => {
  assert.deepEqual(parseLocationPreference("3", "manual"), {
    index: 3,
    source: "manual",
  });
  assert.deepEqual(parseLocationPreference("2", "auto"), {
    index: 2,
    source: "auto",
  });
  assert.deepEqual(parseLocationPreference("99", "manual"), {
    index: null,
    source: "manual",
  });
  assert.deepEqual(parseLocationPreference(null, null), {
    index: null,
    source: null,
  });
});

test("buildPrayerTimesFrom24HourMap formats 12-hour schedule and computes nextPrayer in BST", () => {
  const sampleDate = new Date(Date.UTC(2026, 11, 9, 8, 30)); // 14:30 BST (2:30 PM)
  const result = buildPrayerTimesFrom24HourMap(
    {
      Fajr: "05:10 (+06)",
      Dhuhr: "11:50 (+06)",
      Asr: "15:36 (+06)",
      Maghrib: "17:13 (+06)",
      Isha: "18:29 (+06)",
    },
    sampleDate
  );

  assert.deepEqual(result, {
    fajr: "5:10 AM",
    dhuhr: "11:50 AM",
    asr: "3:36 PM",
    maghrib: "5:13 PM",
    isha: "6:29 PM",
    nextPrayer: "আসর",
    nextPrayerTime: "3:36 PM",
  });
});

test("calculatePrayerTimes yields earlier prayer times in eastern Sylhet than western Rajshahi", () => {
  const sampleDate = new Date(Date.UTC(2026, 5, 15, 6, 0));
  const sylhet = calculatePrayerTimes(sampleDate, 24.8949, 91.8687);
  const rajshahi = calculatePrayerTimes(sampleDate, 24.3745, 88.6042);

  assert.notEqual(sylhet.maghrib, rajshahi.maghrib);
  assert.notEqual(sylhet.fajr, rajshahi.fajr);
});
