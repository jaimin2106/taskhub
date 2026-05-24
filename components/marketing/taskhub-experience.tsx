"use client";

import Link from "next/link";
import type { FormEvent, ReactNode } from "react";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  LoaderCircle,
  Sparkles,
  Star,
  Wand2,
  Workflow,
  Zap,
  ShieldCheck,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/* ─── TYPES ─────────────────────────────────────────────────── */

type AccentColor = "violet" | "cyan";

/* ─── DATA ───────────────────────────────────────────────────── */

const NAV = [
  { label: "Features", href: "#features" },
  { label: "Workflow", href: "#workflow" },
  { label: "Pricing", href: "#pricing" },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Product Photography",
    copy: "Preserve exact product identity while generating scene variations — surfaces, lighting, and styling.",
    accent: "violet" as AccentColor,
  },
  {
    icon: Workflow,
    title: "Task Workflow",
    copy: "Assign, track, and move every generation through structured approval without losing context.",
    accent: "cyan" as AccentColor,
  },
  {
    icon: Wand2,
    title: "AI Studio",
    copy: "Cinematic workspace — prompts, generation queues, and gallery review in one focused interface.",
    accent: "violet" as AccentColor,
  },
  {
    icon: Zap,
    title: "Real-Time Queue",
    copy: "See live generation states: queued, processing, completed, or failed — always in sync.",
    accent: "cyan" as AccentColor,
  },
  {
    icon: ShieldCheck,
    title: "Approval System",
    copy: "Review and approve outputs or request revisions with clear feedback loops.",
    accent: "violet" as AccentColor,
  },
  {
    icon: BarChart3,
    title: "Analytics",
    copy: "Track throughput, review cycles, and team productivity from one clean dashboard.",
    accent: "cyan" as AccentColor,
  },
];

const STEPS = [
  { n: "01", title: "Upload product", desc: "Admin uploads the source image and sets requirements." },
  { n: "02", title: "Assign task", desc: "Task is routed to the right creator with a deadline." },
  { n: "03", title: "Generate in AI Studio", desc: "User generates 8 product photography variations." },
  { n: "04", title: "Review & approve", desc: "Admin reviews outputs and approves or requests revisions." },
];

const TESTIMONIALS = [
  {
    quote: "TaskHub turned a scattered image-generation process into a system our team actually trusts.",
    author: "Maya Chen",
    role: "Creative Ops Lead, Aether Commerce",
    initials: "MC",
  },
  {
    quote: "The AI Studio feels like premium software, not a wrapper around prompts.",
    author: "Daniel Ross",
    role: "VP Design, MotionLab",
    initials: "DR",
  },
  {
    quote: "We went from fragmented approvals to a controlled, photoreal pipeline without losing speed.",
    author: "Rina Patel",
    role: "Head of Brand Imaging, Nova Retail",
    initials: "RP",
  },
];

const PLANS = [
  {
    name: "Starter",
    price: "$49",
    note: "For lean creative teams.",
    cta: "Get started",
    featured: false,
    points: ["2 seats", "Workflow board", "AI Studio basics", "Standard review"],
  },
  {
    name: "Pro",
    price: "$149",
    note: "For growth teams.",
    cta: "Start Pro",
    featured: true,
    points: ["10 seats", "Advanced AI Studio", "Approval system", "Analytics"],
  },
  {
    name: "Enterprise",
    price: "Custom",
    note: "For scaling operations.",
    cta: "Talk to sales",
    featured: false,
    points: ["Unlimited seats", "Custom workflows", "SSO & controls", "Priority support"],
  },
];

const TRUSTED = ["MOTIONLAB", "AETHER", "NOVA RETAIL", "LUXE GRID", "KINETIC"];

/* ─── PRIMITIVES ─────────────────────────────────────────────── */

/** Lightweight scroll-reveal — single wrapper, no nested divs */
function Fade({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-400">
      {children}
    </p>
  );
}

function PrimaryCTA({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-500",
        className
      )}
    >
      {children}
    </Link>
  );
}

function Secondary({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/[0.07] hover:text-white",
        className
      )}
    >
      {children}
    </Link>
  );
}

/* ─── NAVBAR ─────────────────────────────────────────────────── */

