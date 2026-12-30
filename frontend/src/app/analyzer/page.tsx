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
  maxAlternatives: number;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onnomatch: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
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

  // Voice input (Web Speech API)
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldListenRef = useRef<boolean>(false);
  const baseTextRef = useRef<string>("");
  const finalTranscriptRef = useRef<string>("");
  const stallTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearStallTimer = useCallback(() => {
    if (stallTimerRef.current) {
      clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      clearStallTimer();
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore cleanup errors
      }
      recognitionRef.current = null;
    };
  }, [clearStallTimer]);

  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    clearStallTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, [clearStallTimer]);

  const toggleVoiceInput = () => {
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

    setVoiceMessage(null);
    if (error) setError(null);

    baseTextRef.current = reviewText.trimEnd();
    finalTranscriptRef.current = "";
    shouldListenRef.current = true;

    try {
      const recognition = new Ctor();
      // continuous=false flushes each spoken phrase immediately; onend auto-restarts while listening
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceMessage("Listening — speak now…");
      };

      recognition.onaudiostart = () => {
        setVoiceMessage("Microphone active — speak your review…");
      };

      recognition.onspeechstart = () => {
        setVoiceMessage("Speech detected — transcribing…");
        clearStallTimer();
        stallTimerRef.current = setTimeout(() => {
          setVoiceMessage(
            "Speech detected, but Google Speech servers are not responding on this network. Tip: click inside the box and press Win + H to use Windows Voice Typing."
          );
        }, 6000);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        clearStallTimer();
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = (event.results[i][0]?.transcript ?? "").trim();
          if (!piece) continue;
          if (event.results[i].isFinal) {
            finalTranscriptRef.current = finalTranscriptRef.current
              ? `${finalTranscriptRef.current} ${piece}`
              : piece;
          } else {
            interim = interim ? `${interim} ${piece}` : piece;
          }
        }

        const combined = [
          baseTextRef.current,
          finalTranscriptRef.current,
          interim,
        ]
          .filter(Boolean)
          .join(" ")
          .slice(0, MAX_CHARS);

        setReviewText(combined);
        setVoiceMessage("Listening — transcribing live…");
      };

      recognition.onnomatch = () => {
        clearStallTimer();
        setVoiceMessage("Could not recognize speech. Try speaking more clearly.");
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        clearStallTimer();
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          shouldListenRef.current = false;
          setVoiceMessage("Microphone permission was denied in browser settings.");
        } else if (event.error === "audio-capture") {
          shouldListenRef.current = false;
          setVoiceMessage("No working microphone detected on this device.");
        } else if (event.error === "network") {
          shouldListenRef.current = false;
          setVoiceMessage(
            "Google Speech server unreachable on this network. Tip: click the text box and press Win + H for Windows Voice Typing."
          );
        } else if (event.error === "no-speech") {
          setVoiceMessage("Listening — speak closer to your mic…");
        } else if (event.error !== "aborted") {
          shouldListenRef.current = false;
          setVoiceMessage(`Voice input stopped (${event.error}).`);
        }
        if (!shouldListenRef.current) {
          setIsListening(false);
        }
      };

      recognition.onend = () => {
        clearStallTimer();
        if (shouldListenRef.current) {
          baseTextRef.current = [baseTextRef.current, finalTranscriptRef.current]
            .filter(Boolean)
            .join(" ");
          finalTranscriptRef.current = "";
          try {
            recognition.start();
            return;
          } catch {
            // Fall through to stopped state if restart fails
          }
        }
        shouldListenRef.current = false;
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      shouldListenRef.current = false;
      setIsListening(false);
      setVoiceMessage("Unable to start voice recognition.");
    }
  };

  const wordCount = useMemo(() => {
    const trimmed = reviewText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [reviewText]);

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

  return (
    <div className="min-h-[calc(100vh-75px)] w-full bg-[var(--cm-surface)] text-[var(--cm-ink)]">
      <div className="cm-container flex min-h-[calc(100vh-75px)] flex-col py-10 sm:py-12">
        {/* Editorial page header */}
        <header className="border-b border-[var(--cm-border)] pb-6">
          <h1 className="font-editorial text-[36px] font-medium leading-tight tracking-[-0.02em] text-[var(--cm-ink)] sm:text-[42px]">
            Review Analyzer
          </h1>
          <p className="mt-1.5 text-[15px] text-[var(--cm-ink-secondary)]">
            Paste or dictate a movie review to inspect its critical sentiment and tone.
          </p>
        </header>

        {/* Open, unboxed 2-column split */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-12">
          {/* Left Side: Review Desk */}
          <form
            onSubmit={handleAnalyze}
            noValidate
            className="flex flex-col justify-between gap-8 py-8 lg:col-span-7 lg:border-r lg:border-[var(--cm-border)] lg:pr-14 xl:pr-16"
          >
            <div className="space-y-7">
              {/* Movie Name */}
              <div>
                <label
                  htmlFor="movie-title"
                  className="block text-[12px] font-medium uppercase tracking-[0.14em] text-[var(--cm-ink-secondary)]"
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
                  className="mt-2 w-full border-0 border-b border-[var(--cm-border)] bg-transparent px-0 py-2.5 font-editorial text-[24px] text-[var(--cm-ink)] placeholder:text-[var(--cm-ink-secondary)]/45 outline-none transition-colors focus:border-[var(--cm-ink)] focus:outline-none focus:ring-0 sm:text-[26px]"
                />
              </div>

              {/* Movie Review */}
              <div>
                <div className="mb-2.5 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="review-text"
                    className="block text-[12px] font-medium uppercase tracking-[0.14em] text-[var(--cm-ink-secondary)]"
                  >
                    Movie Review
                  </label>
                  <span className="tabular-nums text-[12px] text-[var(--cm-ink-secondary)]">
                    {wordCount} {wordCount === 1 ? "word" : "words"} ·{" "}
                    <span
                      className={cn(
                        reviewText.length > MAX_CHARS * 0.9 && "text-[var(--cm-negative)]"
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
                  placeholder="Write, paste, or use Voice Input for a film review…"
                  className="w-full resize-y rounded-[2px] border border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] p-4 text-[16px] leading-[1.7] text-[var(--cm-ink)] placeholder:text-[var(--cm-ink-secondary)]/50 outline-none transition-colors focus:border-[var(--cm-border-strong)] focus:outline-none focus:ring-0"
                />

                {voiceMessage && (
                  <p className="mt-2 text-[13px] text-[var(--cm-ink-secondary)]">
                    {voiceMessage}
                  </p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border-l-2 border-[var(--cm-negative)] pl-3.5 text-[14px] text-[var(--cm-negative)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div className="space-y-5">
              {/* Single-row action bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--cm-border)] pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] bg-[#EAB54A] px-5 py-2.5 text-[14px] font-medium text-[#151719] transition-colors duration-150 hover:bg-[#dfaa3e] disabled:cursor-not-allowed disabled:opacity-50"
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
                        ? "border-[var(--cm-negative)]/60 bg-[var(--cm-negative-tint)] text-[var(--cm-negative)]"
                        : "border-[var(--cm-border)] bg-[var(--cm-surface-elevated)] text-[var(--cm-ink)] hover:border-[var(--cm-border-strong)]"
                    )}
                  >
                    {isListening ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 animate-pulse rounded-full bg-[var(--cm-negative)]"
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
                    className="cursor-pointer px-2 text-[14px] text-[var(--cm-ink-secondary)] transition-colors hover:text-[var(--cm-ink)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Clear
                  </button>
                </div>

                <span className="text-[12px] text-[var(--cm-ink-secondary)]">
                  {preferences.autoSaveToHistory ? "Auto-save on" : "Auto-save off"}
                </span>
              </div>

              {/* Single-row inline samples */}
              <div className="flex items-center gap-x-2.5 overflow-x-auto text-[13px] whitespace-nowrap">
                <span className="shrink-0 text-[var(--cm-ink-secondary)]">Samples:</span>
                {EXAMPLE_REVIEWS.map((preset, idx) => (
                  <React.Fragment key={preset.movieTitle}>
                    <button
                      type="button"
                      onClick={() => handlePreset(preset)}
                      className="shrink-0 cursor-pointer text-[var(--cm-ink)] underline-offset-4 transition-colors hover:text-[var(--cm-amber-ink)] hover:underline"
                    >
                      {preset.movieTitle}
                    </button>
                    {idx < EXAMPLE_REVIEWS.length - 1 && (
                      <span aria-hidden="true" className="text-[var(--cm-border-strong)]">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </form>

          {/* Right Side: Editorial Verdict */}
          <aside className="flex flex-col py-8 lg:col-span-5 lg:pl-14 xl:pl-16">
            <ResultPanel
              movieTitle={movieTitle}
              reviewText={reviewText}
              result={result}
              loading={loading}
              savedToHistory={savedToHistory}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
