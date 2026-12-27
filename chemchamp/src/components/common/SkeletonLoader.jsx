import React from "react";
import { useLocation } from "react-router-dom";

export function SkeletonCard({ className = "" }) {
  return (
    <div
      className={`rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-3 animate-pulse ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="w-1/3 h-4 bg-slate-800 rounded-lg" />
        <div className="w-16 h-5 bg-slate-800 rounded-full" />
      </div>
      <div className="space-y-2">
        <div className="w-full h-3 bg-slate-800/60 rounded" />
        <div className="w-4/5 h-3 bg-slate-800/60 rounded" />
      </div>
      <div className="pt-2 flex items-center gap-2">
        <div className="w-20 h-6 bg-slate-800 rounded-lg" />
        <div className="w-24 h-6 bg-slate-800 rounded-lg" />
      </div>
    </div>
  );
}

export function SkeletonList({ count = 3, className = "" }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-3 animate-pulse"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-800 shrink-0" />
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="w-2/5 h-3.5 bg-slate-800 rounded" />
              <div className="w-3/5 h-2.5 bg-slate-800/60 rounded" />
            </div>
          </div>
          <div className="w-16 h-8 bg-slate-800 rounded-lg shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonHero({ className = "" }) {
  return (
    <div
      className={`rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 animate-pulse ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-slate-800 shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="w-1/4 h-4 bg-slate-800 rounded" />
          <div className="w-1/3 h-3 bg-slate-800/60 rounded" />
        </div>
      </div>
      <div className="w-full h-8 bg-slate-800/40 rounded-xl" />
    </div>
  );
}

/* ============================================================
   Page-Specific Skeleton Loaders (Route & Data Loading)
   ============================================================ */

export function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto w-full px-3.5 sm:px-6 lg:px-8 pt-4 pb-24 md:py-6 space-y-4 sm:space-y-6 animate-pulse">
      {/* Hero Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/75 border border-slate-800/80 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-slate-800 shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="w-24 h-3 bg-slate-800/70 rounded" />
            <div className="w-40 h-4 bg-slate-800 rounded" />
          </div>
          <div className="w-16 h-7 rounded-xl bg-slate-800/70 hidden sm:block" />
        </div>
        <div className="h-9 rounded-xl bg-slate-950/60 border border-slate-800/60" />
      </div>

      {/* Mobile 4-col Stat Strip */}
      <div className="grid grid-cols-4 gap-2 p-2.5 rounded-2xl bg-slate-900/70 border border-slate-800/80 sm:hidden">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex flex-col items-center gap-1.5 py-1">
            <div className="w-8 h-4 bg-slate-800 rounded" />
            <div className="w-10 h-2.5 bg-slate-800/60 rounded" />
          </div>
        ))}
      </div>

      {/* Desktop 4 KPI Cards */}
      <div className="hidden sm:grid sm:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 rounded-2xl bg-slate-900/70 border border-slate-800/80 p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="w-16 h-2.5 bg-slate-800/60 rounded" />
              <div className="w-12 h-4 bg-slate-800 rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="h-32 rounded-2xl bg-slate-900/75 border border-slate-800/80 p-5 space-y-3">
            <div className="w-36 h-4 bg-slate-800 rounded-full" />
            <div className="w-3/4 h-5 bg-slate-800 rounded" />
            <div className="w-full h-10 bg-slate-800/70 rounded-xl" />
          </div>
          <div className="h-52 rounded-2xl bg-slate-900/70 border border-slate-800/80 p-5 space-y-3">
            <div className="flex justify-between">
              <div className="w-32 h-4 bg-slate-800 rounded" />
              <div className="w-16 h-4 bg-slate-800/70 rounded-full" />
            </div>
            <div className="h-10 bg-slate-800/50 rounded-xl" />
            <div className="h-10 bg-slate-800/50 rounded-xl" />
            <div className="h-10 bg-slate-800/50 rounded-xl" />
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <div className="h-56 rounded-2xl bg-slate-900/75 border border-slate-800/80 p-5 space-y-3">
            <div className="w-32 h-4 bg-slate-800 rounded" />
            <div className="w-full h-16 bg-slate-800/50 rounded-xl" />
            <div className="space-y-2">
              <div className="h-9 bg-slate-800/40 rounded-xl" />
              <div className="h-9 bg-slate-800/40 rounded-xl" />
            </div>
          </div>
          <div className="h-32 rounded-2xl bg-slate-900/70 border border-slate-800/80" />
        </div>
      </div>
    </div>
  );
}