function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-semibold text-zinc-100">TaskHub</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-sm text-zinc-500 transition-colors hover:text-zinc-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            className="text-sm text-zinc-500 transition-colors hover:text-zinc-100"
          >
            Sign in
          </Link>
          <PrimaryCTA href="/login" className="h-9 px-4 text-xs">
            Get started
          </PrimaryCTA>
        </div>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-400 transition-colors hover:text-zinc-100 md:hidden"
          aria-label="Toggle menu"
        >
          <span className="flex flex-col gap-1.5">
            <span className={cn("block h-px w-4 bg-current transition-transform", open && "translate-y-2 rotate-45")} />
            <span className={cn("block h-px w-4 bg-current transition-opacity", open && "opacity-0")} />
            <span className={cn("block h-px w-4 bg-current transition-transform", open && "-translate-y-2 -rotate-45")} />
          </span>
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="border-t border-white/[0.06] bg-zinc-950 px-4 pb-5 pt-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-100"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-100"
            >
              Sign in
            </Link>
          </nav>
          <PrimaryCTA href="/login" className="mt-4 w-full justify-center">
            Get started free
          </PrimaryCTA>
        </div>
      )}
    </header>
  );
}

/* ─── HERO VISUAL ────────────────────────────────────────────── */

/** Lightweight CSS-only product mockup — no nested glow layers */
function StudioCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900">
      {/* Window bar */}
      <div className="flex items-center justify-between border-b border-white/[0.06] bg-zinc-900/80 px-4 py-3">
        <div className="flex gap-1.5">
          <div className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
          <div className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
          <div className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
        </div>
        <span className="text-[10px] font-medium uppercase tracking-widest text-zinc-600">
          AI Studio
        </span>
        <div className="flex items-center gap-1.5 rounded-full border border-cyan-500/20 bg-cyan-500/[0.08] px-2.5 py-1 text-[10px] text-cyan-400">
          <LoaderCircle className="h-2.5 w-2.5 animate-spin" />
          Live
        </div>
      </div>

      {/* 3-col layout */}
      <div className="grid grid-cols-3 divide-x divide-white/[0.05] p-0">
        {/* Reference */}
        <div className="p-3">
          <p className="mb-2 text-[9px] uppercase tracking-widest text-zinc-700">Reference</p>
          <div className="aspect-[3/4] rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-900" />
          <div className="mt-2 space-y-1">
            {["Texture lock", "Reflection", "Safe"].map((t) => (
              <div key={t} className="flex items-center gap-1 text-[9px] text-zinc-600">
                <Check className="h-2 w-2 text-cyan-500" />
                {t}
              </div>
            ))}
          </div>
        </div>

        {/* Gallery */}
        <div className="p-3">
          <p className="mb-2 text-[9px] uppercase tracking-widest text-zinc-700">Gallery</p>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { label: "White BG", active: false },
              { label: "Velvet", active: true },
              { label: "Marble", active: false },
              { label: "Model", active: false },
            ].map((item) => (
              <div
                key={item.label}
                className={cn(
                  "aspect-square rounded-lg border bg-gradient-to-br from-zinc-800 to-zinc-900",
                  item.active ? "border-cyan-500/40" : "border-white/[0.06]"
                )}
              />
            ))}
          </div>
        </div>

        {/* Queue */}
        <div className="p-3">
          <p className="mb-2 text-[9px] uppercase tracking-widest text-zinc-700">Queue</p>
          <div className="space-y-1.5">
            {[
              { label: "White BG", state: "Done", c: "text-green-400" },
              { label: "Velvet", state: "Processing", c: "text-cyan-400" },
              { label: "Marble", state: "Queued", c: "text-zinc-600" },
              { label: "Model", state: "Queued", c: "text-zinc-600" },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-white/[0.05] bg-zinc-950/40 px-2 py-1.5">
                <p className="text-[9px] font-medium text-zinc-400">{item.label}</p>
                <p className={cn("text-[8px] uppercase tracking-wide", item.c)}>{item.state}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── HERO ───────────────────────────────────────────────────── */

function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Left */}
        <Fade>
          <div className="space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/[0.08] px-3.5 py-1.5 text-xs font-medium text-violet-300">
              <Sparkles className="h-3 w-3" />
              AI-powered product photography
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-zinc-50 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
              Product photography workflows with{" "}
              <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
                cinematic precision.
              </span>
            </h1>

            <p className="max-w-md text-base leading-7 text-zinc-400">
              TaskHub unifies AI image generation, creative review, and approvals
              into one control layer for modern product teams.
            </p>

            <div className="flex flex-wrap gap-3">
              <PrimaryCTA href="/login">
                Start free
                <ArrowRight className="h-4 w-4" />
              </PrimaryCTA>
              <Secondary href="#features">See features</Secondary>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-6">
              {[
                ["8", "AI outputs per task"],
                ["92%", "Faster reviews"],
                ["1", "Source of truth"],
              ].map(([val, desc]) => (
                <div key={val}>
                  <p className="text-xl font-bold text-zinc-50">{val}</p>
                  <p className="mt-0.5 text-xs leading-5 text-zinc-600">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </Fade>

        {/* Right — Studio card */}
        <Fade delay={0.1} className="w-full">
          <StudioCard />
        </Fade>
      </div>

      {/* Trusted by */}
      <Fade delay={0.15} className="mt-14 border-t border-white/[0.05] pt-10">
        <p className="mb-5 text-[10px] uppercase tracking-widest text-zinc-700">
          Trusted by
        </p>
        <div className="flex flex-wrap gap-5">
          {TRUSTED.map((b) => (
            <span key={b} className="text-[11px] font-semibold uppercase tracking-widest text-zinc-700">
              {b}
            </span>
          ))}
        </div>
      </Fade>
    </section>
  );
}

/* ─── FEATURES ───────────────────────────────────────────────── */

function Features() {
  return (
    <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <Fade className="mb-12">
        <Label>Platform</Label>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
          Everything your team needs.
        </h2>
        <p className="mt-3 max-w-xl text-base text-zinc-400">
          Workflow management, AI generation, and approval systems — in one
          premium workspace.
        </p>
      </Fade>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => {
          const Icon = f.icon;
          return (
            <Fade key={f.title} delay={i * 0.04}>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                className="group flex flex-col rounded-2xl border border-white/[0.07] bg-zinc-900/40 p-5 transition-colors hover:border-white/[0.12] hover:bg-zinc-900/60"
              >
                <div
                  className={cn(
                    "mb-5 inline-flex h-9 w-9 items-center justify-center rounded-xl border",
                    f.accent === "violet"
                      ? "border-violet-500/20 bg-violet-500/[0.08] text-violet-400"
                      : "border-cyan-500/20 bg-cyan-500/[0.08] text-cyan-400"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-sm font-semibold text-zinc-100">{f.title}</p>
                <p className="mt-2 flex-1 text-sm leading-6 text-zinc-500">{f.copy}</p>
                <div className="mt-5 flex items-center gap-1 text-xs text-zinc-700 transition-colors group-hover:text-zinc-400">
                  Learn more <ChevronRight className="h-3.5 w-3.5" />
                </div>
              </motion.div>
            </Fade>
          );
        })}
      </div>
    </section>
  );
}

/* ─── WORKFLOW ────────────────────────────────────────────────── */

function WorkflowSection() {
  return (
    <section id="workflow" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <Fade className="mb-12">
        <Label>Workflow</Label>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
          From upload to approved in hours.
        </h2>
        <p className="mt-3 max-w-xl text-base text-zinc-400">
          A structured pipeline that keeps every creative handoff intentional.
        </p>
      </Fade>

      <div className="space-y-0">
        {STEPS.map((s, i) => (
          <Fade key={s.n} delay={i * 0.06}>
            <motion.div
              whileHover={{ x: 4 }}
              transition={{ duration: 0.2 }}
              className="group grid cursor-default grid-cols-[3rem_1fr] gap-5 border-b border-white/[0.06] py-6 sm:grid-cols-[4rem_1fr]"
            >
              <span className="font-mono text-sm font-semibold text-zinc-700 transition-colors group-hover:text-violet-400">
                {s.n}
              </span>
              <div>
                <p className="text-sm font-semibold text-zinc-200 transition-colors group-hover:text-white">
                  {s.title}
                </p>
                <p className="mt-1 text-sm text-zinc-600">{s.desc}</p>
              </div>
            </motion.div>
          </Fade>
        ))}
      </div>
    </section>
  );
}

/* ─── SOCIAL PROOF ────────────────────────────────────────────── */

function SocialProof() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <Fade className="mb-12">
        <Label>Testimonials</Label>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
          Teams that care about quality.
        </h2>
      </Fade>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TESTIMONIALS.map((t, i) => (
          <Fade key={t.author} delay={i * 0.06}>
            <div className="flex h-full flex-col rounded-2xl border border-white/[0.07] bg-zinc-900/40 p-5">
              <div className="flex gap-0.5 text-violet-400">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star key={j} className="h-3 w-3 fill-current" />
                ))}
              </div>
              <p className="mt-4 flex-1 text-sm leading-7 text-zinc-300">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="mt-5 flex items-center gap-3">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 text-[10px] font-bold text-white">
                  {t.initials}
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-200">{t.author}</p>
                  <p className="text-[11px] text-zinc-600">{t.role}</p>
                </div>
              </div>
            </div>
          </Fade>
        ))}
      </div>
    </section>
  );
}

