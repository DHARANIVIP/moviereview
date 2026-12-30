"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Mic } from "lucide-react";
import { ResultPanel } from "@/components/analyzer/ResultPanel";
import { useReviews } from "@/context/ReviewContext";
import { EXAMPLE_REVIEWS } from "@/data/presets";
import { useSentiment } from "@/hooks/useSentiment";
import { cn } from "@/lib/utils";

const MAX_CHARS = 2500;

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export default function AnalyzerPage() {
  const { addReview, preferences } = useReviews();
  const { result, loading, error, analyze, reset, setError } = useSentiment();

  const [movieTitle, setMovieTitle] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [savedToHistory, setSavedToHistory] = useState(false);
  const [cursor, setCursor] = useState({ x: 50, y: 40 });

  // Voice input (Web Speech API)
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseTextRef = useRef<string>("");
  const finalTranscriptRef = useRef<string>("");

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore cleanup errors
      }
      recognitionRef.current = null;
    };
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  const toggleVoiceInput = async () => {
    if (isListening) {
      stopListening();
      setVoiceMessage(null);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceMessage(
        "Voice input is not supported in this browser. Please use Chrome or Edge."
      );
      return;
    }

    setVoiceMessage("Starting microphone…");
    if (error) setError(null);

    // Explicitly wake/verify the microphone device before starting Web Speech API
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        setIsListening(false);
        setVoiceMessage(
          "Microphone access was blocked or no microphone was found."
        );
        return;
      }
    }

    const trimmedExisting = reviewText.trimEnd();
    baseTextRef.current = trimmedExisting;
    finalTranscriptRef.current = "";

    try {
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || "en-US";

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript?.trim() ?? "";
          if (piece) parts.push(piece);
        }
        const spoken = parts.join(" ").trim();
        finalTranscriptRef.current = spoken;
        const combined = baseTextRef.current
          ? spoken
            ? `${baseTextRef.current} ${spoken}`
            : baseTextRef.current
          : spoken;
        setReviewText(combined.slice(0, MAX_CHARS));
        setVoiceMessage(spoken ? "Listening — transcribing live…" : "Listening — speak now…");
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setVoiceMessage("Microphone permission was denied in browser settings.");
        } else if (event.error === "audio-capture") {
          setVoiceMessage("No working microphone detected on this device.");
        } else if (event.error === "network") {
          setVoiceMessage(
            "Chrome speech-to-text requires internet access to Google Speech servers, which is blocked on this network."
          );
        } else if (event.error === "no-speech") {
          setVoiceMessage("No speech detected. Check your microphone input and try again.");
        } else if (event.error !== "aborted") {
          setVoiceMessage(`Voice input stopped (${event.error}).`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      setVoiceMessage("Listening — speak now…");
    } catch {
      setIsListening(false);
      setVoiceMessage("Unable to start voice recognition.");
    }
  };

  const wordCount = useMemo(() => {
    const trimmed = reviewText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [reviewText]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursor({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    stopListening();
    setVoiceMessage(null);
    setSavedToHistory(false);
    const prediction = await analyze({ movieTitle, reviewText });
    if (prediction && preferences.autoSaveToHistory) {
      addReview(movieTitle || "Untitled Film", reviewText, prediction);
      setSavedToHistory(true);
    }
  };

  const handlePreset = (preset: (typeof EXAMPLE_REVIEWS)[number]) => {
    stopListening();
    setVoiceMessage(null);
    setMovieTitle(preset.movieTitle);
    setReviewText(preset.reviewText);
    setError(null);
    setSavedToHistory(false);
  };

  const handleReset = () => {
    stopListening();
    setVoiceMessage(null);
    setMovieTitle("");
    setReviewText("");
    setSavedToHistory(false);
    reset();
  };

  const spotlightColor = !result
    ? "rgba(234, 181, 74, 0.04)"
    : result.sentiment === "positive"
    ? "rgba(52, 211, 153, 0.04)"
    : "rgba(244, 63, 94, 0.04)";

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-[calc(100vh-75px)] w-full overflow-x-hidden bg-[#101113] text-[#F5F5F5]"
    >
      {/* Interactive ambient spotlight (very soft & understated) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-[background] duration-500 ease-out"
        style={{
          background: `radial-gradient(960px circle at ${cursor.x}% ${cursor.y}%, ${spotlightColor}, transparent 78%)`,
        }}
      />

      {/* Ultra-fine 35mm film grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.025]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
        }}
      />

      {/* Subtle cinema vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.55) 100%)",
        }}
      />

      <div className="relative z-10 flex min-h-[calc(100vh-75px)] w-full flex-col px-8 py-12 sm:py-14 lg:px-16 lg:py-16 xl:px-20">
        {/* Editorial page header */}
        <header className="border-b border-white/10 pb-7">
          <h1 className="font-editorial text-[36px] font-medium leading-tight tracking-[-0.02em] text-[#F5F5F5] sm:text-[44px]">
            Review Analyzer
          </h1>
          <p className="mt-2 text-[15px] text-[#A1A1AA] sm:text-[16px]">
            Paste a movie review to inspect its critical sentiment and tone.
          </p>
        </header>

        {/* Open, unboxed 2-column split */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-12">
          {/* Left Side: Review Desk */}
          <form
            onSubmit={handleAnalyze}
            noValidate
            className="flex flex-col justify-between gap-8 py-10 lg:col-span-7 lg:border-r lg:border-white/10 lg:pr-16 xl:pr-20"
          >
            <div className="space-y-7">
              {/* Movie Name: borderless bottom-line journal input */}
              <div>
                <label
                  htmlFor="movie-title"
                  className="block text-[12px] font-medium uppercase tracking-[0.14em] text-[#8E8E93]"
                >
                  Movie Name
                </label>
                <input
                  id="movie-title"
                  type="text"
                  value={movieTitle}
                  onChange={(e) => setMovieTitle(e.target.value)}
                  placeholder="In the Mood for Love"
                  maxLength={120}
                  className="mt-2 w-full border-0 border-b border-white/15 bg-transparent px-0 py-2.5 font-editorial text-[24px] text-[#F5F5F5] placeholder:text-[#52525B] outline-none transition-colors focus:border-white/40 focus:outline-none focus:ring-0 focus-visible:outline-none sm:text-[26px]"
                />
              </div>

              {/* Movie Review */}
              <div>
                <div className="mb-2.5 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="review-text"
                    className="block text-[12px] font-medium uppercase tracking-[0.14em] text-[#8E8E93]"
                  >
                    Movie Review
                  </label>
                  <span className="tabular-nums text-[12px] text-[#71717A]">
                    {wordCount} {wordCount === 1 ? "word" : "words"} ·{" "}
                    <span
                      className={cn(
                        reviewText.length > MAX_CHARS * 0.9 && "text-rose-400"
                      )}
                    >
                      {reviewText.length}
                    </span>{" "}
                    / {MAX_CHARS}
                  </span>
                </div>

                <textarea
                  id="review-text"
                  value={reviewText}
                  onChange={(e) => {
                    setReviewText(e.target.value.slice(0, MAX_CHARS));
                    if (error) setError(null);
                  }}
                  rows={8}
                  placeholder="Write or paste a film review…"
                  className="w-full resize-y border-0 border-b border-white/15 bg-white/[0.02] p-4 text-[16px] leading-[1.7] text-[#F4F4F5] placeholder:text-[#52525B] outline-none transition-colors focus:border-white/40 focus:bg-white/[0.03] focus:outline-none focus:ring-0 focus-visible:outline-none"
                />

                {voiceMessage && (
                  <p className="mt-2 text-[12px] text-[#A1A1AA]">{voiceMessage}</p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border-l-2 border-rose-400/80 pl-3.5 text-[14px] text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div className="space-y-6">
              {/* Single-row action bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] bg-[#EAB54A] px-5 py-2.5 text-[14px] font-medium text-[#121212] transition-colors duration-150 hover:bg-[#f0c15e] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>{loading ? "Analyzing…" : "Analyze Review"}</span>
                    {!loading && <ArrowRight className="h-4 w-4" strokeWidth={1.75} />}
                  </button>

                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    aria-label={
                      isListening ? "Stop voice input" : "Start voice input"
                    }
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-2 rounded-[2px] border px-4 py-2.5 text-[14px] font-medium transition-colors duration-150",
                      isListening
                        ? "border-rose-400/60 bg-rose-500/10 text-rose-200 hover:bg-rose-500/15"
                        : "border-white/[0.18] bg-white/[0.03] text-zinc-200 hover:border-[#EAB54A]/60 hover:text-white"
                    )}
                  >
                    {isListening ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 animate-pulse rounded-full bg-rose-400"
                        />
                        <span>Listening…</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" strokeWidth={1.75} />
                        <span>Voice Input</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={loading && !reviewText}
                    className="cursor-pointer text-[14px] text-[#A1A1AA] transition-colors hover:text-[#F5F5F5] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Clear
                  </button>
                </div>

                <span className="text-[12px] text-[#71717A]">
                  {preferences.autoSaveToHistory ? "Auto-save on" : "Auto-save off"}
                </span>
              </div>

              {/* Single-row inline samples */}
              <div className="flex items-center gap-x-2.5 overflow-x-auto text-[13px] whitespace-nowrap">
                <span className="shrink-0 text-[#71717A]">Samples:</span>
                {EXAMPLE_REVIEWS.map((preset, idx) => (
                  <React.Fragment key={preset.movieTitle}>
                    <button
                      type="button"
                      onClick={() => handlePreset(preset)}
                      className="shrink-0 cursor-pointer text-[#C4C4C8] underline-offset-4 transition-colors hover:text-[#EAB54A] hover:underline"
                    >
                      {preset.movieTitle}
                    </button>
                    {idx < EXAMPLE_REVIEWS.length - 1 && (
                      <span aria-hidden="true" className="text-white/20">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </form>

          {/* Right Side: Editorial Verdict */}
          <div className="border-t border-white/10 py-10 lg:col-span-5 lg:border-t-0 lg:pl-16 xl:pl-20">
            <ResultPanel
              movieTitle={movieTitle}
              reviewText={reviewText}
              result={result}
              loading={loading}
              savedToHistory={savedToHistory}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
