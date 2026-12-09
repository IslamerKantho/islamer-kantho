import { useEffect, useState, useMemo, useRef, useCallback, memo } from "react";
import { MapPin, Loader2, Calendar } from "lucide-react";
import clsx from "clsx";
import {
  BANGLADESH_CITIES,
  calculatePrayerTimes,
  findNearestBangladeshDivision,
  parseLocationPreference,
  buildPrayerTimesFrom24HourMap,
} from "../../utils/prayerTimes.utils";
import {
  toBanglaDigits,
  formatBanglaDate,
  gregorianToHijri,
} from "../../utils/banglaDate.utils";

const CITY_STORAGE_KEY = "ik_prayer_city_index";
const LOCATION_SOURCE_STORAGE_KEY = "ik_prayer_location_source";

const PRAYER_LIST = [
  { key: "fajr", label: "ফজর" },
  { key: "dhuhr", label: "যোহর" },
  { key: "asr", label: "আসর" },
  { key: "maghrib", label: "মাগরিব" },
  { key: "isha", label: "ইশা" },
];

const formatCompactBanglaTime = (timeStr) => {
  if (!timeStr) return "";
  const cleaned = String(timeStr).replace(/\s*(AM|PM)$/i, "").trim();
  return toBanglaDigits(cleaned);
};