/* ─── PRICING ────────────────────────────────────────────────── */

function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <Fade className="mb-12">
        <Label>Pricing</Label>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
          Simple, transparent pricing.
        </h2>
        <p className="mt-3 max-w-xl text-base text-zinc-400">
          Start free, scale when ready.
        </p>
      </Fade>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLANS.map((plan, i) => (
          <Fade key={plan.name} delay={i * 0.06}>
            <div
              className={cn(
                "relative flex h-full flex-col rounded-2xl border p-6",
                plan.featured
                  ? "border-violet-500/30 bg-gradient-to-b from-violet-500/[0.08] to-transparent shadow-[0_0_60px_rgba(124,58,237,0.12)]"
                  : "border-white/[0.07] bg-zinc-900/40"
              )}
            >
              {plan.featured && (
                <span className="absolute -top-3 left-5 rounded-full bg-violet-600 px-3.5 py-1 text-[11px] font-semibold text-white">
                  Most popular
                </span>
              )}

              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                {plan.name}
              </p>
              <div className="mt-3 flex items-end gap-1">
                <span className="text-4xl font-bold tracking-tight text-zinc-50">
                  {plan.price}
                </span>
                {plan.price !== "Custom" && (
                  <span className="mb-1 text-sm text-zinc-600">/mo</span>
                )}
              </div>
              <p className="mt-1.5 text-sm text-zinc-500">{plan.note}</p>

              <ul className="my-6 flex-1 space-y-2.5">
                {plan.points.map((pt) => (
                  <li key={pt} className="flex items-center gap-2.5 text-sm text-zinc-400">
                    <div className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-white/[0.05]">
                      <Check className="h-2.5 w-2.5 text-zinc-500" />
                    </div>
                    {pt}
                  </li>
                ))}
              </ul>

              {plan.featured ? (
                <PrimaryCTA href="/login" className="w-full justify-center">
                  {plan.cta}
                </PrimaryCTA>
              ) : (
                <Secondary href="/login" className="w-full justify-center">
                  {plan.cta}
                </Secondary>
              )}
            </div>
          </Fade>
        ))}
      </div>
    </section>
  );
}

