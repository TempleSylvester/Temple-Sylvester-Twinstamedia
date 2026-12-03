import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, User } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SeoHead } from '../components/SeoHead';
import { usePortfolio } from '../context/PortfolioContext';
import { DEFAULT_BRAND_LOGO_URL } from '../lib/seedDefaults';
import { sanitizeHref, sanitizeImageUrl } from '../lib/urlSafety';

export const AboutPage: React.FC = () => {
  const { aboutContent, contactContent, settingsContent } = usePortfolio();
  const [photoError, setPhotoError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const studioName = settingsContent.studioName || 'Twinstamedia';
  const logoUrl = sanitizeImageUrl(settingsContent.logoUrl) || DEFAULT_BRAND_LOGO_URL;
  const profilePhotoUrl = sanitizeImageUrl(aboutContent.profilePhotoUrl);

  const socialLinks = [
    contactContent.linkedin
      ? { label: 'LinkedIn', url: sanitizeHref(contactContent.linkedin) }
      : null,
    contactContent.behance
      ? { label: 'Behance', url: sanitizeHref(contactContent.behance) }
      : null,
    contactContent.instagram
      ? { label: 'Instagram', url: sanitizeHref(contactContent.instagram) }
      : null,
    ...(contactContent.otherLinks ?? []).map((l) => ({
      label: l.label,
      url: sanitizeHref(l.url),
    })),
  ].filter((item): item is { label: string; url: string } => Boolean(item && item.url));

  return (
    <main className="max-w-7xl mx-auto px-6 py-16 sm:py-24">
      <SeoHead
        pageKey="about"
        ogType="profile"
        title="About Me"
        description={aboutContent.aboutIntro}
        image={profilePhotoUrl}
        imageAlt={`${aboutContent.fullName} — ${aboutContent.roleTitle}`}
      />

      <Breadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'About Me' }]}
        className="mb-6"
      />

      <header className="max-w-3xl space-y-4 mb-14">
        <p className="text-xs font-mono-tabular tracking-widest uppercase text-[#AA0000] dark:text-[#E84848]">
          03 &middot; Practice &amp; Background
        </p>
        <div className="flex items-center gap-4">
          {logoUrl && !logoError && (
            <img
              src={logoUrl}
              alt={`${studioName} brand mark`}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="w-14 h-14 object-contain shrink-0"
            />
          )}
          <div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#170000] dark:text-[#F7F2F2] leading-none">
              {aboutContent.fullName}
            </h1>
            <p className="text-xs font-mono-tabular uppercase tracking-[0.2em] text-[#6E4A4A] dark:text-[#B09494] mt-2">
              {studioName}
            </p>
          </div>
        </div>
        <p className="text-lg text-[#4D2D2D] dark:text-[#C5AAAA]">{aboutContent.roleTitle}</p>
      </header>

      {/* Split Editorial Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch mb-20">
        <div className="lg:col-span-5">
          <div className="h-full min-h-[380px] rounded-2xl overflow-hidden bg-white dark:bg-[#170000] border border-[#690000]/20 dark:border-[#AA0000]/30 shadow-sm dark:shadow-none">
            {profilePhotoUrl && !photoError ? (
              <img
                src={profilePhotoUrl}
                alt={`${aboutContent.fullName} — ${aboutContent.roleTitle}`}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setPhotoError(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                <User className="w-12 h-12 text-[#AA0000] dark:text-[#E84848] mb-3" />
                <span className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA]">
                  {aboutContent.fullName}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
          <div className="space-y-6">
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#170000] dark:text-[#F7F2F2] leading-snug">
              {aboutContent.aboutIntro}
            </p>
            <div className="text-base text-[#4D2D2D] dark:text-[#DCC8C8] leading-relaxed whitespace-pre-line">
              {aboutContent.biography}
            </div>
          </div>

          <div className="pt-6 border-t border-[#690000]/15 dark:border-[#AA0000]/25 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {aboutContent.location && (
              <div>
                <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#6E4A4A] dark:text-[#B09494] mb-1.5">
                  Location
                </p>
                <p className="text-sm text-[#170000] dark:text-[#F7F2F2] inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#AA0000] dark:text-[#E84848]" />
                  <span>{aboutContent.location}</span>
                </p>
              </div>
            )}
            {aboutContent.availability && (
              <div>
                <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#6E4A4A] dark:text-[#B09494] mb-1.5">
                  Availability
                </p>
                <p className="text-sm text-[#170000] dark:text-[#F7F2F2]">
                  {aboutContent.availability}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Philosophy, Experience, Skills & Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-14 border-t border-[#690000]/15 dark:border-[#AA0000]/25">
        <div className="lg:col-span-5 space-y-6">
          <h2 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
            Design Philosophy
          </h2>
          <p className="font-display text-xl sm:text-2xl text-[#170000] dark:text-[#F7F2F2] leading-relaxed">
            {aboutContent.philosophy}
          </p>

          {socialLinks.length > 0 && (
            <div className="pt-4 space-y-3">
              <p className="text-xs font-mono-tabular uppercase tracking-widest text-[#6E4A4A] dark:text-[#B09494]">
                Connect
              </p>
              <div className="flex flex-wrap gap-5">
                {socialLinks.map((link, idx) => (
                  <a
                    key={`${link.label}-${idx}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-[#170000] dark:text-[#F7F2F2] hover:text-[#AA0000] dark:hover:text-[#E84848] transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-12">
          {aboutContent.experience && aboutContent.experience.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                Experience
              </h2>
              <ul className="divide-y divide-[#690000]/15 dark:divide-[#AA0000]/20 border-y border-[#690000]/15 dark:border-[#AA0000]/20">
                {aboutContent.experience.map((item, idx) => (
                  <li key={`${item}-${idx}`} className="py-4 text-sm sm:text-base text-[#170000] dark:text-[#F7F2F2]">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {aboutContent.skills && aboutContent.skills.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                  Core Disciplines
                </h2>
                <ul className="space-y-2 text-sm text-[#4D2D2D] dark:text-[#DCC8C8]">
                  {aboutContent.skills.map((skill, idx) => (
                    <li key={`${skill}-${idx}`}>{skill}</li>
                  ))}
                </ul>
              </div>
            )}

            {aboutContent.tools && aboutContent.tools.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xs font-mono-tabular uppercase tracking-widest text-[#AA0000] dark:text-[#E84848]">
                  Software &amp; Tools
                </h2>
                <ul className="space-y-2 text-sm text-[#4D2D2D] dark:text-[#DCC8C8]">
                  {aboutContent.tools.map((tool, idx) => (
                    <li key={`${tool}-${idx}`}>{tool}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="pt-4">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#690000] hover:bg-[#AA0000] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <span>Discuss a Collaboration</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
};
