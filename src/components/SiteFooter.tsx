import React from 'react';
import { Link } from 'react-router-dom';
import { usePortfolio } from '../context/PortfolioContext';
import { sanitizeHref } from '../lib/urlSafety';
import { BrandMark } from './BrandMark';

export const SiteFooter: React.FC = () => {
  const { homeContent, contactContent, settingsContent } = usePortfolio();
  const brand = settingsContent.brandName || homeContent.brandName || 'Temple Sylvester';
  const studio = settingsContent.studioName || homeContent.studioName || 'Twinstamedia';
  const year = new Date().getFullYear();

  const socialItems = [
    contactContent.linkedin ? { label: 'LinkedIn', href: sanitizeHref(contactContent.linkedin) } : null,
    contactContent.behance ? { label: 'Behance', href: sanitizeHref(contactContent.behance) } : null,
    contactContent.instagram ? { label: 'Instagram', href: sanitizeHref(contactContent.instagram) } : null,
    ...(contactContent.otherLinks ?? []).map((l) => ({ label: l.label, href: sanitizeHref(l.url) })),
  ].filter((item): item is { label: string; href: string } => Boolean(item && item.href));

  return (
    <footer className="border-t border-[#690000]/15 dark:border-[#AA0000]/25 bg-[#F3EAEA]/90 dark:bg-[#170000]/95 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="space-y-3 max-w-md">
          <BrandMark size="md" />
          <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA] leading-relaxed">
            {homeContent.footerText}
          </p>
          <p className="text-xs text-[#6E4A4A] dark:text-[#B09494]">
            &copy; {year} {brand} &middot; {studio}. All rights reserved.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-sm text-[#4D2D2D] dark:text-[#C5AAAA]">
          <Link to="/projects" className="hover:text-[#AA0000] dark:hover:text-[#F7F2F2] transition-colors">
            Selected Projects
          </Link>
          <Link to="/services" className="hover:text-[#AA0000] dark:hover:text-[#F7F2F2] transition-colors">
            Services
          </Link>
          <Link to="/about" className="hover:text-[#AA0000] dark:hover:text-[#F7F2F2] transition-colors">
            About Me
          </Link>
          <Link to="/contact" className="hover:text-[#AA0000] dark:hover:text-[#F7F2F2] transition-colors">
            Contact
          </Link>
          {socialItems.map((s, idx) => (
            <a
              key={`${s.label}-${idx}`}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#AA0000] dark:hover:text-[#E84848] transition-colors"
            >
              {s.label}
            </a>
          ))}
          <Link
            to="/admin"
            className="text-xs text-[#6E4A4A] dark:text-[#B09494] hover:text-[#690000] dark:hover:text-[#F7F2F2] transition-colors"
          >
            Studio Admin
          </Link>
        </nav>
      </div>
    </footer>
  );
};
