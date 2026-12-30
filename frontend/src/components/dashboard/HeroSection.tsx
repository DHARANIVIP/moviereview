"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-[var(--cm-border)] bg-[#151719] text-[#F5F3EE]">
      {/* Background cinematic photograph */}
      <div className="absolute inset-0">
        <img
          src="/images/hero-cinema.jpg"
          alt="Moody art-house cinema auditorium illuminated by a warm amber film projector beam"
          className="h-full w-full object-cover object-center opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#151719]/96 via-[#151719]/78 to-[#151719]/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#151719]/88 via-transparent to-[#151719]/40"
        />
        <div aria-hidden="true" className="cinema-grain absolute inset-0" />
      </div>

      {/* Subtle architectural frame lines */}
      <div className="relative mx-auto flex min-h-[460px] max-w-[1380px] flex-col justify-between px-4 py-10 sm:min-h-[520px] sm:px-6 sm:py-14 lg:px-10">
        {/* Top masthead bar */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F5F3EE]/15 pb-4 text-[11px] uppercase tracking-[0.2em] text-[#F5F3EE]/70"
        >
          <span className="flex items-center gap-2.5">
            <span className="h-[1px] w-6 bg-[#EAB54A]" />
            <span>Issue 01 · Cinema Sentiment Desk</span>
          </span>
          <span className="tabular-nums text-[#EAB54A]">
            Demonstration Archive · Local Mode
          </span>
        </motion.div>

        {/* Asymmetrical editorial headline block */}
        <div className="my-auto grid grid-cols-1 items-end gap-10 py-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: "easeOut" }}
            className="lg:col-span-8"
          >
            <h1 className="font-editorial text-[42px] font-medium leading-[1.03] tracking-[-0.025em] text-[#F5F3EE] sm:text-[58px] lg:text-[72px]">
              Every Review
              <br />
              <span className="italic text-[#EAB54A]">Tells</span> a Story.
            </h1>

            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[#F5F3EE]/78 sm:text-base">
              Decode the critical pulse of contemporary cinema. Read polarity
              shifts, trace recurring vocabulary, and audit film reception with
              the calm precision of a print editorial desk.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/analyzer"
                className="inline-flex items-center gap-2.5 rounded-[2px] border border-[#EAB54A] bg-[#EAB54A] px-5 py-3 text-[13px] font-medium tracking-[0.02em] text-[#151719] transition-colors hover:bg-[#f0c05f]"
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>Analyze a Review</span>
              </Link>
              <Link
                href="/model-insights"
                className="inline-flex items-center gap-2 rounded-[2px] border border-[#F5F3EE]/35 px-5 py-3 text-[13px] font-normal tracking-[0.02em] text-[#F5F3EE] transition-colors hover:border-[#F5F3EE] hover:bg-[#F5F3EE]/8"
              >
                <span>Model Research Report</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Link>
            </div>
          </motion.div>

          {/* Subtle right editorial caption */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="hidden border-l border-[#F5F3EE]/20 pl-5 text-xs leading-relaxed text-[#F5F3EE]/65 lg:col-span-4 lg:block"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#EAB54A]">
              Curatorial Note
            </p>
            <p className="mt-2">
              Currently displaying curated demonstration reviews stored in your
              browser. Connect a TF-IDF + Logistic Regression API to stream live
              predictions directly into this desk.
            </p>
          </motion.div>
        </div>

        {/* Bottom archival strip rule */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F5F3EE]/15 pt-3.5 text-[10px] uppercase tracking-[0.22em] text-[#F5F3EE]/50">
          <span>35mm Analytical Edition · Polarity &amp; Lexical Attribution</span>
          <span className="tabular-nums">2.39:1 · Scope</span>
        </div>
      </div>
    </section>
  );
}
