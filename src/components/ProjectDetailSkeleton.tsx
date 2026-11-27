import React from 'react';
import { BarChart3, Image as ImageIcon } from 'lucide-react';

const CHART_BAR_HEIGHTS = ['64%', '88%', '76%', '54%'];

export const MetricsChartSkeleton: React.FC = () => (
  <div
    aria-busy="true"
    aria-label="Loading performance metrics chart"
    className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-2xl p-6 sm:p-8"
  >
    {/* 8-Column Bar Chart Skeleton */}
    <div className="lg:col-span-8 h-[300px] w-full flex flex-col justify-between pt-3 pb-2 px-2">
      <div className="relative flex-1 flex items-end justify-around gap-6 border-l border-b border-[#690000]/20 dark:border-[#AA0000]/30 px-6 pb-2">
        {[25, 50, 75].map((pct) => (
          <div
            key={pct}
            style={{ bottom: `${pct}%` }}
            className="absolute inset-x-0 border-t border-dashed border-[#690000]/15 dark:border-[#AA0000]/20 pointer-events-none"
          />
        ))}

        {CHART_BAR_HEIGHTS.map((height, idx) => (
          <div key={idx} className="flex-1 max-w-[56px] h-full flex items-end justify-center">
            <div
              style={{ height }}
              className="w-full rounded-t-md border border-[#690000]/15 dark:border-[#AA0000]/20 skeleton-shimmer"
            />
          </div>
        ))}
      </div>

      {/* X-Axis Tick Labels */}
      <div className="flex items-center justify-around gap-6 px-6 pt-3">
        {CHART_BAR_HEIGHTS.map((_, idx) => (
          <div key={idx} className="h-3 w-20 rounded skeleton-shimmer" />
        ))}
      </div>
    </div>

    {/* 4-Column Metric Summary List Skeleton */}
    <div className="lg:col-span-4 divide-y divide-[#690000]/12 dark:divide-[#AA0000]/20 border-t lg:border-t-0 lg:border-l border-[#690000]/15 dark:border-[#AA0000]/25 lg:pl-8 pt-4 lg:pt-0">
      {[1, 2, 3, 4].map((row) => (
        <div key={row} className="py-4 flex items-center justify-between gap-4">
          <div className="h-4 w-28 rounded skeleton-shimmer" />
          <div className="h-6 w-14 rounded skeleton-shimmer" />
        </div>
      ))}
    </div>
  </div>
);

export const GalleryCarouselSkeleton: React.FC = () => (
  <div
    aria-busy="true"
    aria-label="Loading project image gallery"
    className="space-y-6"
  >
    <div className="flex items-center justify-between gap-4">
      <div className="h-3.5 w-52 rounded skeleton-shimmer" />
      <div className="flex items-center gap-3">
        <div className="h-3.5 w-14 rounded skeleton-shimmer" />
        <div className="h-8 w-24 rounded-lg skeleton-shimmer" />
      </div>
    </div>

    {/* Main Carousel Frame Skeleton */}
    <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-2xl overflow-hidden">
      <div className="relative aspect-[16/10] w-full skeleton-shimmer flex items-center justify-center">
        <div className="w-14 h-14 rounded-2xl bg-[#690000]/10 dark:bg-[#AA0000]/15 border border-[#690000]/20 dark:border-[#AA0000]/30 flex items-center justify-center">
          <ImageIcon className="w-6 h-6 text-[#6E4A4A] dark:text-[#B09494]" />
        </div>
        <div className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#690000]/10 dark:bg-[#AA0000]/15 border border-[#690000]/20 dark:border-[#AA0000]/30" />
        <div className="absolute right-4 sm:right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#690000]/10 dark:bg-[#AA0000]/15 border border-[#690000]/20 dark:border-[#AA0000]/30" />
      </div>

      <div className="px-6 py-4 bg-white dark:bg-[#170000] border-t border-[#690000]/12 dark:border-[#AA0000]/20 flex items-center justify-between gap-4">
        <div className="h-4 w-64 max-w-full rounded skeleton-shimmer" />
        <div className="flex items-center gap-1.5">
          <div className="h-1.5 w-7 rounded-full bg-[#AA0000]/60" />
          <div className="h-1.5 w-2.5 rounded-full bg-[#690000]/20 dark:bg-[#AA0000]/25" />
          <div className="h-1.5 w-2.5 rounded-full bg-[#690000]/20 dark:bg-[#AA0000]/25" />
        </div>
      </div>
    </div>

    {/* Thumbnail Strip Skeleton */}
    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-3">
      {[1, 2, 3, 4].map((thumb) => (
        <div
          key={thumb}
          className="aspect-[4/3] rounded-xl border border-[#690000]/15 dark:border-[#AA0000]/25 skeleton-shimmer"
        />
      ))}
    </div>
  </div>
);