const getCurrentPositionPromise = (options) =>
  new Promise((resolve, reject) => {
    if (
      typeof navigator === "undefined" ||
      !navigator.geolocation ||
      typeof navigator.geolocation.getCurrentPosition !== "function"
    ) {
      reject(new Error("Geolocation unavailable"));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });

const SecondaryNavbar = () => {
  const [selectedCityIndex, setSelectedCityIndex] = useState(0);
  const [now, setNow] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [apiSchedule, setApiSchedule] = useState(null);
  const detectRequestIdRef = useRef(0);

  const persistPreference = useCallback((index, source) => {
    try {
      window.localStorage.setItem(CITY_STORAGE_KEY, String(index));
      window.localStorage.setItem(LOCATION_SOURCE_STORAGE_KEY, source);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const detectDivisionLocation = useCallback(async () => {
    const requestId = ++detectRequestIdRef.current;
    setIsDetecting(true);

    const commitAutoDivision = (index) => {
      if (detectRequestIdRef.current !== requestId) return;
      const safeIndex =
        Number.isInteger(index) &&
        index >= 0 &&
        index < BANGLADESH_CITIES.length
          ? index
          : 0;
      setSelectedCityIndex(safeIndex);
      persistPreference(safeIndex, "auto");
      setIsDetecting(false);
    };

    try {
      const position = await getCurrentPositionPromise({
        enableHighAccuracy: false,
        timeout: 6000,
        maximumAge: 300000,
      });

      if (detectRequestIdRef.current !== requestId) return;

      const resolved = findNearestBangladeshDivision(
        position.coords.latitude,
        position.coords.longitude
      );

      if (resolved.insideBangladesh) {
        commitAutoDivision(resolved.index);
        return;
      }

      commitAutoDivision(0);
      return;
    } catch {
      // Browser GPS denied, unavailable, or timed out — fall back to IP geolocation
    }

    if (detectRequestIdRef.current !== requestId) return;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    try {
      const response = await fetch("/api/location", {
        signal: controller.signal,
      });
      if (response.ok) {
        const data = await response.json();
        if (
          detectRequestIdRef.current === requestId &&
          Number.isInteger(data?.divisionIndex) &&
          data.divisionIndex >= 0 &&
          data.divisionIndex < BANGLADESH_CITIES.length
        ) {
          commitAutoDivision(data.divisionIndex);
          return;
        }
      }
    } catch {
      // Ignore IP lookup failure; keep active division cleanly
    } finally {
      clearTimeout(timeoutId);
      if (detectRequestIdRef.current === requestId) {
        setIsDetecting(false);
      }
    }
  }, [persistPreference]);

  useEffect(() => {
    let savedSource = null;
    try {
      const rawIndex = window.localStorage.getItem(CITY_STORAGE_KEY);
      const rawSource = window.localStorage.getItem(
        LOCATION_SOURCE_STORAGE_KEY
      );
      const pref = parseLocationPreference(rawIndex, rawSource);
      if (pref.index !== null) {
        setSelectedCityIndex(pref.index);
      }
      savedSource = pref.source;
    } catch {
      // Ignore storage read errors
    }

    setNow(new Date());
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60000);

    if (savedSource !== "manual") {
      detectDivisionLocation();
    }

    return () => {
      detectRequestIdRef.current += 1;
      clearInterval(timer);
    };
  }, [detectDivisionLocation]);

  const activeCity =
    BANGLADESH_CITIES[selectedCityIndex] || BANGLADESH_CITIES[0];

  useEffect(() => {
    const controller = new AbortController();

    const syncDivisionTimings = async () => {
      try {
        const response = await fetch(
          `/api/prayer-times?city=${encodeURIComponent(activeCity.nameEn)}`,
          { signal: controller.signal }
        );
        if (!response.ok) return;
        const data = await response.json();
        if (controller.signal.aborted || !data?.prayers) return;
        setApiSchedule({
          cityNameEn: activeCity.nameEn,
          prayers: data.prayers,
        });
      } catch {
        // Ignore network/abort errors; local astronomical calculation stays active
      }
    };

    syncDivisionTimings();
    return () => controller.abort();
  }, [activeCity.nameEn]);

  const prayerData = useMemo(() => {
    if (!now) return null;
    if (apiSchedule && apiSchedule.cityNameEn === activeCity.nameEn) {
      const normalized = buildPrayerTimesFrom24HourMap(
        apiSchedule.prayers,
        now
      );
      if (normalized) return normalized;
    }
    return calculatePrayerTimes(
      now,
      activeCity.latitude,
      activeCity.longitude
    );
  }, [now, activeCity, apiSchedule]);

  const gregorianString = useMemo(() => {
    if (!now) return "";
    return formatBanglaDate(now.toISOString());
  }, [now]);

  const hijriString = useMemo(() => {
    if (!now) return "";
    const h = gregorianToHijri(now);
    return `${toBanglaDigits(h.day)} ${h.monthName} ${toBanglaDigits(h.year)} হিজরি`;
  }, [now]);

  const handleCityChange = (e) => {
    const nextIndex = Number(e.target.value);
    detectRequestIdRef.current += 1;
    setIsDetecting(false);
    setSelectedCityIndex(nextIndex);
    persistPreference(nextIndex, "manual");
  };

  const handleLocateClick = () => {
    detectDivisionLocation();
  };

  return (
    <div
      className="sticky top-0 z-40 bg-primary text-white w-full max-w-full border-t border-white/10 border-b border-secondary/30 shadow-sm print:hidden"
      style={{ fontFamily: 'var(--font-hnt), "Arial", sans-serif' }}
    >
      <div className="container-lg mx-auto w-full max-w-full px-3 sm:px-4 py-1.5 flex flex-row items-center justify-between gap-4 overflow-x-auto no-scrollbar whitespace-nowrap text-[clamp(0.74rem,0.71rem+0.18vw,0.84rem)] leading-snug">
        {/* Left Group: Interactive Division Selector, Locate Trigger & Five Daily Prayer Times */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <div className="inline-flex items-center gap-0.5 pr-2 border-r border-white/20">
            <button
              type="button"
              onClick={handleLocateClick}
              disabled={isDetecting}
              aria-label="বর্তমান বিভাগ নির্ণয় করুন"
              aria-busy={isDetecting}
              title="বর্তমান অবস্থান থেকে বিভাগ নির্ণয় করুন"
              className="inline-flex items-center justify-center p-1 -ml-1 rounded text-secondary hover:bg-white/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary/70 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isDetecting ? (
                <Loader2
                  className="h-3.5 w-3.5 shrink-0 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>
            <select
              aria-label="নামাজের স্থান নির্বাচন করুন"
              value={selectedCityIndex}
              onChange={handleCityChange}
              className="bg-primary text-secondary font-bold text-xs sm:text-[13px] border-none focus:outline-none focus:ring-1 focus:ring-secondary/60 rounded py-0.5 pr-1 cursor-pointer"
            >
              {BANGLADESH_CITIES.map((city, idx) => (
                <option
                  key={city.nameEn}
                  value={idx}
                  className="bg-primary text-white font-medium"
                >
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          {prayerData ? (
            <div className="flex items-center gap-2 sm:gap-3 text-white/95 font-medium">
              {PRAYER_LIST.map((item) => {
                const isNext = prayerData.nextPrayer === item.label;
                return (
                  <span
                    key={item.key}
                    title={isNext ? `পরবর্তী ওয়াক্ত: ${item.label}` : item.label}
                    className={clsx(
                      "inline-flex items-center gap-1 shrink-0 tabular-nums transition-colors",
                      isNext &&
                        "bg-white/15 border border-secondary/50 rounded px-1.5 py-0.5 text-white"
                    )}
                  >
                    <strong className="font-bold text-secondary">
                      {item.label}:
                    </strong>
                    <span>{formatCompactBanglaTime(prayerData[item.key])}</span>
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="animate-pulse bg-white/20 h-4 w-56 rounded" />
          )}
        </div>

        {/* Right Group: Gregorian & Hijri Date in Bangla */}
        <div className="flex items-center justify-end font-semibold text-white/95 shrink-0 pl-2.5 border-l border-white/15">
          {gregorianString && hijriString ? (
            <span className="inline-flex items-center gap-1.5">
              <Calendar
                className="h-3.5 w-3.5 shrink-0 text-secondary"
                aria-hidden="true"
              />
              <span>
                {gregorianString} · {hijriString}
              </span>
            </span>
          ) : (
            <span className="animate-pulse bg-white/20 h-4 w-44 rounded" />
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(SecondaryNavbar);
