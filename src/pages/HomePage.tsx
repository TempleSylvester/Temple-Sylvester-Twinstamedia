import React, { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { LandingIntro } from '../components/LandingIntro';
import { NavigationHub } from '../components/NavigationHub';
import { ProjectCard } from '../components/ProjectCard';
import { SeoHead } from '../components/SeoHead';
import { TestimonialsCarousel } from '../components/TestimonialsCarousel';
import { usePortfolio } from '../context/PortfolioContext';

export const HomePage: React.FC = () => {
  const { featuredProjects, publishedProjects } = usePortfolio();

  const showcaseProjects =
    featuredProjects.length > 0 ? featuredProjects.slice(0, 3) : publishedProjects.slice(0, 3);

  const handleEnterPortfolio = useCallback(async () => {
    const target = document.getElementById('navigation-hub');
    if (!target) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      target.scrollIntoView({ behavior: 'auto' });
      return;
    }

    const [{ default: gsap }, { ScrollToPlugin }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollToPlugin'),
    ]);
    gsap.registerPlugin(ScrollToPlugin);
    gsap.to(window, {
      duration: 0.9,
      scrollTo: { y: target, offsetY: 64 },
      ease: 'power3.inOut',
    });
  }, []);

  return (
    <main>
      <SeoHead pageKey="home" />
      <LandingIntro onEnterPortfolio={handleEnterPortfolio} />

      <NavigationHub />

      {showcaseProjects.length > 0 && (
        <section
          aria-label="Featured projects"
          className="max-w-7xl mx-auto px-6 pb-24 pt-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-mono-tabular tracking-widest uppercase text-[#AA0000] dark:text-[#E84848] mb-2">
                Featured Case Studies
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#170000] dark:text-[#F7F2F2]">
                Selected Highlights
              </h2>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#170000] dark:text-[#F7F2F2] hover:text-[#AA0000] dark:hover:text-[#E84848] transition-colors whitespace-nowrap shrink-0"
            >
              <span>View all projects</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div
            className={`grid gap-6 ${
              showcaseProjects.length === 1
                ? 'grid-cols-1 max-w-2xl'
                : showcaseProjects.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {showcaseProjects.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                className={
                  index === 0 && showcaseProjects.length === 3 ? 'md:col-span-2 lg:col-span-1' : ''
                }
              />
            ))}
          </div>
        </section>
      )}

      <TestimonialsCarousel />
    </main>
  );
};
