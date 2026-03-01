"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  FlaskConical,
  LibraryBig,
  Network,
  Orbit,
  PlayCircle,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Upload,
  Check,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignInButton, SignUpButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";

const headingFont = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
});

const bodyFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const navLinks = [
  { label: "Problem", href: "#problem" },
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#workflow" },
  { label: "Demo Papers", href: "#demo" },
];

const featureCards = [
  {
    icon: BrainCircuit,
    title: "Multi-Agent Research Chat",
    description:
      "Talk to specialized AI agents for summary, critique, fact-checking, and next-step suggestions.",
  },
  {
    icon: ShieldCheck,
    title: "Citation Validation",
    description:
      "Claims are grounded against source passages so every answer stays evidence-first.",
  },
  {
    icon: Network,
    title: "Reproducible DAG Flow",
    description:
      "Track extraction, indexing, querying, and reasoning in a visual workflow pipeline.",
  },
  {
    icon: SearchCheck,
    title: "Research Gap Finder",
    description:
      "Highlight unresolved questions and actionable opportunities from each uploaded paper.",
  },
  {
    icon: LibraryBig,
    title: "Cross-Paper Synthesis",
    description:
      "Compare multiple papers side-by-side to generate concise literature insights quickly.",
  },
  {
    icon: Orbit,
    title: "Living Research Workspace",
    description:
      "Turn static PDFs into interactive objects that support ongoing exploration and validation.",
  },
];

const demoPapers = [
  {
    title: "Attention Is All You Need",
    authors: "Vaswani et al. (2017)",
    tags: ["Transformer", "Self-Attention", "Seq2Seq"],
  },
  {
    title: "BERT: Pre-training of Deep Bidirectional Transformers",
    authors: "Devlin et al. (2018)",
    tags: ["Masked LM", "Fine-tuning", "NLU"],
  },
  {
    title: "Language Models are Few-Shot Learners",
    authors: "Brown et al. (2020)",
    tags: ["GPT-3", "In-Context", "Scaling"],
  },
  {
    title: "Training Language Models to Follow Instructions",
    authors: "Ouyang et al. (2022)",
    tags: ["RLHF", "Alignment", "InstructGPT"],
  },
];

const starPoints = Array.from({ length: 60 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  top: `${(i * 19) % 100}%`,
  delay: `${(i % 7) * 0.35}s`,
  duration: `${4 + (i % 5)}s`,
  size: i % 3 === 0 ? 3 : 2,
  opacity: 0.22 + ((i % 6) * 0.1),
}));

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  transition: { duration: 0.55, ease: "easeOut" as const },
  viewport: { once: true, margin: "-80px" },
};

