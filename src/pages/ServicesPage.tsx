import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  Film,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SeoHead } from '../components/SeoHead';
import { usePortfolio } from '../context/PortfolioContext';
import { sanitizeImageUrl } from '../lib/urlSafety';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Compass,
  Layers,
  Sparkles,
  Globe,
  LayoutGrid,
  BookOpen,
  Image: ImageIcon,
  Film,
};

export const ServicesPage: React.FC = () => {
  const { visibleServices } = usePortfolio();

  return (
    <main className="max-w-7xl mx-auto px-6 py-16 sm:py-24">
      <SeoHead
        pageKey="services"
        title="Services"
        description="Brand identity design, graphic design, advertising campaigns, web & UI/UX design, print production, and motion graphics."
      />

      <Breadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Services' }]}
        className="mb-6"
      />

      <header className="max-w-3xl space-y-4 mb-16">
        <p className="text-xs font-mono-tabular tracking-widest uppercase text-[#AA0000] dark:text-[#E84848]">
          02 &middot; Capabilities
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#170000] dark:text-[#F7F2F2]">
          Services
        </h1>
        <p className="text-base text-[#4D2D2D] dark:text-[#C5AAAA] leading-relaxed">
          Focused creative disciplines built to shape distinctive brand identities, tactile print media, and refined digital experiences.
        </p>
      </header>

      {visibleServices.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 rounded-2xl px-6">
          <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA]">
            Bespoke creative services are available upon enquiry. Reach out via our Contact page to discuss your project requirements.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleServices.map((srv, idx) => {
            const Icon = ICON_MAP[srv.iconName ?? 'Layers'] ?? Layers;
            return (
              <article
                key={srv.id}
                className="bg-white dark:bg-[#170000] border border-[#690000]/15 dark:border-[#AA0000]/25 hover:border-[#AA0000] dark:hover:border-[#AA0000] rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-6 shadow-sm dark:shadow-none transition-colors duration-200"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono-tabular text-xs font-medium text-[#AA0000] dark:text-[#E84848]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <Icon className="w-5 h-5 text-[#6E4A4A] dark:text-[#B09494]" />
                  </div>

                  {(() => {
                    const safeServiceImage = sanitizeImageUrl(srv.imageUrl);
                    return safeServiceImage ? (
                      <div className="aspect-[16/9] rounded-xl overflow-hidden bg-[#F3EAEA] dark:bg-[#240202]">
                        <img
                          src={safeServiceImage}
                          alt={`${srv.title} — Twinstamedia service showcase`}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : null;
                  })()}

                  <h2 className="font-display text-2xl font-semibold tracking-tight text-[#170000] dark:text-[#F7F2F2]">
                    {srv.title}
                  </h2>

                  <p className="text-sm sm:text-base text-[#4D2D2D] dark:text-[#C5AAAA] leading-relaxed">
                    {srv.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#690000]/12 dark:border-[#AA0000]/20">
                  <Link
                    to={`/contact?service=${encodeURIComponent(srv.title)}`}
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#690000] dark:text-[#F7F2F2] hover:text-[#AA0000] dark:hover:text-[#E84848] transition-colors"
                  >
                    <span>Enquire about this service</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};