export function StudyHubSkeleton() {
  return (
    <div className="flex-1 flex flex-col lg:flex-row max-w-[1600px] w-full mx-auto animate-pulse">
      {/* Desktop Left Sidebar Skeleton */}
      <aside className="hidden lg:flex w-80 shrink-0 border-r border-slate-800/80 bg-slate-950/60 p-4 flex-col gap-3">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900/80 border border-slate-800/80">
          <div className="h-8 rounded-lg bg-slate-800" />
          <div className="h-8 rounded-lg bg-slate-800/40" />
        </div>
        <div className="h-9 rounded-xl bg-slate-900 border border-slate-800" />
        <div className="space-y-2 pt-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/70 space-y-2">
              <div className="w-3/4 h-3.5 bg-slate-800 rounded" />
              <div className="w-1/2 h-2.5 bg-slate-800/60 rounded" />
            </div>
          ))}
        </div>
      </aside>

      {/* Main Reading Canvas Skeleton */}
      <div className="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 pb-24">
        {/* Sticky Toolbar Placeholder */}
        <div className="h-11 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between px-3 gap-2">
          <div className="w-40 h-6 rounded-lg bg-slate-800" />
          <div className="flex items-center gap-2">
            <div className="w-20 h-6 rounded-full bg-slate-800" />
            <div className="w-8 h-8 rounded-full bg-slate-800" />
          </div>
        </div>

        {/* Lesson Content Card */}
        <div className="max-w-3xl mx-auto rounded-2xl bg-slate-900/70 border border-slate-800/80 p-5 sm:p-7 space-y-5">
          <div className="space-y-2.5">
            <div className="w-28 h-5 rounded-full bg-slate-800" />
            <div className="w-3/4 h-7 rounded-lg bg-slate-800" />
            <div className="w-1/2 h-3.5 rounded bg-slate-800/60" />
          </div>
          <div className="h-44 rounded-2xl bg-slate-800/50" />
          <div className="space-y-2.5">
            <div className="w-full h-3.5 bg-slate-800/70 rounded" />
            <div className="w-11/12 h-3.5 bg-slate-800/70 rounded" />
            <div className="w-4/5 h-3.5 bg-slate-800/70 rounded" />
            <div className="w-5/6 h-3.5 bg-slate-800/50 rounded" />
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className="h-10 rounded-full bg-slate-800/80" />
            <div className="h-10 rounded-full bg-slate-800/50" />
            <div className="h-10 rounded-full bg-slate-800/50" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function LessonReaderSkeleton() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-5 animate-pulse">
      <div className="h-10 rounded-xl bg-slate-900/80 border border-slate-800/80" />
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800/80 p-5 sm:p-7 space-y-4">
        <div className="w-24 h-5 bg-slate-800 rounded-full" />
        <div className="w-2/3 h-6 bg-slate-800 rounded-lg" />
        <div className="h-40 bg-slate-800/50 rounded-2xl" />
        <div className="space-y-2">
          <div className="w-full h-3 bg-slate-800/70 rounded" />
          <div className="w-5/6 h-3 bg-slate-800/70 rounded" />
          <div className="w-3/4 h-3 bg-slate-800/50 rounded" />
        </div>
      </div>
    </div>
  );
}