export default function Home() {
  return (
    <div
      className={`relative min-h-screen overflow-x-hidden bg-[#040617] text-[#ebeeff] ${bodyFont.className}`}
    >
      <div className="pointer-events-none absolute inset-0 cosmic-bg" />
      <div className="pointer-events-none absolute inset-0 cosmic-grid opacity-35" />

      {starPoints.map((star, idx) => (
        <span
          key={idx}
          className="pointer-events-none absolute twinkle-star rounded-full bg-white"
          style={{
            left: star.left,
            top: star.top,
            width: `${star.size}px`,
            height: `${star.size}px`,
            opacity: star.opacity,
            animationDelay: star.delay,
            animationDuration: star.duration,
          }}
        />
      ))}

      <span className="meteor-line left-[8%] top-[22%]" />
      <span className="meteor-line left-[65%] top-[15%]" />
      <span className="meteor-line left-[42%] top-[72%]" />

      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#070a30]/82 backdrop-blur-xl">
        <div className="mx-auto flex h-[74px] w-full max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full border border-[#b4bcff33] bg-gradient-to-br from-[#513bff] to-[#a749ff] shadow-[0_0_30px_rgba(132,94,255,0.55)]">
              <FlaskConical className="size-[18px]" />
            </span>
            <span className={`text-lg font-semibold tracking-tight text-white ${headingFont.className}`}>
              ReSearch AI
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-[#c5c8ef] transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            
            <SignedOut>
              <SignInButton mode="modal">
                <button className="hidden text-sm text-[#c7caf2] hover:text-white sm:block cursor-pointer font-medium">
                  Sign in
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <Button className="glass-btn-primary h-11 rounded-full bg-gradient-to-r from-[#6d3dff]/85 to-[#9f47ff]/85 px-6 font-semibold text-white hover:from-[#7b53ff]/90 hover:to-[#ae61ff]/90 cursor-pointer">
                  Get Started
                </Button>
              </SignUpButton>
            </SignedOut>
            
            <SignedIn>
              <Link href="/dashboard" className="hidden text-sm font-medium text-[#c7caf2] hover:text-white sm:block">
                Dashboard
              </Link>
              <UserButton afterSignOutUrl="/" appearance={{ elements: { userButtonAvatarBox: "size-9" } }} />
            </SignedIn>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <section className="relative overflow-hidden pb-16 pt-12 sm:pt-16 md:pb-20">
          <div className="pointer-events-none absolute inset-0 hero-nebula" />
          <div className="pointer-events-none absolute inset-0 hero-grain opacity-60" />
          <div className="pointer-events-none absolute inset-0 hero-vignette" />

          <div className="pointer-events-none absolute inset-0 hidden md:block">
            <div className="hero-neural-core absolute left-[9%] top-[47%]" />

            {/* Transparent Floating Images (No Background) */}
            <div className="absolute left-[8%] top-[18%] rotate-[15deg] opacity-90 animate-float drop-shadow-[0_0_30px_rgba(152,95,255,0.4)]" style={{ animationDuration: '8s' }}>
              <Image src="/floating_code_tr.png" alt="Floating Code UI" priority width={400} height={400} className="w-[180px] lg:w-[240px]" />
            </div>
            <div className="absolute right-[8%] top-[25%] rotate-[-12deg] opacity-90 animate-float drop-shadow-[0_0_30px_rgba(95,214,255,0.4)]" style={{ animationDuration: '9s', animationDelay: '1.5s' }}>
              <Image src="/floating_code_2_tr.png" alt="Floating Code UI Alternate" priority width={400} height={400} className="w-[200px] lg:w-[280px]" />
            </div>
            <div className="hero-bubble absolute left-[26%] top-[67%] size-16" />
            <div className="hero-bubble absolute right-[24%] top-[36%] size-14" />
            <div className="hero-bubble absolute right-[4%] top-[72%] size-20" />
            <span className="meteor-line left-[12%] top-[21%]" />
            <span className="meteor-line left-[67%] top-[17%]" />
            <span className="meteor-line left-[41%] top-[71%]" />
            <span className="hero-sweep-line left-[6%] top-[72%]" />
            <span className="hero-sweep-line left-[20%] top-[58%] rotate-[4deg]" />
            <span className="hero-sweep-line left-[58%] top-[67%] rotate-[-2deg]" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: "easeOut" as const }}
              className="mx-auto max-w-4xl text-center md:pt-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-[#8f94ff66] bg-[#12174a]/75 px-5 py-2 text-sm font-medium text-[#cfd3ff] shadow-[0_0_35px_rgba(96,77,255,0.35)]">
                <span className="size-2 rounded-full bg-[#7f85ff]" />
                Built for Phantasia 3.0 Hackathon
              </span>

              <h1
                className={`mx-auto mt-8 max-w-4xl text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl md:text-[75px] ${headingFont.className}`}
              >
                Turn Research Papers into
                <span className="block bg-gradient-to-r from-[#7f86ff] via-[#ba5cff] to-[#8a4dff] bg-clip-text text-transparent">
                  Reproducible Intelligence
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed text-[#bcc2ec] md:text-xl">
                Upload any scientific paper and interact with it through AI agents that summarize,
                validate, critique, and discover new research directions.
              </p>

              <p className="mt-5 text-sm text-[#9ea6df] md:text-base">
                No sign-up required for demo
                <span className="mx-2 text-white/20">|</span>
                Supports academic PDFs up to 50MB
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3 md:gap-4">
                <SignedOut>
                  <SignUpButton mode="modal">
                    <Button
                      className="glass-btn-primary h-[52px] rounded-full bg-gradient-to-r from-[#6b33ff]/85 to-[#913bff]/85 px-8 text-base font-semibold text-white shadow-[0_8px_30px_rgba(107,51,255,0.4)] hover:from-[#7c4dff]/90 hover:to-[#a052ff]/90 border border-white/20 md:text-md cursor-pointer"
                    >
                      <Upload className="mr-2 size-[18px]" />
                      Upload Paper
                    </Button>
                  </SignUpButton>
                </SignedOut>
                <SignedIn>
                  <Button
                    asChild
                    className="glass-btn-primary h-[52px] rounded-full bg-gradient-to-r from-[#6b33ff]/85 to-[#913bff]/85 px-8 text-base font-semibold text-white shadow-[0_8px_30px_rgba(107,51,255,0.4)] hover:from-[#7c4dff]/90 hover:to-[#a052ff]/90 border border-white/20 md:text-md"
                  >
                    <Link href="/dashboard">
                      <Upload className="mr-2 size-[18px]" />
                      Upload Paper
                    </Link>
                  </Button>
                </SignedIn>
                <Button
                  asChild
                  variant="outline"
                  className="glass-btn h-[52px] rounded-full border-white/15 bg-white/5 px-8 text-base font-semibold text-white hover:bg-white/12 hover:text-white shadow-[0_8px_30px_rgba(0,0,0,0.4)] md:text-md"
                >
                  <a href="#demo">
                    <FlaskConical className="mr-2 size-[18px]" />
                    Try Demo Papers
                  </a>
                </Button>
              </div>
            </motion.div>

            <motion.div
              id="problem"
              {...fadeUp}
              className="relative mx-auto mt-28 grid max-w-6xl gap-6 md:grid-cols-2"
            >
              <motion.div
                whileHover={{
                  scale: 1.03,
                  y: -4,
                  boxShadow: "0 20px 50px rgba(255, 61, 93, 0.15), inset 0 1px 0 rgba(255,255,255,0.08)",
                }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="rounded-[32px] border border-[#ff3d5d1c] bg-[#0c1032]/60 backdrop-blur-xl p-8 md:p-10 shadow-2xl shadow-[#0c1032] cursor-pointer"  
              >
                <div className="mb-6 flex items-center gap-2">
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#ff3d5d15] text-[#ff4367] border border-[#ff436733]">
                    <AlertCircle className="size-3.5" />
                  </span>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ff4367]">
                    THE PROBLEM
                  </p>
                </div>
                <h2 className={`mb-8 text-3xl font-bold leading-tight text-white md:text-[34px] ${headingFont.className}`}>
                  Research is slow, fragmented, and difficult to verify.
                </h2>
                <ul className="space-y-4 text-[15px] font-medium text-[#b5bada]">
                  <li className="flex items-start gap-3">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#ff4367]" strokeWidth={3} />
                    <span>Complex content — experts are dense and time-consuming.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#ff4367]" strokeWidth={3} />
                    <span>Research fragmented</span>
                  </li>
                </ul>
              </motion.div>

              <motion.div
                whileHover={{
                  scale: 1.03,
                  y: -4,
                  boxShadow: "0 20px 50px rgba(47, 255, 159, 0.12), inset 0 1px 0 rgba(255,255,255,0.08)",
                }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="rounded-[32px] border border-[#2fff9f1f] bg-[#0c1032]/60 backdrop-blur-xl p-8 md:p-10 shadow-2xl shadow-[#0c1032] cursor-pointer"
              >
                <div className="mb-6 flex items-center gap-2">
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#2fff9f15] text-[#28df9d] border border-[#28df9d33]">
                    <CheckCircle2 className="size-3.5" />
                  </span>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#28df9d]">
                    THE SOLUTION
                  </p>
                </div>
                <h2 className={`mb-8 text-3xl font-bold leading-tight text-white md:text-[34px] ${headingFont.className}`}>
                  ReSearch transforms static PDFs into living, executable research workflows.
                </h2>
                <ul className="space-y-4 text-[15px] font-medium text-[#b5bada]">
                  <li className="flex items-start gap-3">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#28df9d]" strokeWidth={3} />
                    <span>Senders access static PDFs up to 50MB</span>
                  </li>
                </ul>
              </motion.div>
            </motion.div>
          </div>
        </section>

        <section id="features" className="pb-20 md:pb-24">
          <motion.div {...fadeUp} className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#8f95da]">
              Capabilities
            </p>
            <h2 className={`mt-3 text-3xl font-bold text-white md:text-5xl ${headingFont.className}`}>
              Built for serious research velocity
            </h2>
            <p className="mt-4 text-[#b5bbe9]">
              Every module is focused on reducing cognitive load while increasing confidence in
              what you publish.
            </p>
          </motion.div>

          <div className="mx-auto mt-12 grid max-w-6xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
            {featureCards.map((feature, idx) => (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{
                  scale: 1.04,
                  y: -6,
                  boxShadow: "0 20px 60px rgba(107, 51, 255, 0.25), inset 0 1px 0 rgba(255,255,255,0.15)",
                }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                viewport={{ once: true, margin: "-80px" }}
                className="glass-panel rounded-2xl p-6 cursor-pointer"
              >
                <motion.span
                  className="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-[#202768] text-[#a7adff]"
                  whileHover={{ rotate: 10, scale: 1.15 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <feature.icon className="size-5" />
                </motion.span>
                <h3 className={`text-xl font-semibold text-white ${headingFont.className}`}>
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#bec4ef]">{feature.description}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section id="workflow" className="pb-20 md:pb-24">
          <motion.div {...fadeUp} className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#8f95da]">Workflow</p>
            <h2 className={`mt-3 text-3xl font-bold text-white md:text-5xl ${headingFont.className}`}>
              From upload to validated insight
            </h2>
          </motion.div>

          <div className="mx-auto mt-12 max-w-5xl px-4 sm:px-6">
            <div className="relative grid gap-4 md:grid-cols-3 md:gap-6">
              <div className="pointer-events-none absolute left-[17%] right-[17%] top-11 hidden h-px bg-gradient-to-r from-[#5660ff55] via-[#9f59ff88] to-[#40dca966] md:block" />

              {[
                {
                  icon: Upload,
                  title: "Upload Paper",
                  desc: "Drop your PDF and create a machine-readable research object.",
                },
                {
                  icon: BrainCircuit,
                  title: "AI Processing",
                  desc: "Extract text, chunk, embed, and prepare searchable context automatically.",
                },
                {
                  icon: Sparkles,
                  title: "Insight Layer",
                  desc: "Ask, compare, validate, and export with reproducible context trails.",
                },
              ].map((step, idx) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{
                    scale: 1.05,
                    y: -8,
                    rotateY: 5,
                    boxShadow: "0 24px 60px rgba(79, 91, 255, 0.3), inset 0 1px 0 rgba(255,255,255,0.12)",
                  }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.4, delay: idx * 0.08 }}
                  viewport={{ once: true, margin: "-80px" }}
                  className="glass-panel relative rounded-2xl p-6 text-center cursor-pointer"
                  style={{ perspective: 800 }}
                >
                  <motion.span
                    className="mb-4 inline-flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4f5bff] to-[#9749ff] text-white"
                    whileHover={{ rotate: -15, scale: 1.2 }}
                    transition={{ type: "spring", stiffness: 400, damping: 12 }}
                  >
                    <step.icon className="size-5" />
                  </motion.span>
                  <p className="text-xs font-medium tracking-[0.18em] text-[#939bd7]">
                    {String(idx + 1).padStart(2, "0")}
                  </p>
                  <h3 className={`mt-2 text-xl font-semibold text-white ${headingFont.className}`}>
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm text-[#bcc2ee]">{step.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section id="demo" className="pb-20 md:pb-24">
          <motion.div {...fadeUp} className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#8f95da]">
              Demo Library
            </p>
            <h2 className={`mt-3 text-3xl font-bold text-white md:text-5xl ${headingFont.className}`}>
              Explore preloaded papers instantly
            </h2>
          </motion.div>

          <div className="mx-auto mt-12 grid max-w-6xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            {demoPapers.map((paper, idx) => (
              <motion.div
                key={paper.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{
                  scale: 1.05,
                  y: -10,
                  rotate: idx % 2 === 0 ? 1 : -1,
                  boxShadow: "0 20px 50px rgba(107, 51, 255, 0.2), 0 0 40px rgba(79, 91, 255, 0.1)",
                }}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                viewport={{ once: true, margin: "-80px" }}
              >
                <Link href={`/paper/demo-${idx + 1}`} className="group block h-full">
                  <article className="glass-panel h-full rounded-2xl p-5">
                    <span className="inline-flex rounded-full border border-[#43f0a247] bg-[#2fd89918] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#53f4b5]">
                      Ready
                    </span>
                    <h3 className={`mt-4 text-lg font-semibold text-white ${headingFont.className}`}>
                      {paper.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#aab1e5]">{paper.authors}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {paper.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-white/12 bg-white/5 px-2 py-1 text-xs text-[#cad0fd]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="pb-20">
          <motion.div
            {...fadeUp}
            className="mx-auto max-w-6xl px-4 sm:px-6"
          >
            <div className="relative overflow-hidden rounded-3xl border border-[#7f72ff5a] bg-gradient-to-r from-[#181d59cc] via-[#241465cc] to-[#2f1273cc] p-8 md:p-12">
              <div className="pointer-events-none absolute -right-28 top-1/2 size-72 -translate-y-1/2 rounded-full bg-[#8f5bff55] blur-3xl" />
              <p className="text-sm uppercase tracking-[0.15em] text-[#b5bbff]">Get started now</p>
              <h2 className={`mt-3 max-w-3xl text-3xl font-bold text-white md:text-5xl ${headingFont.className}`}>
                Ready to upgrade your research workflow?
              </h2>
              <p className="mt-4 max-w-2xl text-[#d4d8ff]">
                Start with demo papers or upload your own and move from passive reading to
                active, evidence-backed reasoning.
              </p>
              <Button
                asChild
                className="glass-btn-light mt-8 h-12 rounded-xl bg-white/90 px-6 text-base font-semibold text-[#29107a] hover:bg-white shadow-[0_4px_20px_rgba(255,255,255,0.15)] border border-white/30"
              >
                <Link href="/signup">
                  Start Researching
                  <ArrowRight className="size-[18px]" />
                </Link>
              </Button>
            </div>
          </motion.div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#03051f]/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-8 text-sm text-[#a1a8dd] sm:px-6 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#5646ff] to-[#9f49ff]">
              <FlaskConical className="size-4" />
            </span>
            <span className={`${headingFont.className} text-base font-semibold text-white`}>ReSearch AI</span>
          </div>
          <p>Built with Next.js, FastAPI, LangChain, and vector search for reproducible research.</p>
        </div>
      </footer>
    </div>
  );
}
