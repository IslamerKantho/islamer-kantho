import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  normalizeSpeechSegments,
  selectBestBengaliVoice,
} from "../utils/tts.utils";

const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

/**
 * Reliable Bengali article voice-over hook.
 * Uses cached server-synthesized Bengali audio (/api/tts) via a single gesture-unlocked
 * HTMLAudioElement with pre-fetching, and falls back to chunked Web Speech API when offline
 * and a Bengali OS/browser voice is available.
 */
export function useArticleSpeech({
  items = [],
  resetKey = null,
  onActiveBlockChange,
} = {}) {
  const segments = useMemo(() => normalizeSpeechSegments(items), [items]);

  const [ttsStatus, setTtsStatus] = useState("idle"); // "idle" | "loading" | "playing" | "paused"
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [hasBengaliVoice, setHasBengaliVoice] = useState(false);
  const [ttsError, setTtsError] = useState(null);

  const segmentsRef = useRef(segments);
  const statusRef = useRef("idle");
  const segmentIndexRef = useRef(0);
  const chunkIndexRef = useRef(0);
  const rateRef = useRef(1);
  const voiceRef = useRef(null);
  const sessionIdRef = useRef(0);
  const engineRef = useRef("audio"); // "audio" | "speech"
  const audioRef = useRef(null);
  const isAudioUnlockedRef = useRef(false);
  const abortControllerRef = useRef(null);
  const blobCacheRef = useRef(new Map());
  const inFlightCacheRef = useRef(new Map());
  const keepAliveTimerRef = useRef(null);
  const onActiveBlockChangeRef = useRef(onActiveBlockChange);

  useEffect(() => {
    segmentsRef.current = segments;
  }, [segments]);

  useEffect(() => {
    onActiveBlockChangeRef.current = onActiveBlockChange;
  }, [onActiveBlockChange]);

  const clearKeepAlive = useCallback(() => {
    if (keepAliveTimerRef.current) {
      clearInterval(keepAliveTimerRef.current);
      keepAliveTimerRef.current = null;
    }
  }, []);

  const clearBlobCache = useCallback(() => {
    blobCacheRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore revoke errors
      }
    });
    blobCacheRef.current.clear();
    inFlightCacheRef.current.clear();
  }, []);

  const ensureAudioElement = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioRef.current) {
      const audio = new window.Audio();
      audio.preload = "auto";
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const unlockAudioGesture = useCallback(() => {
    const audio = ensureAudioElement();
    if (!audio || isAudioUnlockedRef.current) return;
    isAudioUnlockedRef.current = true;
    try {
      audio.src = SILENT_WAV_DATA_URI;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    } catch {
      // Ignore silent unlock failure
    }
  }, [ensureAudioElement]);

  // Detect optional Bengali browser voice for offline fallback
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return undefined;
    }

    const updateVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      const bnVoice = selectBestBengaliVoice(voices);
      voiceRef.current = bnVoice;
      setHasBengaliVoice(Boolean(bnVoice));
    };

    updateVoice();
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", updateVoice);
      return () => {
        synth.removeEventListener("voiceschanged", updateVoice);
      };
    }
    synth.onvoiceschanged = updateVoice;
    return () => {
      synth.onvoiceschanged = null;
    };
  }, []);

  const stopAllEngines = useCallback(() => {
    clearKeepAlive();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.removeAttribute("src");
        audioRef.current.load();
      } catch {
        // Ignore cleanup errors
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending || synth.paused) {
        synth.cancel();
      }
    }
  }, [clearKeepAlive]);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    stopAllEngines();
    statusRef.current = "idle";
    segmentIndexRef.current = 0;
    chunkIndexRef.current = 0;
    setTtsStatus("idle");
    setCurrentSegmentIndex(0);
    setTtsError(null);
    onActiveBlockChangeRef.current?.(null);
  }, [stopAllEngines]);

  // Stop & clear cached audio when switching articles
  useEffect(() => {
    sessionIdRef.current += 1;
    stopAllEngines();
    clearBlobCache();
    statusRef.current = "idle";
    segmentIndexRef.current = 0;
    chunkIndexRef.current = 0;
    setTtsStatus("idle");
    setCurrentSegmentIndex(0);
    setTtsError(null);
    onActiveBlockChangeRef.current?.(null);
  }, [resetKey, stopAllEngines, clearBlobCache]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      sessionIdRef.current += 1;
      stopAllEngines();
      clearBlobCache();
    };
  }, [stopAllEngines, clearBlobCache]);

  const fetchChunkAudioUrl = useCallback(async (text, signal) => {
    const cached = blobCacheRef.current.get(text);
    if (cached) return cached;

    if (inFlightCacheRef.current.has(text)) {
      return inFlightCacheRef.current.get(text);
    }

    const promise = (async () => {
      const res = await fetch(
        `/api/tts?lang=bn&q=${encodeURIComponent(text)}`,
        { signal }
      );
      if (!res.ok) {
        throw new Error(`TTS HTTP ${res.status}`);
      }
      const blob = await res.blob();
      if (!blob || blob.size === 0) {
        throw new Error("Empty TTS audio blob");
      }
      const objectUrl = URL.createObjectURL(blob);
      blobCacheRef.current.set(text, objectUrl);
      return objectUrl;
    })().finally(() => {
      inFlightCacheRef.current.delete(text);
    });

    inFlightCacheRef.current.set(text, promise);
    return promise;
  }, []);

  const getNextChunkCoords = useCallback((segIdx, chkIdx) => {
    const segs = segmentsRef.current;
    const currentSeg = segs[segIdx];
    if (currentSeg && chkIdx + 1 < currentSeg.chunks.length) {
      return { segmentIdx: segIdx, chunkIdx: chkIdx + 1 };
    }
    if (segIdx + 1 < segs.length) {
      return { segmentIdx: segIdx + 1, chunkIdx: 0 };
    }
    return null;
  }, []);

  const prefetchNextChunk = useCallback(
    (segIdx, chkIdx) => {
      const next = getNextChunkCoords(segIdx, chkIdx);
      if (!next) return;
      const nextText =
        segmentsRef.current[next.segmentIdx]?.chunks?.[next.chunkIdx];
      if (!nextText || blobCacheRef.current.has(nextText)) return;
      fetchChunkAudioUrl(nextText).catch(() => {
        // Silent prefetch failure; handled on active playback if still offline
      });
    },
    [getNextChunkCoords, fetchChunkAudioUrl]
  );

  const playChunkRef = useRef(null);

  const advanceOrFinish = useCallback(
    (segIdx, chkIdx, sessionId) => {
      if (
        sessionId !== sessionIdRef.current ||
        statusRef.current !== "playing"
      ) {
        return;
      }
      const next = getNextChunkCoords(segIdx, chkIdx);
      if (next && playChunkRef.current) {
        playChunkRef.current(next.segmentIdx, next.chunkIdx, {
          fromTransition: true,
        });
      } else {
        stop();
      }
    },
    [getNextChunkCoords, stop]
  );

  const speakWithWebSpeechFallback = useCallback(
    (chunkText, segIdx, chkIdx, sessionId) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return false;
      }

      const synth = window.speechSynthesis;
      const freshVoices = synth.getVoices() || [];
      const bnVoice = voiceRef.current || selectBestBengaliVoice(freshVoices);

      if (!bnVoice) {
        return false;
      }

      engineRef.current = "speech";
      voiceRef.current = bnVoice;
      setHasBengaliVoice(true);

      if (synth.paused) {
        synth.resume();
      }

      const utterance = new window.SpeechSynthesisUtterance(chunkText);
      utterance.voice = bnVoice;
      utterance.lang = bnVoice.lang || "bn-BD";
      utterance.rate = rateRef.current || 1;

      utterance.onstart = () => {
        if (sessionId !== sessionIdRef.current) return;
        statusRef.current = "playing";
        setTtsStatus("playing");
      };

      utterance.onend = () => {
        clearKeepAlive();
        advanceOrFinish(segIdx, chkIdx, sessionId);
      };

      utterance.onerror = (event) => {
        clearKeepAlive();
        if (sessionId !== sessionIdRef.current) return;
        if (event?.error === "canceled" || event?.error === "interrupted") {
          return;
        }
        sessionIdRef.current += 1;
        statusRef.current = "idle";
        setTtsStatus("idle");
        setTtsError("এই ডিভাইসে অডিও পাঠ চালু করা যায়নি।");
        onActiveBlockChangeRef.current?.(null);
      };

      clearKeepAlive();
      statusRef.current = "playing";
      setTtsStatus("playing");
      synth.speak(utterance);

      // Keep Chromium SpeechSynthesis alive if a chunk approaches 10+ seconds
      keepAliveTimerRef.current = setInterval(() => {
        if (
          sessionId !== sessionIdRef.current ||
          statusRef.current !== "playing"
        ) {
          clearKeepAlive();
          return;
        }
        if (synth.speaking && !synth.paused) {
          synth.pause();
          synth.resume();
        }
      }, 10000);

      return true;
    },
    [advanceOrFinish, clearKeepAlive]
  );

  const playChunk = useCallback(
    async (segIdx, chkIdx = 0, { fromTransition = false } = {}) => {
      const segs = segmentsRef.current;
      if (!segs.length || segIdx < 0 || segIdx >= segs.length) {
        stop();
        return;
      }

      const segment = segs[segIdx];
      const chunkText = segment?.chunks?.[chkIdx];
      if (!chunkText) {
        const next = getNextChunkCoords(segIdx, chkIdx);
        if (next) {
          playChunk(next.segmentIdx, next.chunkIdx, { fromTransition });
        } else {
          stop();
        }
        return;
      }

      sessionIdRef.current += 1;
      const mySessionId = sessionIdRef.current;

      if (!fromTransition) {
        stopAllEngines();
      } else {
        clearKeepAlive();
      }

      segmentIndexRef.current = segIdx;
      chunkIndexRef.current = chkIdx;
      setCurrentSegmentIndex(segIdx);
      setTtsError(null);
      onActiveBlockChangeRef.current?.(segment.blockKey || null);

      if (!fromTransition) {
        statusRef.current = "loading";
        setTtsStatus("loading");
      }

      const audio = ensureAudioElement();
      if (!audio) {
        const fallbackOk = speakWithWebSpeechFallback(
          chunkText,
          segIdx,
          chkIdx,
          mySessionId
        );
        if (!fallbackOk) {
          statusRef.current = "idle";
          setTtsStatus("idle");
          setTtsError("আপনার ব্রাউজারে অডিও পাঠ সুবিধা পাওয়া যায়নি।");
        }
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const objectUrl = await fetchChunkAudioUrl(chunkText, controller.signal);
        if (mySessionId !== sessionIdRef.current) return;

        engineRef.current = "audio";
        audio.onended = () => {
          advanceOrFinish(segIdx, chkIdx, mySessionId);
        };
        audio.onerror = () => {
          if (mySessionId !== sessionIdRef.current) return;
          const fallbackOk = speakWithWebSpeechFallback(
            chunkText,
            segIdx,
            chkIdx,
            mySessionId
          );
          if (!fallbackOk) {
            sessionIdRef.current += 1;
            statusRef.current = "idle";
            setTtsStatus("idle");
            setTtsError("অডিও পাঠ চালু করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
            onActiveBlockChangeRef.current?.(null);
          }
        };

        audio.src = objectUrl;
        audio.playbackRate = rateRef.current || 1;
        await audio.play();

        if (mySessionId !== sessionIdRef.current) {
          audio.pause();
          return;
        }

        statusRef.current = "playing";
        setTtsStatus("playing");
        prefetchNextChunk(segIdx, chkIdx);
      } catch (err) {
        if (mySessionId !== sessionIdRef.current || err?.name === "AbortError") {
          return;
        }

        const fallbackOk = speakWithWebSpeechFallback(
          chunkText,
          segIdx,
          chkIdx,
          mySessionId
        );
        if (!fallbackOk) {
          sessionIdRef.current += 1;
          statusRef.current = "idle";
          setTtsStatus("idle");
          setTtsError(
            "অডিও পাঠ চালু করা যায়নি। ইন্টারনেট সংযোগ বা ব্রাউজারের বাংলা ভয়েস পরীক্ষা করুন।"
          );
          onActiveBlockChangeRef.current?.(null);
        }
      }
    },
    [
      stop,
      getNextChunkCoords,
      stopAllEngines,
      clearKeepAlive,
      ensureAudioElement,
      fetchChunkAudioUrl,
      advanceOrFinish,
      prefetchNextChunk,
      speakWithWebSpeechFallback,
    ]
  );

  useEffect(() => {
    playChunkRef.current = playChunk;
  }, [playChunk]);

  const playSegmentAt = useCallback(
    (targetIdx) => {
      if (!segmentsRef.current.length) return;
      unlockAudioGesture();
      const clamped = Math.max(
        0,
        Math.min(segmentsRef.current.length - 1, targetIdx)
      );
      playChunk(clamped, 0);
    },
    [unlockAudioGesture, playChunk]
  );

  const togglePlayPause = useCallback(() => {
    if (!segmentsRef.current.length) return;

    if (statusRef.current === "idle") {
      unlockAudioGesture();
      playChunk(segmentIndexRef.current || 0, chunkIndexRef.current || 0);
      return;
    }

    if (statusRef.current === "loading") {
      stop();
      return;
    }

    if (statusRef.current === "playing") {
      statusRef.current = "paused";
      setTtsStatus("paused");
      clearKeepAlive();
      if (engineRef.current === "audio" && audioRef.current) {
        audioRef.current.pause();
      } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.pause();
      }
      return;
    }

    if (statusRef.current === "paused") {
      unlockAudioGesture();
      if (engineRef.current === "audio" && audioRef.current?.src) {
        statusRef.current = "playing";
        setTtsStatus("playing");
        audioRef.current.playbackRate = rateRef.current || 1;
        audioRef.current.play().catch(() => {
          playChunk(segmentIndexRef.current, chunkIndexRef.current);
        });
      } else {
        playChunk(segmentIndexRef.current, chunkIndexRef.current);
      }
    }
  }, [unlockAudioGesture, playChunk, stop, clearKeepAlive]);

  const prevSegment = useCallback(() => {
    unlockAudioGesture();
    const prevIdx = Math.max(0, segmentIndexRef.current - 1);
    playChunk(prevIdx, 0);
  }, [unlockAudioGesture, playChunk]);

  const nextSegment = useCallback(() => {
    unlockAudioGesture();
    const nextIdx = Math.min(
      segmentsRef.current.length - 1,
      segmentIndexRef.current + 1
    );
    playChunk(nextIdx, 0);
  }, [unlockAudioGesture, playChunk]);

  const restart = useCallback(() => {
    unlockAudioGesture();
    playChunk(0, 0);
  }, [unlockAudioGesture, playChunk]);

  const changeSpeed = useCallback(
    (newRate) => {
      setPlaybackRate(newRate);
      rateRef.current = newRate;

      if (engineRef.current === "audio" && audioRef.current) {
        audioRef.current.playbackRate = newRate;
      } else if (
        engineRef.current === "speech" &&
        statusRef.current === "playing"
      ) {
        playChunk(segmentIndexRef.current, chunkIndexRef.current);
      }
    },
    [playChunk]
  );

  const clearTtsError = useCallback(() => setTtsError(null), []);

  return {
    segments,
    ttsStatus,
    currentSegmentIndex,
    playbackRate,
    hasBengaliVoice,
    isSupported: segments.length > 0,
    ttsError,
    clearTtsError,
    togglePlayPause,
    stop,
    restart,
    prevSegment,
    nextSegment,
    playSegmentAt,
    changeSpeed,
  };
}