/* ─── CTA BANNER ─────────────────────────────────────────────── */

function CTABanner() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <Fade>
        <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-600/[0.12] to-zinc-900/80 px-6 py-14 text-center sm:px-12">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-400">
            Ready to start
          </p>
          <h2 className="mx-auto mt-3 max-w-xl text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
            Give your team an AI platform as advanced as the work it creates.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-zinc-400">
            Cinematic, controllable, and built for scale.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <PrimaryCTA href="/login">
              Start free
              <ArrowRight className="h-4 w-4" />
            </PrimaryCTA>
            <Secondary href="#features">Explore features</Secondary>
          </div>
        </div>
      </Fade>
    </section>
  );
}

/* ─── FOOTER ─────────────────────────────────────────────────── */

function Footer() {
  return (
    <footer className="border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold text-zinc-300">TaskHub</span>
        </div>
        <div className="flex flex-wrap gap-5 text-xs text-zinc-600">
          {[...NAV, { label: "Login", href: "/login" }].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="transition-colors hover:text-zinc-300"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}

/* ─── LANDING PAGE ───────────────────────────────────────────── */

function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      {/* Single subtle background gradient — no layers */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 70% 40% at 50% -10%, rgba(124,58,237,0.12), transparent)",
        }}
      />
      <Navbar />
      <main>
        <Hero />
        <Features />
        <WorkflowSection />
        <SocialProof />
        <Pricing />
        <CTABanner />
      </main>
      <Footer />
    </div>
  );
}

/* ─── LOGIN PAGE ─────────────────────────────────────────────── */

function OAuthBtn({
  icon,
  label,
  onClick,
  loading,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  loading: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.09] bg-white/[0.04] text-sm font-medium text-zinc-200 transition-colors hover:border-white/[0.14] hover:bg-white/[0.07] disabled:opacity-50"
    >
      {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : icon}
      {loading ? "Connecting…" : label}
    </button>
  );
}

