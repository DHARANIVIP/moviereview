"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-[var(--cm-border)] bg-[#151719] text-[#F5F5F5]">
      <div className="absolute inset-0">
        <img
          src="/images/hero-cinema.jpg"
          alt="Cinema auditorium illuminated by a warm amber projector beam"
          className="h-full w-full object-cover object-center opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0e1012]/97 via-[#151719]/82 to-[#151719]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#121315]/92 via-transparent to-[#121315]/50"
        />
      </div>

      <div className="cm-container relative flex min-h-[420px] flex-col justify-center py-16 sm:min-h-[480px] sm:py-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="max-w-3xl"
        >
          <h1 className="font-editorial text-[42px] font-medium leading-[1.06] tracking-[-0.02em] text-[#F5F5F5] sm:text-[58px] lg:text-[66px]">
            Every Review Tells a Story.
          </h1>

          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[#E4E4E7] sm:text-[19px]">
            Discover audience sentiment through movie reviews.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/analyzer"
              className="inline-flex items-center gap-2 rounded-[3px] border border-[#EAB54A] bg-[#EAB54A] px-6 py-3 text-[15px] font-medium text-[#151719] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#f5c518] hover:shadow-[0_0_24px_rgba(245,197,24,0.35)] sm:text-[16px]"
            >
              <span>Analyze Review</span>
            </Link>
            <Link
              href="/model-insights"
              className="inline-flex items-center gap-2 rounded-[3px] border border-[#F5F5F5]/40 bg-[#151719]/40 px-6 py-3 text-[15px] font-medium text-[#F5F5F5] backdrop-blur-[2px] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#EAB54A]/80 hover:bg-[#F5F5F5]/10 sm:text-[16px]"
            >
              <span>Model Insights</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