export function ExamsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto w-full px-3.5 sm:px-6 lg:px-8 pt-4 pb-24 md:py-6 space-y-4 sm:space-y-5 animate-pulse">
      {/* Top Action Buttons / Desktop Banner */}
      <div className="grid grid-cols-2 gap-2 md:hidden">
        <div className="h-10 rounded-xl bg-slate-900 border border-slate-800" />
        <div className="h-10 rounded-xl bg-slate-800" />
      </div>
      <div className="hidden md:flex h-24 rounded-2xl bg-slate-900/80 border border-slate-800 p-5 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-slate-800" />
          <div className="space-y-2">
            <div className="w-44 h-5 bg-slate-800 rounded" />
            <div className="w-64 h-3 bg-slate-800/60 rounded" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="w-24 h-10 rounded-xl bg-slate-800" />
          <div className="w-32 h-10 rounded-xl bg-slate-800" />
        </div>
      </div>

      {/* Stat Strip */}
      <div className="grid grid-cols-4 gap-2 p-2.5 rounded-2xl bg-slate-900/75 border border-slate-800/80 sm:hidden">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex flex-col items-center gap-1.5 py-1">
            <div className="w-8 h-4 bg-slate-800 rounded" />
            <div className="w-10 h-2.5 bg-slate-800/60 rounded" />
          </div>
        ))}
      </div>
      <div className="hidden sm:grid sm:grid-cols-4 gap-2.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-16 rounded-xl bg-slate-900/70 border border-slate-800/80" />
        ))}
      </div>

      {/* 4-Tab Bar */}
      <div className="h-12 rounded-2xl bg-slate-900/90 border border-slate-800 grid grid-cols-4 gap-1.5 p-1">
        <div className="rounded-xl bg-slate-800" />
        <div className="rounded-xl bg-slate-800/40" />
        <div className="rounded-xl bg-slate-800/40" />
        <div className="rounded-xl bg-slate-800/40" />
      </div>

      {/* Exam Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

export function VaultSkeleton() {
  return (
    <div className="max-w-7xl mx-auto w-full px-3.5 sm:px-6 lg:px-8 pt-4 pb-24 md:py-6 space-y-5 animate-pulse">
      <div className="h-20 rounded-2xl bg-slate-900/75 border border-slate-800/80 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800" />
          <div className="space-y-2">
            <div className="w-36 h-4 bg-slate-800 rounded" />
            <div className="w-48 h-3 bg-slate-800/60 rounded" />
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-slate-800" />
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 p-1 rounded-2xl bg-slate-900/80 border border-slate-800/80">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-9 rounded-xl bg-slate-800/60" />
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="h-44 rounded-2xl bg-slate-900/70 border border-slate-800/80 p-5 space-y-3">
            <div className="w-1/3 h-4 bg-slate-800 rounded-lg" />
            <div className="w-full h-14 bg-slate-800/60 rounded-xl" />
            <div className="w-2/3 h-3 bg-slate-800/40 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Lab3DSkeleton() {
  return (
    <div className="max-w-7xl mx-auto w-full px-3.5 sm:px-6 lg:px-8 pt-4 pb-24 md:py-6 space-y-4 animate-pulse">
      {/* Search & Filter Pills */}
      <div className="space-y-2.5">
        <div className="h-10 rounded-full bg-slate-900/80 border border-slate-800/80" />
        <div className="flex items-center gap-2 overflow-hidden">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="w-20 h-8 rounded-full bg-slate-900/80 border border-slate-800/80 shrink-0" />
          ))}
        </div>
      </div>

      {/* 3D Viewport + Side Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 h-[380px] sm:h-[460px] rounded-2xl bg-slate-900/75 border border-slate-800/80 p-4 flex flex-col justify-between">
          <div className="flex justify-between">
            <div className="w-36 h-6 rounded-lg bg-slate-800" />
            <div className="w-20 h-6 rounded-full bg-slate-800/70" />
          </div>
          <div className="w-32 h-32 rounded-full bg-slate-800/40 mx-auto" />
          <div className="h-10 rounded-xl bg-slate-800/60" />
        </div>
        <div className="lg:col-span-4 space-y-3">
          <div className="h-48 rounded-2xl bg-slate-900/75 border border-slate-800/80 p-4 space-y-3">
            <div className="w-32 h-4 bg-slate-800 rounded" />
            <div className="w-full h-28 bg-slate-800/50 rounded-xl" />
          </div>
          <div className="h-44 rounded-2xl bg-slate-900/70 border border-slate-800/80 p-4 space-y-2.5">
            <div className="w-28 h-4 bg-slate-800 rounded" />
            <div className="w-full h-3 bg-slate-800/60 rounded" />
            <div className="w-4/5 h-3 bg-slate-800/60 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function LeaderboardSkeleton() {
  return (
    <div className="max-w-5xl mx-auto w-full px-3.5 sm:px-6 pt-4 pb-24 md:py-6 space-y-5 animate-pulse">
      <div className="h-20 rounded-2xl bg-slate-900/75 border border-slate-800/80" />
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-end">
        <div className="h-32 rounded-2xl bg-slate-900/70 border border-slate-800/80" />
        <div className="h-40 rounded-2xl bg-slate-900/85 border border-slate-800" />
        <div className="h-28 rounded-2xl bg-slate-900/70 border border-slate-800/80" />
      </div>
      <SkeletonList count={6} />
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="max-w-5xl mx-auto w-full px-3.5 sm:px-6 pt-4 pb-24 md:py-6 space-y-5 animate-pulse">
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center gap-4">
        <div className="w-20 h-20 rounded-2xl bg-slate-800 shrink-0" />
        <div className="space-y-2 flex-1 w-full">
          <div className="w-44 h-5 bg-slate-800 rounded mx-auto sm:mx-0" />
          <div className="w-32 h-3 bg-slate-800/60 rounded mx-auto sm:mx-0" />
          <div className="flex gap-2 justify-center sm:justify-start pt-1">
            <div className="w-16 h-6 bg-slate-800 rounded-lg" />
            <div className="w-16 h-6 bg-slate-800 rounded-lg" />
            <div className="w-16 h-6 bg-slate-800 rounded-lg" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 rounded-2xl bg-slate-900/70 border border-slate-800/80" />
        ))}
      </div>
      <SkeletonList count={4} />
    </div>
  );
}

export function AdminPageSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="w-48 h-6 bg-slate-800 rounded-lg" />
          <div className="w-64 h-3 bg-slate-800/60 rounded" />
        </div>
        <div className="w-28 h-9 bg-slate-800 rounded-xl" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-2">
            <div className="w-20 h-3 bg-slate-800/70 rounded" />
            <div className="w-16 h-6 bg-slate-800 rounded" />
          </div>
        ))}
      </div>
      <SkeletonList count={5} />
    </div>
  );
}

export function LandingSkeleton() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col animate-pulse">
      <header className="h-16 border-b border-slate-900 px-4 sm:px-8 flex items-center justify-between max-w-7xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-800" />
          <div className="w-28 h-4 bg-slate-800 rounded" />
        </div>
        <div className="hidden md:flex gap-5">
          <div className="w-16 h-3.5 bg-slate-800/70 rounded" />
          <div className="w-16 h-3.5 bg-slate-800/70 rounded" />
          <div className="w-16 h-3.5 bg-slate-800/70 rounded" />
        </div>
        <div className="w-24 h-9 rounded-xl bg-slate-800" />
      </header>
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-4">
          <div className="w-40 h-6 rounded-full bg-slate-800" />
          <div className="w-full h-12 rounded-xl bg-slate-800" />
          <div className="w-4/5 h-12 rounded-xl bg-slate-800/80" />
          <div className="w-5/6 h-4 rounded bg-slate-800/60" />
          <div className="flex gap-3 pt-2">
            <div className="w-36 h-12 rounded-xl bg-slate-800" />
            <div className="w-32 h-12 rounded-xl bg-slate-900 border border-slate-800" />
          </div>
        </div>
        <div className="lg:col-span-6">
          <div className="h-80 rounded-3xl bg-slate-900/80 border border-slate-800 p-6 space-y-4">
            <div className="w-1/2 h-5 bg-slate-800 rounded" />
            <div className="h-40 bg-slate-800/50 rounded-2xl" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-12 bg-slate-800/60 rounded-xl" />
              <div className="h-12 bg-slate-800/60 rounded-xl" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export function LandingSectionSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8 animate-pulse">
      <div className="space-y-3 text-center max-w-xl mx-auto">
        <div className="w-28 h-5 bg-slate-800 rounded-full mx-auto" />
        <div className="w-3/4 h-8 bg-slate-800 rounded-xl mx-auto" />
        <div className="w-2/3 h-4 bg-slate-800/60 rounded mx-auto" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <SkeletonCard key={i} className="h-48" />
        ))}
      </div>
    </div>
  );
}

export function PublicPageSkeleton() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 animate-pulse">
      <div className="h-16 border-b border-slate-900 px-4 sm:px-8 flex items-center justify-between max-w-7xl mx-auto">
        <div className="w-28 h-6 bg-slate-800 rounded-lg" />
        <div className="w-24 h-8 bg-slate-800 rounded-xl" />
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <SkeletonHero />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function AuthPageSkeleton() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 animate-pulse">
      <div className="w-full max-w-md rounded-3xl bg-slate-900/80 border border-slate-800 p-6 sm:p-8 space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-slate-800 mx-auto" />
        <div className="space-y-2 text-center">
          <div className="w-40 h-5 bg-slate-800 rounded mx-auto" />
          <div className="w-56 h-3 bg-slate-800/60 rounded mx-auto" />
        </div>
        <div className="space-y-3 pt-2">
          <div className="h-11 rounded-xl bg-slate-800/70" />
          <div className="h-11 rounded-xl bg-slate-800/70" />
          <div className="h-11 rounded-xl bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

/**
 * Renders the appropriate skeleton for a given route path.
 */
export function PageSkeletonByPath({ path }) {
  if (!path || path === "/") return <LandingSkeleton />;
  if (path.startsWith("/dashboard")) return <DashboardSkeleton />;
  if (path.startsWith("/study")) return <StudyHubSkeleton />;
  if (path.startsWith("/exams")) return <ExamsSkeleton />;
  if (path.startsWith("/vault")) return <VaultSkeleton />;
  if (path.startsWith("/3d-lab")) return <Lab3DSkeleton />;
  if (path.startsWith("/leaderboard")) return <LeaderboardSkeleton />;
  if (path.startsWith("/profile")) return <ProfileSkeleton />;
  if (path.startsWith("/admin")) {
    return (
      <div className="min-h-screen bg-slate-950 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <AdminPageSkeleton />
      </div>
    );
  }
  if (path.startsWith("/login") || path.startsWith("/onboarding")) return <AuthPageSkeleton />;
  if (path.startsWith("/chemistry")) return <PublicPageSkeleton />;
  return <DashboardSkeleton />;
}

/**
 * Route-aware Suspense fallback that automatically renders the matching page skeleton.
 */
export function RouteSkeleton() {
  const location = useLocation();
  return <PageSkeletonByPath path={location.pathname} />;
}

/**
 * AppInitialSkeleton - Full-Page Realistic App Shell Skeleton
 * Displays immediately at initial app boot without ugly "লোড হচ্ছে..." text.
 */
export function AppInitialSkeleton() {
  const pathname = typeof window !== "undefined" ? window.location.pathname : "/";
  const isLanding = pathname === "/" || pathname === "";

  if (isLanding) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col animate-pulse">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 space-y-8">
          <div className="h-14 rounded-2xl bg-slate-900/80 border border-slate-800/80 px-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-800" />
              <div className="w-24 h-4 rounded-md bg-slate-800" />
            </div>
            <div className="hidden lg:flex items-center gap-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="w-16 h-3.5 rounded bg-slate-800/70" />
              ))}
            </div>
            <div className="w-24 h-8 rounded-xl bg-slate-800" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-6">
            <div className="lg:col-span-6 space-y-4">
              <div className="w-48 h-6 rounded-full bg-slate-800/80" />
              <div className="w-4/5 h-10 rounded-xl bg-slate-800" />
              <div className="w-3/5 h-10 rounded-xl bg-slate-800/80" />
              <div className="w-full h-4 rounded bg-slate-800/50" />
              <div className="w-5/6 h-4 rounded bg-slate-800/50" />
              <div className="flex items-center gap-3 pt-2">
                <div className="w-40 h-11 rounded-xl bg-slate-800" />
                <div className="w-32 h-11 rounded-xl bg-slate-800/70" />
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="h-72 rounded-2xl bg-slate-900/80 border border-slate-800/80 p-5 space-y-4">
                <div className="w-1/3 h-4 rounded bg-slate-800" />
                <div className="h-40 rounded-xl bg-slate-800/50" />
                <div className="w-2/3 h-4 rounded bg-slate-800/60" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col animate-pulse selection:bg-emerald-500/20">
      {/* Top Navbar Skeleton */}
      <header className="sticky top-0 z-40 bg-slate-950/90 border-b border-slate-900 px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-slate-800/90" />
          <div className="w-24 h-4 bg-slate-800/80 rounded-md hidden sm:block" />
        </div>

        {/* Center Nav Pills */}
        <div className="hidden md:flex items-center gap-1.5 p-1 rounded-2xl bg-slate-900/60 border border-slate-800/80">
          <div className="w-16 h-7 bg-slate-800/80 rounded-xl" />
          <div className="w-20 h-7 bg-slate-800/50 rounded-xl" />
          <div className="w-20 h-7 bg-slate-800/50 rounded-xl" />
          <div className="w-20 h-7 bg-slate-800/50 rounded-xl" />
          <div className="w-20 h-7 bg-slate-800/50 rounded-xl" />
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <div className="w-20 h-7 bg-slate-900 border border-slate-800/80 rounded-xl hidden sm:block" />
          <div className="w-14 h-7 bg-slate-900 border border-slate-800/80 rounded-xl" />
          <div className="w-8 h-8 rounded-xl bg-slate-800/90" />
        </div>
      </header>

      {/* Main Page Body Skeleton */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 space-y-6">
        {/* Header Hero Strip Skeleton */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-800/90" />
              <div className="space-y-2">
                <div className="w-36 h-4 bg-slate-800/90 rounded" />
                <div className="w-24 h-3 bg-slate-800/50 rounded" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-20 h-7 bg-slate-800/70 rounded-xl" />
              <div className="w-20 h-7 bg-slate-800/70 rounded-xl" />
            </div>
          </div>
          {/* Progress line placeholder */}
          <div className="w-full h-16 bg-slate-950/60 border border-slate-800/50 rounded-xl" />
        </div>

        {/* 2-Column Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Column */}
          <div className="lg:col-span-8 space-y-5">
            <div className="h-10 bg-slate-900/60 border border-slate-800/80 rounded-xl" />
            <div className="h-28 bg-slate-900/70 border border-slate-800/80 rounded-2xl" />
            <div className="h-44 bg-slate-900/60 border border-slate-800/80 rounded-2xl" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 bg-slate-900/60 border border-slate-800/80 rounded-xl" />
              ))}
            </div>
          </div>

          {/* Right Companion Column */}
          <div className="lg:col-span-4 space-y-5">
            <div className="h-40 bg-slate-900/70 border border-slate-800/80 rounded-2xl" />
            <div className="h-24 bg-slate-900/60 border border-slate-800/80 rounded-2xl" />
            <div className="h-28 bg-slate-900/60 border border-slate-800/80 rounded-2xl" />
          </div>
        </div>
      </main>
    </div>
  );
}
