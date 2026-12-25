"use client";

import Link from "next/link";
import {
  MessageCircle,
  Users,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Zap,
  Bot,
  MessagesSquare,
} from "lucide-react";

export default function WelcomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-slate-950 text-white">
      {/* Background effects */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="absolute -right-40 top-40 h-96 w-96 rounded-full bg-purple-600/20 blur-[120px]" />
      </div>

      {/* Navbar */}
      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
            <MessagesSquare size={24} />
          </div>
          <span className="text-2xl font-bold tracking-tight">
            Chat<span className="text-indigo-400">Flow</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            Login
          </Link>

          <Link
            href="/register"
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500"
          >
            Create Account
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 mx-auto flex min-h-[75vh] max-w-7xl flex-col items-center justify-center px-6 py-20 text-center">
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-sm text-indigo-300">
          <Sparkles size={16} />
          Real-time Messaging Meets Artificial Intelligence
        </div>

        <h1 className="max-w-4xl text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
          Connect. Chat.
          <span className="block bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Create Together.
          </span>
        </h1>

        <p className="mt-7 max-w-2xl text-base leading-8 text-slate-400 sm:text-lg">
          Experience a smarter way to communicate. Enjoy seamless
          real-time messaging, connect with communities, and get
          intelligent assistance with AI — all in one place.
        </p>

        <div className="mt-10 flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row">
          <Link
            href="/login"
            className="group flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-8 py-4 font-semibold shadow-xl shadow-indigo-600/20 transition hover:-translate-y-1 hover:bg-indigo-500"
          >
            Login to ChatFlow
            <ArrowRight
              size={18}
              className="transition group-hover:translate-x-1"
            />
          </Link>

          <Link
            href="/register"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-white/5 px-8 py-4 font-semibold transition hover:-translate-y-1 hover:border-indigo-500 hover:bg-indigo-500/10"
          >
            <MessageCircle size={18} />
            Create Free Account
          </Link>
        </div>

        <div className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-slate-500">
          <span className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-400" />
            Secure Authentication
          </span>
          <span className="flex items-center gap-2">
            <Zap size={16} className="text-yellow-400" />
            Real-time Communication
          </span>
          <span className="flex items-center gap-2">
            <Sparkles size={16} className="text-purple-400" />
            AI Powered
          </span>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-24 lg:px-10">
        <div className="mb-12 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-400">
            What makes ChatFlow special?
          </p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
            Everything you need to stay connected
          </h2>
          <p className="mt-4 text-slate-400">
            Powerful communication features in one simple platform.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <FeatureCard
            icon={<MessageCircle size={25} />}
            title="Real-time Messaging"
            description="Send and receive messages instantly with private conversations, group chats, and live typing indicators."
            color="indigo"
          />

          <FeatureCard
            icon={<Bot size={25} />}
            title="AI Assistant"
            description="Get intelligent answers and assistance through AI-powered conversations whenever you need them."
            color="purple"
          />

          <FeatureCard
            icon={<Users size={25} />}
            title="Connect with People"
            description="Discover users, create communities, manage your profile, and see who's online."
            color="pink"
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-800 px-6 py-7 text-center text-sm text-slate-500">
        © 2027 ChatFlow. Built for better conversations.
      </footer>
    </main>
  );
}

function FeatureCard({
  icon,
  title,
  description,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: "indigo" | "purple" | "pink";
}) {
  const colors = {
    indigo: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
    purple: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    pink: "bg-pink-500/10 text-pink-400 border-pink-500/20",
  };

  return (
    <div className="group rounded-2xl border border-slate-800 bg-slate-900/60 p-7 transition duration-300 hover:-translate-y-2 hover:border-indigo-500/40 hover:bg-slate-900">
      <div
        className={`mb-6 flex h-14 w-14 items-center justify-center rounded-xl border ${colors[color]}`}
      >
        {icon}
      </div>

      <h3 className="text-xl font-bold">{title}</h3>

      <p className="mt-3 text-sm leading-7 text-slate-400">
        {description}
      </p>
    </div>
  );
}
