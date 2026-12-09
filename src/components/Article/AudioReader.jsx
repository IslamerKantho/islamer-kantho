import { useState, useMemo } from "react";
import PropTypes from "prop-types";
import clsx from "clsx";
import {
  Volume2,
  Play,
  Pause,
  Square,
  RotateCcw,
  VolumeX,
  FastForward,
  Check,
  Loader2,
} from "lucide-react";
import { toBengaliNumber } from "../../utils/articleContent.utils";
import { useArticleSpeech } from "../../hooks/useArticleSpeech";

const SPEED_OPTIONS = [
  { label: "০.৭৫x", rate: 0.75 },
  { label: "১.০x", rate: 1.0 },
  { label: "১.২৫x", rate: 1.25 },
  { label: "১.৫x", rate: 1.5 },
];

export function AudioReader({ chunks = [], className }) {
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const resetKey = useMemo(
    () => (Array.isArray(chunks) ? chunks.join("||") : ""),
    [chunks]
  );

  const {
    segments,
    ttsStatus,
    currentSegmentIndex,
    playbackRate,
    isSupported,
    ttsError,
    togglePlayPause,
    stop,
    restart,
    changeSpeed,
  } = useArticleSpeech({
    items: chunks,
    resetKey,
  });

  if (!isSupported || segments.length === 0) {
    return null;
  }

  const isPlaying = ttsStatus === "playing";
  const isLoading = ttsStatus === "loading";
  const isPaused = ttsStatus === "paused";
  const isActive = isPlaying || isLoading;

  const progressPercentage = Math.round(
    ((currentSegmentIndex + 1) / segments.length) * 100
  );

  const handleSelectRate = (rate) => {
    changeSpeed(rate);
    setShowSpeedMenu(false);
  };

  return (
    <div
      role="region"
      aria-label="অডিও রিডার - শুনুন"
      className={clsx(
        "rounded-xl border border-primary/20 bg-primary/5 p-4 transition-all duration-300 print:hidden",
        isActive && "ring-1 ring-primary/40 bg-primary/10 shadow-sm",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Info and Status */}
        <div className="flex items-center gap-3">
          <div
            className={clsx(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors",
              isActive
                ? "bg-primary text-white shadow-xs"
                : "bg-white text-primary border border-slate-200"
            )}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <div className="flex items-end justify-center gap-0.5 h-4 w-4">
                <span className="h-4 w-1 bg-white animate-pulse rounded-full" />
                <span className="h-2.5 w-1 bg-white animate-pulse delay-75 rounded-full" />
                <span className="h-3.5 w-1 bg-white animate-pulse delay-150 rounded-full" />
              </div>
            ) : isPaused ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">
                প্রবন্ধটি শুনুন (অডিও রিডার)
              </span>
              <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                বাংলা ভয়েস
              </span>
            </div>
            <p className="text-xs text-slate-600 m-0 mt-0.5">
              {isLoading
                ? "অডিও প্রস্তুত করা হচ্ছে..."
                : isPlaying
                  ? `পড়া হচ্ছে: অংশ ${toBengaliNumber(currentSegmentIndex + 1)} / ${toBengaliNumber(segments.length)}`
                  : isPaused
                    ? "স্থগিত রাখা হয়েছে"
                    : "স্বয়ংক্রিয়ভাবে প্রবন্ধটি শুনে নিন"}
            </p>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {isLoading ? (
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label="প্রস্তুতি বাতিল করুন"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#033b3b] cursor-pointer"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>প্রস্তুত হচ্ছে...</span>
            </button>
          ) : !isPlaying ? (
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPaused ? "পুনরায় শুনুন" : "শুনুন"}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#033b3b] active:scale-95 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{isPaused ? "চালিয়ে যান" : "প্লে করুন"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label="সাময়িক থামান"
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-900 shadow-xs transition-all hover:bg-primary/5 active:scale-95 cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>থামান</span>
            </button>
          )}

          {(isActive || isPaused || currentSegmentIndex > 0) && (
            <button
              type="button"
              onClick={stop}
              aria-label="বন্ধ করুন"
              title="বন্ধ করুন"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-primary/5 transition-colors cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            </button>
          )}

          {(isActive || isPaused || currentSegmentIndex > 0) && (
            <button
              type="button"
              onClick={restart}
              aria-label="শুরু থেকে শুনুন"
              title="শুরু থেকে শুনুন"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-primary/5 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSpeedMenu((prev) => !prev)}
              aria-label="গতি নির্বাচন করুন"
              aria-expanded={showSpeedMenu}
              title="প্লেব্যাক গতি"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:border-primary/40 transition-colors cursor-pointer"
            >
              <FastForward className="h-3 w-3 text-primary" aria-hidden="true" />
              <span>{toBengaliNumber(playbackRate)}x</span>
            </button>

            {showSpeedMenu && (
              <div className="absolute right-0 top-full mt-1.5 z-20 min-w-[100px] rounded-lg border border-slate-200 bg-white p-1 shadow-md">
                <div className="text-[10px] font-bold text-slate-500 px-2 py-1 border-b border-slate-100">
                  গতি
                </div>
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.rate}
                    type="button"
                    onClick={() => handleSelectRate(opt.rate)}
                    className={clsx(
                      "w-full flex items-center justify-between px-2 py-1.5 text-xs rounded text-left transition-colors cursor-pointer",
                      playbackRate === opt.rate
                        ? "bg-primary/10 text-primary font-bold"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <span>{opt.label}</span>
                    {playbackRate === opt.rate && (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {ttsError && (
        <p role="alert" className="mt-2.5 mb-0 text-xs text-red-700 font-medium">
          {ttsError}
        </p>
      )}

      {(isActive || isPaused || currentSegmentIndex > 0) && (
        <div className="mt-3 pt-2 border-t border-primary/10">
          <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
            <span>অগ্রগতি</span>
            <span>{toBengaliNumber(progressPercentage)}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300 rounded-full"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

AudioReader.propTypes = {
  chunks: PropTypes.array,
  className: PropTypes.string,
};

export default AudioReader;
