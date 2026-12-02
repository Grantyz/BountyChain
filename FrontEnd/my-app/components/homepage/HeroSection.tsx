'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Coins, Sparkles } from 'lucide-react';
import CTAButtons from './CTAButtons';
import StatsCounter from './StatsCounter';
import TrustIndicators from './TrustIndicators';

const ROTATING_WORDS = ['Achievements', 'Rewards', 'Reputation', 'Income'];

/** Cards floating over the hero photo: verify → pay → reputation. */
const FLOATING_CARDS = [
  {
    icon: CheckCircle2,
    iconClass: 'text-emerald-400 bg-emerald-400/10',
    title: 'PR #128 merged',
    detail: 'Verified via GitHub',
    position: 'left-0 top-8 sm:-left-6',
    delay: 0.5,
  },
  {
    icon: Coins,
    iconClass: 'text-cyan-300 bg-cyan-400/10',
    title: '+50 USDC released',
    detail: 'Paid from escrow in 5s',
    position: 'right-0 top-1/2 sm:-right-6',
    delay: 0.7,
  },
  {
    icon: Sparkles,
    iconClass: 'text-amber-300 bg-amber-300/10',
    title: '+120 XP · Level 7',
    detail: 'Added to your passport',
    position: 'bottom-6 left-4 sm:left-8',
    delay: 0.9,
  },
];

export default function HeroSection() {
  const [wordIndex, setWordIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setWordIndex((i) => (i + 1) % ROTATING_WORDS.length);
        setVisible(true);
      }, 350);
    }, 2600);
    return () => clearInterval(interval);
  }, []);

  return (
    <section
      className="relative flex min-h-[90vh] items-center overflow-hidden bg-dark-surface-hero px-4 pb-16 pt-24 sm:pt-32"
      aria-label="Hero"
    >
      {/* Background grid */}
      <div
        className="pointer-events-none absolute inset-0 hero-background-grid"
        aria-hidden="true"
      />

      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[600px] -translate-x-1/2 opacity-20 hero-ambient-glow"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-2 lg:gap-12">
        {/* Left: text */}
        <div className="flex flex-col items-center gap-6 text-center lg:items-start lg:text-left">
          {/* "Built on Stellar & Soroban" badge */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/60 px-4 py-1.5"
          >
            <span aria-hidden="true">⭐</span>
            <span className="text-xs font-semibold text-slate-300">
              Built on Stellar &amp; Soroban
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Turn Work Into <br className="hidden sm:block" />
            <span
              className="inline-block bg-gradient-to-r from-cyan-400 to-cyan-300 bg-clip-text text-transparent transition-all duration-300"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateY(0)' : 'translateY(-8px)',
              }}
              aria-live="polite"
            >
              On-Chain {ROTATING_WORDS[wordIndex]}
            </span>
          </motion.h1>

          {/* Subtext */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="max-w-xl text-base leading-relaxed text-slate-400"
          >
            Complete quests, earn rewards, and build your reputation on the
            Stellar blockchain. Fast settlements, low fees, global reach.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22 }}
            className="w-full"
          >
            <CTAButtons />
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="w-full border-t border-slate-800 pt-8"
          >
            <StatsCounter />
          </motion.div>

          {/* Trust indicator pills */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.38 }}
            className="w-full"
          >
            <TrustIndicators />
          </motion.div>
        </div>

        {/* Right: hero photo with floating reward cards */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative mx-auto w-full max-w-lg"
        >
          {/* Cyan glow behind the photo */}
          <div
            className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-cyan-500/30 via-sky-500/10 to-violet-500/30 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-cyan-950/50">
            <Image
              src="/images/hero-contributors.jpg"
              alt="Two developers reviewing code together on a laptop"
              width={1200}
              height={800}
              priority
              sizes="(min-width: 1024px) 512px, 100vw"
              className="aspect-[4/5] h-auto w-full object-cover object-[85%_center] sm:aspect-[5/4] lg:aspect-square"
            />
            {/* Blend the photo into the dark theme */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-cyan-500/10"
              aria-hidden="true"
            />
          </div>

          {FLOATING_CARDS.map((card) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 12 }}
              animate={
                reduceMotion
                  ? { opacity: 1, y: 0 }
                  : { opacity: 1, y: [0, -6, 0] }
              }
              transition={
                reduceMotion
                  ? { duration: 0.4, delay: card.delay }
                  : {
                      opacity: { duration: 0.4, delay: card.delay },
                      y: {
                        duration: 4,
                        delay: card.delay,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      },
                    }
              }
              className={`absolute ${card.position} flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 shadow-xl backdrop-blur-md`}
              aria-hidden="true"
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconClass}`}
              >
                <card.icon className="h-5 w-5" />
              </span>
              <span className="text-left">
                <span className="block text-sm font-semibold text-white">
                  {card.title}
                </span>
                <span className="block text-xs text-slate-400">
                  {card.detail}
                </span>
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
