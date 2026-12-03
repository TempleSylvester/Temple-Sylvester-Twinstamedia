import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { BrandMark } from './BrandMark';

const DARK_HERO_VIDEO =
  '/assets/aistudio/Gaming_mouse_exploded-view_anima__52b9885c_d984cf9e.mp4';
const LIGHT_HERO_VIDEO =
  '/assets/aistudio/Dark_to_light_video_transformation_ce01057c_368799cc.mp4';

interface LandingIntroProps {
  onEnterPortfolio: () => void;
}

export const LandingIntro: React.FC<LandingIntroProps> = ({ onEnterPortfolio }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [darkError, setDarkError] = useState(false);
  const [lightError, setLightError] = useState(false);
  const [hasThemeToggled, setHasThemeToggled] = useState(false);

  const initialDarkRef = useRef(isDark);
  const darkVideoRef = useRef<HTMLVideoElement | null>(null);
  const lightVideoRef = useRef<HTMLVideoElement | null>(null);

  const triggerPlay = useCallback((videoEl: HTMLVideoElement | null) => {
    if (!videoEl || !videoEl.paused) return;
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Ignore autoplay promise rejections if browser blocks playback momentarily
      });
    }
  }, []);

  // Track theme switches after initial render so startup has zero transition delay
  useEffect(() => {
    if (isDark !== initialDarkRef.current) {
      setHasThemeToggled(true);
    }
  }, [isDark]);

  // Start playback synchronously on mount/theme switch with zero startup pause
  useLayoutEffect(() => {
    const activeVideo = isDark ? darkVideoRef.current : lightVideoRef.current;
    const inactiveVideo = isDark ? lightVideoRef.current : darkVideoRef.current;

    triggerPlay(activeVideo);

    if (!inactiveVideo) return;

    if (!hasThemeToggled) {
      inactiveVideo.pause();
      return;
    }

    const pauseTimer = window.setTimeout(() => {
      inactiveVideo.pause();
    }, 180);

    return () => window.clearTimeout(pauseTimer);
  }, [isDark, hasThemeToggled, triggerPlay]);

  const activeHasError = isDark ? darkError : lightError;
  const activeTransition = hasThemeToggled
    ? 'opacity-100 visible transition-opacity duration-200 ease-out'
    : 'opacity-100 visible';
  const inactiveTransition = hasThemeToggled
    ? 'opacity-0 invisible transition-[opacity,visibility] duration-150 ease-out'
    : 'opacity-0 invisible';

  return (
    <section
      aria-label="Studio hero showcase"
      className="relative min-h-[calc(100dvh-4rem)] w-full flex flex-col items-center justify-center px-4 sm:px-6 py-6 sm:py-8 overflow-hidden"
    >
      {/* Full-hero adaptive ambient backing uniting Light (#FAF6F6) & Dark (#0D0000 / #170000) themes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        {/* Dark Mode ambient halo */}
        <div
          className="absolute inset-0 opacity-0 dark:opacity-100"
          style={{
            background:
              'radial-gradient(ellipse 74% 66% at 50% 48%, rgba(170, 0, 0, 0.2) 0%, rgba(105, 0, 0, 0.14) 36%, rgba(23, 0, 0, 0.5) 68%, rgba(13, 0, 0, 0) 94%)',
          }}
        />
        {/* Light Mode soft off-white & neutral ambient aura matching the Light hero video */}
        <div
          className="absolute inset-0 opacity-100 dark:opacity-0"
          style={{
            background:
              'radial-gradient(ellipse 72% 64% at 50% 48%, rgba(235, 232, 226, 0.45) 0%, rgba(245, 241, 238, 0.25) 45%, rgba(250, 246, 246, 0) 80%)',
          }}
        />
      </div>

      {/* Top editorial brand signature */}
      <div className="relative z-10 max-w-7xl w-full mx-auto flex items-center justify-between mb-3 sm:mb-5 px-1">
        <BrandMark size="sm" />
      </div>

      {/* Borderless Non-Interactive 16:9 Video Stage with Theme-Exclusive Assets & Instant Playback */}
      <div className="relative flex-1 w-full max-w-6xl mx-auto flex items-center justify-center">
        <div className="relative w-full aspect-video max-h-[75dvh]">
          {/* Feathered Video Layer preserving original 16:9 proportions, quality, and theme exclusivity */}
          <div className="relative w-full h-full hero-video-feather-mask">
            {/* Dark Mode Exclusive Hero Video */}
            {!darkError && (
              <video
                ref={darkVideoRef}
                src={DARK_HERO_VIDEO}
                autoPlay={isDark}
                loop
                muted
                playsInline
                preload={isDark || hasThemeToggled ? 'auto' : 'none'}
                onLoadedData={() => isDark && triggerPlay(darkVideoRef.current)}
                onCanPlay={() => isDark && triggerPlay(darkVideoRef.current)}
                aria-hidden="true"
                tabIndex={-1}
                disablePictureInPicture
                onError={() => setDarkError(true)}
                className={`absolute inset-0 w-full h-full object-contain pointer-events-none select-none block ${
                  isDark ? activeTransition : inactiveTransition
                }`}
              />
            )}

            {/* Light Mode Exclusive Hero Video */}
            {!lightError && (
              <video
                ref={lightVideoRef}
                src={LIGHT_HERO_VIDEO}
                autoPlay={!isDark}
                loop
                muted
                playsInline
                preload={!isDark || hasThemeToggled ? 'auto' : 'none'}
                onLoadedData={() => !isDark && triggerPlay(lightVideoRef.current)}
                onCanPlay={() => !isDark && triggerPlay(lightVideoRef.current)}
                aria-hidden="true"
                tabIndex={-1}
                disablePictureInPicture
                onError={() => setLightError(true)}
                className={`absolute inset-0 w-full h-full object-contain pointer-events-none select-none block ${
                  !isDark ? activeTransition : inactiveTransition
                }`}
              />
            )}

            {activeHasError && (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                <BrandMark size="md" className="mb-4 justify-center text-left" />
                <p className="text-sm text-[#4D2D2D] dark:text-[#DCC8C8]">
                  Brand identity systems, visual culture, and tactile design architecture.
                </p>
              </div>
            )}
          </div>

          {/* Dark Mode Adaptive Edge-Fading Overlays (#0D0000 / #170000 / #690000) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 opacity-0 dark:opacity-100"
          >
            {/* Radial vignette blending outer video halo into deep near-black crimson */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 51% 51% at 50% 50%, rgba(13, 0, 0, 0) 52%, rgba(23, 0, 0, 0.34) 68%, rgba(13, 0, 0, 0.82) 84%, #0D0000 96%)',
              }}
            />
            {/* Top, bottom, and lateral edge dissolves */}
            <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0D0000] via-[#0D0000]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0D0000] via-[#0D0000]/55 to-transparent" />
            <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#0D0000] via-[#0D0000]/45 to-transparent" />
            <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#0D0000] via-[#0D0000]/45 to-transparent" />
          </div>

          {/* Light Mode Adaptive Edge-Fading Overlays (Off-white studio blend into #FAF6F6) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 opacity-100 dark:opacity-0"
          >
            {/* Subtle neutral off-white bridge connecting video studio tone (#ECEAE4) with alabaster canvas */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 52% 52% at 50% 50%, rgba(236, 234, 228, 0) 48%, rgba(236, 234, 228, 0.24) 64%, rgba(250, 246, 246, 0) 84%)',
              }}
            />
            {/* Smooth white / off-white vignette melting outer corners & rim seamlessly into #FAF6F6 */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 51% 51% at 50% 50%, rgba(250, 246, 246, 0) 50%, rgba(246, 243, 240, 0.34) 65%, rgba(250, 246, 246, 0.8) 79%, rgba(250, 246, 246, 0.96) 90%, #FAF6F6 97%)',
              }}
            />
            {/* Multi-directional perimeter fades eliminating any rectangular silhouette */}
            <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#FAF6F6] via-[#FAF6F6]/60 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#FAF6F6] via-[#FAF6F6]/65 to-transparent" />
            <div className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-[#FAF6F6] via-[#FAF6F6]/55 to-transparent" />
            <div className="absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-[#FAF6F6] via-[#FAF6F6]/55 to-transparent" />
          </div>
        </div>
      </div>

      {/* Subtle scroll action below the blended video stage */}
      <div className="relative z-10 mt-4 h-11 flex items-center justify-center">
        <button
          type="button"
          onClick={onEnterPortfolio}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium text-[#4D2D2D] dark:text-[#C5AAAA] hover:text-[#690000] dark:hover:text-[#F7F2F2] hover:bg-[#690000]/8 dark:hover:bg-[#690000]/25 transition-colors cursor-pointer"
        >
          <span>Explore navigation</span>
          <ArrowDown className="w-3.5 h-3.5 text-[#AA0000] dark:text-[#E84848]" />
        </button>
      </div>
    </section>
  );
};
