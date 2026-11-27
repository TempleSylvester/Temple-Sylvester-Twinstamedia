import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Quote } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

const AUTO_ADVANCE_MS = 5500;

export const TestimonialsCarousel: React.FC = () => {
  const { visibleTestimonials } = usePortfolio();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isPausedByInteraction, setIsPausedByInteraction] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const count = visibleTestimonials.length;

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (!isPlaying || isPausedByInteraction || count <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, isPausedByInteraction, count]);

  if (count === 0) return null;

  const currentSlideNumber = String(activeIndex + 1).padStart(2, '0');
  const totalSlidesNumber = String(count).padStart(2, '0');

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Client Testimonials"
      className="max-w-7xl mx-auto px-6 pb-24 pt-6"
      onMouseEnter={() => setIsPausedByInteraction(true)}
      onMouseLeave={() => setIsPausedByInteraction(false)}
      onFocusCapture={() => setIsPausedByInteraction(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPausedByInteraction(false);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          goNext();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        }
      }}
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs font-mono-tabular tracking-widest uppercase text-[#AA0000] dark:text-[#E84848] mb-2">
            Client Endorsements
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#170000] dark:text-[#F7F2F2]">
            Testimonials
          </h2>
        </div>

        {/* Slide Controls */}
        <div className="flex items-center gap-2.5">
          <span
            aria-live="polite"
            className="font-mono-tabular text-xs text-[#6E4A4A] dark:text-[#B09494] pr-2 tracking-wider"
          >
            {currentSlideNumber} / {totalSlidesNumber}
          </span>

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                aria-label={isPlaying ? 'Pause testimonial autoplay' : 'Play testimonial autoplay'}
                className="w-11 h-11 rounded-xl bg-white dark:bg-[#170000] border border-[#690000]/20 dark:border-[#AA0000]/30 hover:border-[#AA0000] text-[#170000] dark:text-[#F7F2F2] hover:text-[#AA0000] dark:hover:text-[#E84848] flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous testimonial"
                className="w-11 h-11 rounded-xl bg-white dark:bg-[#170000] border border-[#690000]/20 dark:border-[#AA0000]/30 hover:border-[#AA0000] text-[#170000] dark:text-[#F7F2F2] hover:text-[#AA0000] dark:hover:text-[#E84848] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next testimonial"
                className="w-11 h-11 rounded-xl bg-white dark:bg-[#170000] border border-[#690000]/20 dark:border-[#AA0000]/30 hover:border-[#AA0000] text-[#170000] dark:text-[#F7F2F2] hover:text-[#AA0000] dark:hover:text-[#E84848] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Horizontal Track Frame */}
      <div
        className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#170000]/95 border border-[#690000]/15 dark:border-[#AA0000]/30 shadow-[0_20px_60px_-24px_rgba(105,0,0,0.18)] dark:shadow-[0_24px_80px_-24px_rgba(0,0,0,0.88)]"
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const startX = touchStartXRef.current;
          const endX = e.changedTouches[0]?.clientX ?? null;
          touchStartXRef.current = null;
          if (startX === null || endX === null) return;
          const delta = endX - startX;
          if (delta <= -45) goNext();
          else if (delta >= 45) goPrev();
        }}
      >
        {/* Subtle Crimson Accent Hairline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-[#AA0000] via-[#690000]/50 to-transparent"
        />

        <div
          className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {visibleTestimonials.map((item, idx) => (
            <article
              key={item.id}
              aria-hidden={idx !== activeIndex}
              className="w-full shrink-0 p-8 sm:p-12 lg:p-14 flex flex-col justify-between gap-10"
            >
              <div className="space-y-6 max-w-4xl">
                <div className="flex items-center justify-between gap-4">
                  <Quote className="w-8 h-8 text-[#AA0000] dark:text-[#E84848]" aria-hidden="true" />
                  {item.projectTitle && (
                    <span className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#6E4A4A] dark:text-[#B09494]">
                      {item.projectTitle}
                    </span>
                  )}
                </div>

                <blockquote className="font-display text-xl sm:text-2xl lg:text-[2rem] font-medium text-[#170000] dark:text-[#F7F2F2] leading-snug tracking-tight">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>

              <footer className="pt-6 border-t border-[#690000]/12 dark:border-[#AA0000]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-display text-base font-semibold text-[#170000] dark:text-[#F7F2F2]">
                    {item.authorName}
                  </p>
                  <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA] mt-0.5">
                    {item.authorRole}
                    {item.company ? ` · ${item.company}` : ''}
                  </p>
                </div>

                <span className="font-mono-tabular text-xs tracking-widest uppercase text-[#AA0000] dark:text-[#E84848]">
                  Client Endorsement
                </span>
              </footer>
            </article>
          ))}
        </div>
      </div>

      {/* Horizontal Step Indicators */}
      {count > 1 && (
        <div className="mt-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Select testimonial slide">
            {visibleTestimonials.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`Show testimonial from ${item.authorName}`}
                  onClick={() => setActiveIndex(idx)}
                  className="h-11 px-1 flex items-center justify-center cursor-pointer group"
                >
                  <span
                    className={`block h-1 rounded-full transition-all duration-300 ${
                      selected
                        ? 'w-10 bg-[#AA0000]'
                        : 'w-5 bg-[#690000]/25 dark:bg-[#AA0000]/30 group-hover:bg-[#AA0000]/60'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#6E4A4A] dark:text-[#B09494] hidden sm:block">
            {isPlaying && !isPausedByInteraction
              ? 'Auto-advancing · Hover or pause to hold'
              : 'Paused'}
          </p>
        </div>
      )}
    </section>
  );
};