export const ProjectDetailSkeleton: React.FC = () => (
  <main
    aria-busy="true"
    aria-label="Loading project case study"
    className="max-w-6xl mx-auto px-6 py-12 sm:py-20 space-y-12"
  >
    <div className="h-4 w-44 rounded skeleton-shimmer" />

    <header className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="h-3.5 w-28 rounded bg-[#AA0000]/25 skeleton-shimmer" />
        <div className="h-3.5 w-12 rounded skeleton-shimmer" />
        <div className="h-3.5 w-32 rounded skeleton-shimmer" />
      </div>

      <div className="space-y-3 max-w-4xl">
        <div className="h-10 sm:h-12 w-full rounded-xl skeleton-shimmer" />
        <div className="h-10 sm:h-12 w-2/3 rounded-xl skeleton-shimmer" />
      </div>

      <div className="space-y-2 max-w-3xl pt-1">
        <div className="h-4 w-full rounded skeleton-shimmer" />
        <div className="h-4 w-4/5 rounded skeleton-shimmer" />
      </div>
    </header>

    <div className="aspect-[16/9] max-h-[75vh] w-full rounded-2xl border border-[#690000]/15 dark:border-[#AA0000]/25 skeleton-shimmer flex items-center justify-center">
      <ImageIcon className="w-10 h-10 text-[#6E4A4A]/60 dark:text-[#B09494]/60" />
    </div>

    <section className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14 py-12 border-t border-[#690000]/15 dark:border-[#AA0000]/25">
      {[1, 2, 3, 4].map((block) => (
        <div key={block} className="space-y-3">
          <div className="h-3 w-32 rounded bg-[#AA0000]/30 skeleton-shimmer" />
          <div className="space-y-2">
            <div className="h-4 w-full rounded skeleton-shimmer" />
            <div className="h-4 w-11/12 rounded skeleton-shimmer" />
            <div className="h-4 w-3/4 rounded skeleton-shimmer" />
          </div>
        </div>
      ))}
    </section>

    <section className="py-12 border-t border-[#690000]/15 dark:border-[#AA0000]/25 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000]/75 dark:text-[#E84848]/75">
          <BarChart3 className="w-4 h-4" />
          <span>Performance &amp; Impact Metrics</span>
        </div>
        <div className="h-4 w-80 max-w-full rounded skeleton-shimmer" />
      </div>
      <MetricsChartSkeleton />
    </section>

    <section className="py-12 border-t border-[#690000]/15 dark:border-[#AA0000]/25 space-y-6">
      <div className="h-3.5 w-32 rounded bg-[#AA0000]/30 skeleton-shimmer" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((swatch) => (
          <div
            key={swatch}
            className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-xl overflow-hidden"
          >
            <div className="h-20 w-full skeleton-shimmer" />
            <div className="p-3">
              <div className="h-3 w-24 rounded skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>
    </section>

    <section className="py-12 border-t border-[#690000]/15 dark:border-[#AA0000]/25">
      <GalleryCarouselSkeleton />
    </section>
  </main>
);
