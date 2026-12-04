import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Layers,
  Maximize2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Breadcrumbs } from '../components/Breadcrumbs';
import {
  MetricsChartSkeleton,
  ProjectDetailSkeleton,
} from '../components/ProjectDetailSkeleton';
import { SeoHead } from '../components/SeoHead';
import { usePortfolio } from '../context/PortfolioContext';
import { useTheme } from '../context/ThemeContext';
import { sanitizeImageUrl } from '../lib/urlSafety';
import { PerformanceMetric } from '../types/portfolio';

interface CustomTooltipProps {
  active?: boolean;
  payload?: { payload: PerformanceMetric }[];
}

const MetricsTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white dark:bg-[#170000] border border-[#690000]/25 dark:border-[#AA0000]/40 rounded-xl px-4 py-3 shadow-xl">
      <p className="text-xs text-[#6E4A4A] dark:text-[#B09494] mb-1">{item.label}</p>
      <p className="font-mono-tabular text-lg font-semibold text-[#170000] dark:text-[#F7F2F2]">
        {item.score}
        <span className="text-[#AA0000] dark:text-[#E84848] ml-0.5">{item.unit ?? '%'}</span>
      </p>
    </div>
  );
};

export const ProjectDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isPreviewMode = searchParams.get('preview') === '1';

  const { projects, publishedProjects, isAdmin, loading } = usePortfolio();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeBarIndex, setActiveBarIndex] = useState<number | null>(null);
  const [heroLoaded, setHeroLoaded] = useState(false);
  const [heroError, setHeroError] = useState(false);
  const [slideLoaded, setSlideLoaded] = useState(false);
  const [slideError, setSlideError] = useState(false);
  const [lightboxError, setLightboxError] = useState(false);
  const [thumbLoadedMap, setThumbLoadedMap] = useState<Record<string, boolean>>({});
  const [chartReady, setChartReady] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const project = useMemo(() => {
    const pool = isAdmin && isPreviewMode ? projects : publishedProjects;
    return pool.find((p) => p.slug === slug || p.id === slug) ?? null;
  }, [projects, publishedProjects, isAdmin, isPreviewMode, slug]);

  // Reset carousel & media loading states when navigating between projects
  useEffect(() => {
    setActiveSlide(0);
    setLightboxIndex(null);
    setHeroLoaded(false);
    setHeroError(false);
    setSlideLoaded(false);
    setSlideError(false);
    setLightboxError(false);
    setThumbLoadedMap({});
  }, [slug]);

  useEffect(() => {
    setSlideLoaded(false);
    setSlideError(false);
  }, [activeSlide]);

  useEffect(() => {
    setLightboxError(false);
  }, [lightboxIndex]);

  useEffect(() => {
    if (loading || !project) {
      setChartReady(false);
      return;
    }
    const raf = window.requestAnimationFrame(() => setChartReady(true));
    return () => window.cancelAnimationFrame(raf);
  }, [loading, project]);

  const adjacent = useMemo(() => {
    if (!project) return { prev: null, next: null };
    const idx = publishedProjects.findIndex((p) => p.id === project.id);
    return {
      prev: idx > 0 ? publishedProjects[idx - 1] : null,
      next: idx >= 0 && idx < publishedProjects.length - 1 ? publishedProjects[idx + 1] : null,
    };
  }, [project, publishedProjects]);

  const safeCoverUrl = useMemo(
    () => sanitizeImageUrl(project?.coverImageUrl),
    [project?.coverImageUrl]
  );

  const gallery = useMemo(() => {
    if (!project) return [];
    const items = (project.galleryItems ?? [])
      .map((item) => ({ ...item, url: sanitizeImageUrl(item.url) }))
      .filter((item) => Boolean(item.url));
    if (safeCoverUrl && !items.some((item) => item.url === safeCoverUrl)) {
      items.unshift({ url: safeCoverUrl, caption: project.title });
    }
    return items;
  }, [project, safeCoverUrl]);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (gallery.length <= 1) return;
      const wrapped = (nextIdx + gallery.length) % gallery.length;
      setSlideDirection(wrapped >= activeSlide ? 1 : -1);
      setActiveSlide(wrapped);
    },
    [gallery.length, activeSlide]
  );

  const goPrev = useCallback(() => {
    if (gallery.length <= 1) return;
    setSlideDirection(-1);
    setActiveSlide((prev) => (prev - 1 + gallery.length) % gallery.length);
  }, [gallery.length]);

  const goNext = useCallback(() => {
    if (gallery.length <= 1) return;
    setSlideDirection(1);
    setActiveSlide((prev) => (prev + 1) % gallery.length);
  }, [gallery.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % gallery.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) => (i === null ? null : (i - 1 + gallery.length) % gallery.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, gallery.length]);

  if (loading) {
    return <ProjectDetailSkeleton />;
  }

  if (!project) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-28 text-center space-y-6">
        <SeoHead noIndex title="Project Not Found" />
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#170000] dark:text-[#F7F2F2]">
          Case study unavailable
        </h1>
        <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA]">
          The project you are looking for is currently unavailable or may have been moved.
        </p>
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#690000] hover:bg-[#AA0000] text-white text-sm font-medium rounded-lg transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Selected Projects</span>
        </Link>
      </main>
    );
  }

  const narrativeSections = [
    { label: 'Overview', content: project.overview },
    { label: 'Objectives', content: project.objectives },
    { label: 'Creative Direction', content: project.creativeDirection },
    { label: 'Design Strategy', content: project.designStrategy },
    { label: 'Logo Presentation', content: project.logoNotes },
    { label: 'Typography', content: project.typographyNotes },
    { label: 'Brand Applications', content: project.brandApplications },
  ].filter((sec) => Boolean(sec.content && sec.content.trim().length > 0));

  const metricsData = project.performanceMetrics ?? [];
  const safeActiveSlide = gallery.length > 0 ? Math.min(activeSlide, gallery.length - 1) : 0;
  const currentImage = gallery[safeActiveSlide];

  const chartGridColor = isDark ? 'rgba(170, 0, 0, 0.22)' : 'rgba(105, 0, 0, 0.14)';
  const chartTickColor = isDark ? '#C5AAAA' : '#4D2D2D';
  const chartAxisColor = isDark ? 'rgba(170, 0, 0, 0.35)' : 'rgba(105, 0, 0, 0.24)';
  const chartCursorFill = isDark ? 'rgba(170, 0, 0, 0.08)' : 'rgba(105, 0, 0, 0.05)';

  return (
    <main className="max-w-6xl mx-auto px-6 py-12 sm:py-20">
      <SeoHead
        pageKey="project-detail"
        ogType="article"
        noIndex={project.status === 'draft'}
        title={project.title}
        description={project.shortDescription}
        image={safeCoverUrl}
        imageAlt={`${project.title} — ${project.categoryName} cover showcase`}
        project={project}
      />

      {/* Preview banner for admin drafting */}
      {project.status === 'draft' && (
        <div className="mb-8 px-4 py-3 rounded-lg bg-[#690000]/12 dark:bg-[#690000]/30 border border-[#AA0000]/45 text-sm text-[#170000] dark:text-[#F7F2F2] flex items-center justify-between gap-4">
          <span>Draft Preview — Visible only to signed-in studio administrators.</span>
          <Link
            to="/admin"
            className="text-xs font-semibold underline text-[#AA0000] dark:text-[#E84848]"
          >
            Return to Studio Admin
          </Link>
        </div>
      )}

      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Selected Projects', to: '/projects' },
          { label: project.title },
        ]}
        className="mb-4"
      />

      <div className="mb-8">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#6E4A4A] dark:text-[#B09494] hover:text-[#690000] dark:hover:text-[#F7F2F2] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Selected Projects</span>
        </Link>
      </div>

      {/* Header */}
      <header className="space-y-6 mb-12">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E4A4A] dark:text-[#B09494]">
          <span className="text-[#AA0000] dark:text-[#E84848] font-medium">
            {project.categoryName}
          </span>
          <span aria-hidden="true">&middot;</span>
          <span className="font-mono-tabular">{project.year}</span>
          {project.client && (
            <>
              <span aria-hidden="true">&middot;</span>
              <span>Client: {project.client}</span>
            </>
          )}
        </div>

        <h1
          className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#170000] dark:text-[#F7F2F2] leading-[1.08]"
          style={{ textWrap: 'balance' }}
        >
          {project.title}
        </h1>

        <p className="text-lg text-[#4D2D2D] dark:text-[#C5AAAA] leading-relaxed max-w-3xl">
          {project.shortDescription}
        </p>
      </header>

      {/* Hero Cover Image */}
      {safeCoverUrl && (
        <div className="relative mb-16 rounded-2xl overflow-hidden bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 min-h-[260px] sm:min-h-[380px]">
          {!heroLoaded && !heroError && (
            <div
              aria-hidden="true"
              className="absolute inset-0 skeleton-shimmer"
            />
          )}
          {heroError ? (
            <div className="w-full min-h-[260px] sm:min-h-[380px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F3EAEA] to-[#FAF6F6] dark:from-[#240202] dark:to-[#170000]">
              <Layers className="w-10 h-10 text-[#AA0000] dark:text-[#E84848] mb-3" />
              <p className="font-display text-lg font-medium text-[#170000] dark:text-[#F7F2F2]">
                {project.title}
              </p>
              <p className="text-xs text-[#6E4A4A] dark:text-[#B09494] mt-1">
                Cover visual unavailable
              </p>
            </div>
          ) : (
            <img
              src={safeCoverUrl}
              alt={`${project.title} — ${project.categoryName} cover showcase`}
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={() => setHeroLoaded(true)}
              onError={() => {
                setHeroError(true);
                setHeroLoaded(true);
              }}
              className={`w-full max-h-[75vh] object-cover transition-opacity duration-500 ${
                heroLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>
      )}

      {/* Dynamic Case Study Narrative Sections */}
      {narrativeSections.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14 py-12 border-t border-[#690000]/15 dark:border-[#AA0000]/25">
          {narrativeSections.map((sec) => (
            <div key={sec.label} className="space-y-3">
              <h2 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                {sec.label}
              </h2>
              <p className="text-base text-[#4D2D2D] dark:text-[#DCC8C8] leading-relaxed whitespace-pre-line">
                {sec.content}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Recharts Project Performance & Impact Metrics */}
      <section className="py-12 border-t border-[#690000]/15 dark:border-[#AA0000]/25 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848] inline-flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              <span>Performance &amp; Impact Metrics</span>
            </h2>
            <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA]">
              Measured outcomes and brand performance benchmarks recorded for this engagement.
            </p>
          </div>
          {isAdmin && (
            <Link
              to="/admin"
              className="text-xs font-medium text-[#6E4A4A] dark:text-[#B09494] hover:text-[#690000] dark:hover:text-[#F7F2F2] underline whitespace-nowrap"
            >
              Manage metrics in Studio Admin
            </Link>
          )}
        </div>

        {metricsData.length > 0 ? (
          !chartReady ? (
            <MetricsChartSkeleton />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-2xl p-6 sm:p-8">
              <div className="lg:col-span-8 h-[300px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={metricsData}
                    margin={{ top: 12, right: 12, left: -12, bottom: 4 }}
                    onMouseLeave={() => setActiveBarIndex(null)}
                  >
                    <CartesianGrid
                      stroke={chartGridColor}
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: chartTickColor, fontSize: 12 }}
                      axisLine={{ stroke: chartAxisColor }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: chartTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<MetricsTooltip />}
                      cursor={{ fill: chartCursorFill }}
                    />
                    <Bar
                      dataKey="score"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={56}
                      onMouseEnter={(_, idx) => setActiveBarIndex(idx)}
                    >
                      {metricsData.map((entry, idx) => (
                        <Cell
                          key={`${entry.label}-${idx}`}
                          fill={
                            activeBarIndex === null || activeBarIndex === idx
                              ? '#AA0000'
                              : 'rgba(105, 0, 0, 0.45)'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-4 divide-y divide-[#690000]/12 dark:divide-[#AA0000]/20 border-t lg:border-t-0 lg:border-l border-[#690000]/15 dark:border-[#AA0000]/25 lg:pl-8 pt-4 lg:pt-0">
                {metricsData.map((metric, idx) => (
                  <div
                    key={`${metric.label}-${idx}`}
                    onMouseEnter={() => setActiveBarIndex(idx)}
                    onMouseLeave={() => setActiveBarIndex(null)}
                    className="py-3.5 flex items-baseline justify-between gap-4 transition-colors"
                  >
                    <span className="text-sm text-[#4D2D2D] dark:text-[#DCC8C8]">
                      {metric.label}
                    </span>
                    <span className="font-mono-tabular text-xl font-semibold text-[#170000] dark:text-[#F7F2F2]">
                      {metric.score}
                      <span className="text-xs text-[#AA0000] dark:text-[#E84848] ml-0.5">
                        {metric.unit ?? '%'}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : (
          <div className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-2xl p-8 text-center">
            <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA]">
              Performance metrics are not available for this case study.
            </p>
          </div>
        )}
      </section>

      {/* Colour Palette Swatches (if defined) */}
      {project.colorPalette && project.colorPalette.length > 0 && (
        <section className="py-12 border-t border-[#690000]/15 dark:border-[#AA0000]/25">
          <h2 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848] mb-6">
            Colour Palette
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {project.colorPalette.map((entry, idx) => {
              const hexMatch = entry.match(/#(?:[0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{3})\b/);
              const hex = hexMatch ? hexMatch[0] : '#690000';
              return (
                <div
                  key={`${entry}-${idx}`}
                  className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-xl overflow-hidden"
                >
                  <div className="h-20 w-full" style={{ backgroundColor: hex }} />
                  <div className="p-3">
                    <p className="text-xs font-mono-tabular text-[#170000] dark:text-[#F7F2F2] truncate">
                      {entry}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive High-Resolution Image Gallery Carousel */}
      {gallery.length > 0 && currentImage && (
        <section
          aria-label="Project image gallery carousel"
          className="py-12 border-t border-[#690000]/15 dark:border-[#AA0000]/25 space-y-6"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
              Project Gallery &amp; Applications
            </h2>
            <div className="flex items-center gap-3">
              <span className="font-mono-tabular text-xs text-[#6E4A4A] dark:text-[#B09494]">
                {String(safeActiveSlide + 1).padStart(2, '0')} /{' '}
                {String(gallery.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex(safeActiveSlide)}
                aria-label="View current image fullscreen"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#170000] hover:border-[#AA0000] border border-[#690000]/20 dark:border-[#AA0000]/30 rounded-lg text-xs text-[#170000] dark:text-[#F7F2F2] transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#AA0000] dark:text-[#E84848]" />
                <span>Fullscreen</span>
              </button>
            </div>
          </div>

          {/* Main Carousel Viewport */}
          <div
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') goPrev();
              if (e.key === 'ArrowRight') goNext();
            }}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
              if (Math.abs(delta) > 45) {
                if (delta < 0) goNext();
                else goPrev();
              }
              touchStartX.current = null;
            }}
            className="relative bg-white dark:bg-[#170000] border border-[#690000]/20 dark:border-[#AA0000]/30 rounded-2xl overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#AA0000]"
          >
            <div className="relative aspect-[16/10] w-full bg-[#F3EAEA] dark:bg-[#0D0000] overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${currentImage.url}-${safeActiveSlide}`}
                  initial={{ opacity: 0, x: slideDirection * 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: slideDirection * -24 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full h-full"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(safeActiveSlide)}
                    aria-label="Open high-resolution lightbox"
                    className="relative w-full h-full block cursor-zoom-in"
                  >
                    {!slideLoaded && !slideError && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 skeleton-shimmer"
                      />
                    )}
                    {slideError ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F3EAEA] to-[#FAF6F6] dark:from-[#240202] dark:to-[#170000]">
                        <Layers className="w-8 h-8 text-[#AA0000] dark:text-[#E84848] mb-2" />
                        <p className="text-xs text-[#6E4A4A] dark:text-[#B09494]">
                          {currentImage.caption || `${project.title} — Plate ${safeActiveSlide + 1}`}
                        </p>
                      </div>
                    ) : (
                      <img
                        src={currentImage.url}
                        alt={currentImage.caption || `${project.title} — Plate ${safeActiveSlide + 1}`}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onLoad={() => setSlideLoaded(true)}
                        onError={() => {
                          setSlideError(true);
                          setSlideLoaded(true);
                        }}
                        className={`w-full h-full object-cover transition-opacity duration-300 ${
                          slideLoaded ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    )}
                  </button>
                </motion.div>
              </AnimatePresence>

              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous gallery image"
                    className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#170000]/85 hover:bg-[#AA0000] border border-[#AA0000]/40 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next gallery image"
                    className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#170000]/85 hover:bg-[#AA0000] border border-[#AA0000]/40 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Caption & Progress Bar */}
            <div className="px-6 py-4 bg-white dark:bg-[#170000] border-t border-[#690000]/12 dark:border-[#AA0000]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[#4D2D2D] dark:text-[#DCC8C8]">
                {currentImage.caption || `${project.title} — Plate ${safeActiveSlide + 1}`}
              </p>
              {gallery.length > 1 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  {gallery.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={`Go to image ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === safeActiveSlide
                          ? 'w-7 bg-[#AA0000]'
                          : 'w-2.5 bg-[#690000]/25 dark:bg-[#AA0000]/30 hover:bg-[#AA0000]/60'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Thumbnail Strip */}
          {gallery.length > 1 && (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-3">
              {gallery.map((item, idx) => {
                const thumbKey = `${item.url}-${idx}`;
                const thumbReady = Boolean(thumbLoadedMap[thumbKey]);
                return (
                  <button
                    key={`${item.url}-thumb-${idx}`}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`Select image ${idx + 1}`}
                    className={`relative aspect-[4/3] rounded-xl overflow-hidden border bg-white dark:bg-[#170000] transition-all cursor-pointer ${
                      idx === safeActiveSlide
                        ? 'border-[#AA0000] ring-2 ring-[#AA0000]/40'
                        : 'border-[#690000]/15 dark:border-[#AA0000]/25 opacity-65 hover:opacity-100'
                    }`}
                  >
                    {!thumbReady && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 skeleton-shimmer"
                      />
                    )}
                    <img
                      src={item.url}
                      alt={item.caption || `${project.title} thumbnail ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onLoad={() =>
                        setThumbLoadedMap((prev) => ({ ...prev, [thumbKey]: true }))
                      }
                      onError={() =>
                        setThumbLoadedMap((prev) => ({ ...prev, [thumbKey]: true }))
                      }
                      className={`w-full h-full object-cover transition-opacity duration-300 ${
                        thumbReady ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Next / Previous Navigation */}
      {(adjacent.prev || adjacent.next) && (
        <nav
          aria-label="Adjacent projects"
          className="mt-12 pt-10 border-t border-[#690000]/15 dark:border-[#AA0000]/25 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-6"
        >
          {adjacent.prev ? (
            <Link
              to={`/projects/${adjacent.prev.slug}`}
              className="group flex items-center gap-3 text-left min-w-0 sm:max-w-[46%]"
            >
              <ArrowLeft className="w-5 h-5 shrink-0 text-[#6E4A4A] dark:text-[#B09494] group-hover:text-[#AA0000] dark:group-hover:text-[#E84848] transition-colors" />
              <div className="min-w-0">
                <p className="text-xs text-[#6E4A4A] dark:text-[#B09494]">Previous Project</p>
                <p className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2] group-hover:text-[#690000] dark:group-hover:text-white break-words">
                  {adjacent.prev.title}
                </p>
              </div>
            </Link>
          ) : (
            <div className="hidden sm:block" />
          )}

          {adjacent.next && (
            <Link
              to={`/projects/${adjacent.next.slug}`}
              className="group flex items-center justify-end gap-3 text-right min-w-0 sm:max-w-[46%] sm:ml-auto"
            >
              <div className="min-w-0">
                <p className="text-xs text-[#6E4A4A] dark:text-[#B09494]">Next Project</p>
                <p className="font-display text-lg font-semibold text-[#170000] dark:text-[#F7F2F2] group-hover:text-[#690000] dark:group-hover:text-white break-words">
                  {adjacent.next.title}
                </p>
              </div>
              <ArrowRight className="w-5 h-5 shrink-0 text-[#6E4A4A] dark:text-[#B09494] group-hover:text-[#AA0000] dark:group-hover:text-[#E84848] transition-colors" />
            </Link>
          )}
        </nav>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxIndex !== null && gallery[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image lightbox"
          className="fixed inset-0 z-50 bg-[#0D0000]/95 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close lightbox"
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-[#170000] hover:bg-[#AA0000] border border-[#AA0000]/40 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex - 1 + gallery.length) % gallery.length);
                }}
                className="absolute left-4 sm:left-8 w-11 h-11 rounded-full bg-[#170000] hover:bg-[#AA0000] border border-[#AA0000]/40 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % gallery.length);
                }}
                className="absolute right-4 sm:right-8 w-11 h-11 rounded-full bg-[#170000] hover:bg-[#AA0000] border border-[#AA0000]/40 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="max-w-5xl w-full flex flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxError ? (
              <div className="w-full max-w-lg aspect-[16/10] rounded-lg bg-[#170000] border border-[#AA0000]/30 flex flex-col items-center justify-center p-8 text-center">
                <Layers className="w-10 h-10 text-[#E84848] mb-3" />
                <p className="text-sm text-[#DCC8C8]">Image unavailable</p>
              </div>
            ) : (
              <img
                src={gallery[lightboxIndex].url}
                alt={gallery[lightboxIndex].caption || `${project.title} — ${project.categoryName}`}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setLightboxError(true)}
                className="max-h-[80vh] w-auto object-contain rounded-lg"
              />
            )}
            {gallery[lightboxIndex].caption && (
              <p className="text-sm text-[#DCC8C8] text-center">
                {gallery[lightboxIndex].caption}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
