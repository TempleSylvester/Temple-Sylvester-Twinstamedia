import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { usePortfolio } from '../context/PortfolioContext';
import { BrandMark } from './BrandMark';

export const NavigationHub: React.FC = () => {
  const { homeContent } = usePortfolio();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.nav-hub-row', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const items = [
    {
      num: '01',
      title: 'Selected Projects',
      desc: homeContent.navSelectedDesc || 'Explore my creative work.',
      to: '/projects',
    },
    {
      num: '02',
      title: 'Services',
      desc: homeContent.navServicesDesc || 'What I do and how I help.',
      to: '/services',
    },
    {
      num: '03',
      title: 'About Me',
      desc: homeContent.navAboutDesc || 'My background and approach.',
      to: '/about',
    },
    {
      num: '04',
      title: 'Contact',
      desc: homeContent.navContactDesc || "Let's work together.",
      to: '/contact',
    },
  ];

  return (
    <section
      id="navigation-hub"
      ref={containerRef}
      className="max-w-7xl mx-auto px-6 py-20 sm:py-28 border-t border-[#690000]/15 dark:border-[#AA0000]/25"
    >
      {/* Featured Brand Identity Lockup */}
      <div className="mb-10">
        <BrandMark size="lg" />
      </div>

      {/* Editorial Studio Headline + Intro */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-16">
        <div className="lg:col-span-7">
          <p className="text-xs font-mono-tabular tracking-widest uppercase text-[#AA0000] dark:text-[#E84848] mb-4">
            Studio Index
          </p>
          <h1
            className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight text-[#170000] dark:text-[#F7F2F2] leading-[1.08]"
            style={{ textWrap: 'balance' }}
          >
            {homeContent.headline}
          </h1>
        </div>
        <div className="lg:col-span-5 flex items-end">
          <p className="text-base text-[#4D2D2D] dark:text-[#C5AAAA] leading-relaxed max-w-prose">
            {homeContent.introduction}
          </p>
        </div>
      </div>

      {/* Four Primary Interactive Navigation Rows */}
      <nav
        aria-label="Main portfolio directory"
        className="divide-y divide-[#690000]/15 dark:divide-[#AA0000]/25 border-y border-[#690000]/15 dark:border-[#AA0000]/25"
      >
        {items.map((item) => (
          <Link
            key={item.num}
            to={item.to}
            className="nav-hub-row group py-7 sm:py-9 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-200 hover:bg-[#690000]/[0.04] dark:hover:bg-[#690000]/15 px-2 sm:px-4 -mx-2 sm:-mx-4 rounded-lg"
          >
            <div className="flex items-baseline gap-5 sm:gap-8">
              <span className="font-mono-tabular text-sm sm:text-base font-medium text-[#AA0000] dark:text-[#E84848] group-hover:translate-x-1 transition-transform duration-200">
                {item.num}
              </span>
              <div>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#170000] dark:text-[#F7F2F2] group-hover:text-[#690000] dark:group-hover:text-white transition-colors">
                  {item.title}
                </h2>
                <p className="text-sm sm:text-base text-[#6E4A4A] dark:text-[#B09494] mt-1 group-hover:text-[#4D2D2D] dark:group-hover:text-[#DCC8C8] transition-colors">
                  {item.desc}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              <span className="text-xs font-medium tracking-wider uppercase text-[#6E4A4A] dark:text-[#B09494] group-hover:text-[#690000] dark:group-hover:text-[#F7F2F2] transition-colors">
                Open
              </span>
              <span className="w-11 h-11 rounded-full border border-[#690000]/25 dark:border-[#AA0000]/35 group-hover:border-[#AA0000] group-hover:bg-[#AA0000] flex items-center justify-center transition-all duration-200">
                <ArrowUpRight className="w-5 h-5 text-[#170000] dark:text-[#F7F2F2] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
              </span>
            </div>
          </Link>
        ))}
      </nav>
    </section>
  );
};