function LoginPage() {
  const [loading, setLoading] = useState<"google" | "github" | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const startOAuth = (p: "google" | "github") => {
    setError("");
    setLoading(p);
    setTimeout(() => {
      setLoading(null);
      setError(`${p === "google" ? "Google" : "GitHub"} OAuth is not configured yet.`);
    }, 1200);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setError("Authentication backend is not connected in this preview.");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12 sm:px-6">
      {/* Subtle top glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 60% 35% at 50% -5%, rgba(124,58,237,0.1), transparent)",
        }}
      />

      <div className="w-full max-w-4xl">
        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900 shadow-[0_20px_80px_rgba(0,0,0,0.5)] lg:grid lg:grid-cols-[1.1fr_0.9fr]">

          {/* ── Left: context panel ── */}
          <div className="border-b border-white/[0.06] p-8 lg:border-b-0 lg:border-r lg:p-10">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-semibold text-zinc-100">TaskHub</span>
            </Link>

            <div className="mt-10 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-400">
                AI Studio
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Where premium product imagery becomes a system.
              </h1>
              <p className="text-sm leading-7 text-zinc-400">
                Generate, review, and approve campaign-ready product photography
                with a workflow built for creative ops teams.
              </p>
            </div>

            {/* Mini feature list */}
            <ul className="mt-8 space-y-3">
              {[
                "8 AI-generated outputs per task",
                "Exact product identity preserved",
                "Role-based access for admins & creators",
                "Approval workflow with revision tracking",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-400">
                  <div className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-violet-500/15">
                    <Check className="h-2.5 w-2.5 text-violet-400" />
                  </div>
                  {item}
                </li>
              ))}
            </ul>

            {/* Queue preview */}
            <div className="mt-8 overflow-hidden rounded-xl border border-white/[0.06] bg-zinc-950/50">
              <div className="border-b border-white/[0.05] px-4 py-2.5">
                <p className="text-[10px] uppercase tracking-widest text-zinc-700">
                  Live generation queue
                </p>
              </div>
              {[
                { label: "White background", state: "Completed", c: "text-green-400" },
                { label: "Velvet podium", state: "Processing", c: "text-cyan-400" },
                { label: "Model close-up", state: "Queued", c: "text-zinc-600" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between border-b border-white/[0.04] px-4 py-2.5 last:border-0"
                >
                  <p className="text-xs text-zinc-400">{item.label}</p>
                  <p className={cn("text-[10px] font-medium uppercase tracking-wide", item.c)}>
                    {item.state}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Right: auth form ── */}
          <div className="flex items-center justify-center p-8 lg:p-10">
            <div className="w-full max-w-sm">
              <div className="mb-7">
                <h2 className="text-xl font-bold tracking-tight text-zinc-50">
                  Sign in to TaskHub
                </h2>
                <p className="mt-1.5 text-sm text-zinc-500">
                  Access AI Studio, review queues, and workflows.
                </p>
              </div>

              {/* OAuth */}
              <div className="space-y-2.5">
                <OAuthBtn
                  icon={
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                      <path d="M21.8 12.2c0-.7-.1-1.5-.2-2.2H12v4.2h5.5c-.2 1.4-1 2.5-2.1 3.3v2.7h3.4c2-1.8 3-4.5 3-8z" />
                      <path d="M12 22c2.7 0 4.9-.9 6.5-2.4l-3.4-2.7c-.9.6-2 .9-3.1.9-2.4 0-4.5-1.6-5.2-3.8H3.2v2.8C4.8 19.9 8.1 22 12 22z" />
                      <path d="M6.8 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.2H3.2A10 10 0 0 0 2 12c0 1.7.4 3.3 1.2 4.8L6.8 14z" />
                      <path d="M12 6.2c1.5 0 2.8.5 3.8 1.5l2.8-2.8C16.9 3.3 14.7 2.4 12 2.4c-3.9 0-7.2 2.1-8.8 5.2l3.6 2.8c.7-2.2 2.8-4.2 5.2-4.2z" />
                    </svg>
                  }
                  label="Continue with Google"
                  loading={loading === "google"}
                  onClick={() => startOAuth("google")}
                />
                <OAuthBtn
                  icon={
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                      <path d="M9 18c-4.51 2-5-2-7-2" />
                    </svg>
                  }
                  label="Continue with GitHub"
                  loading={loading === "github"}
                  onClick={() => startOAuth("github")}
                />
              </div>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/[0.06]" />
                <span className="text-[11px] uppercase tracking-widest text-zinc-700">or</span>
                <div className="h-px flex-1 bg-white/[0.06]" />
              </div>

              {/* Email form */}
              <form onSubmit={submit} className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400" htmlFor="email">
                    Email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/60 px-4 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-violet-500/25"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400" htmlFor="password">
                    Password
                  </label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 rounded-xl border-white/[0.08] bg-zinc-950/60 px-4 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-violet-500/25"
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/[0.08] px-3.5 py-2.5 text-sm text-red-300">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="h-11 w-full rounded-xl bg-violet-600 text-sm font-semibold text-white hover:bg-violet-500"
                >
                  Sign in
                </Button>
              </form>

              <p className="mt-5 text-center text-xs text-zinc-700">
                Auth backend connects via Supabase in production.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export { LandingPage, LoginPage };
