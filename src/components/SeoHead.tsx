import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { usePortfolio } from '../context/PortfolioContext';
import { DEFAULT_BRAND_LOGO_URL, DEFAULT_OG_IMAGE_URL } from '../lib/seedDefaults';
import { sanitizeHref, sanitizeImageUrl } from '../lib/urlSafety';
import { ProjectItem } from '../types/portfolio';

export type SeoPageKey = 'home' | 'projects' | 'project-detail' | 'services' | 'about' | 'contact' | 'admin';

interface SeoHeadProps {
  title?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  ogType?: 'website' | 'article' | 'profile';
  noIndex?: boolean;
  pageKey?: SeoPageKey;
  project?: ProjectItem;
}

function getSiteOrigin(): string {
  if (typeof window !== 'undefined') return window.location.origin;
  return '';
}

function toAbsoluteUrl(url?: string): string {
  const safe = sanitizeImageUrl(url);
  if (!safe) return '';
  if (/^https?:\/\//i.test(safe)) return safe;
  const origin = getSiteOrigin();
  if (!origin) return safe;
  return `${origin}${safe.startsWith('/') ? safe : `/${safe}`}`;
}

export const SeoHead: React.FC<SeoHeadProps> = ({
  title,
  description,
  image,
  imageAlt,
  ogType = 'website',
  noIndex = false,
  pageKey,
  project,
}) => {
  const {
    settingsContent,
    aboutContent,
    contactContent,
    publishedProjects,
    visibleServices,
    visibleTestimonials,
  } = usePortfolio();
  const location = useLocation();

  const studioSuffix = settingsContent.studioName
    ? `${settingsContent.brandName} · ${settingsContent.studioName}`
    : settingsContent.brandName;

  const pageOverrideTitle =
    pageKey === 'projects'
      ? settingsContent.projectsSeoTitle
      : pageKey === 'services'
      ? settingsContent.servicesSeoTitle
      : pageKey === 'about'
      ? settingsContent.aboutSeoTitle
      : pageKey === 'contact'
      ? settingsContent.contactSeoTitle
      : undefined;

  const pageOverrideDescription =
    pageKey === 'projects'
      ? settingsContent.projectsSeoDescription
      : pageKey === 'services'
      ? settingsContent.servicesSeoDescription
      : pageKey === 'about'
      ? settingsContent.aboutSeoDescription
      : pageKey === 'contact'
      ? settingsContent.contactSeoDescription
      : undefined;

  const resolvedTitle = pageOverrideTitle?.trim()
    ? pageOverrideTitle.trim()
    : title
    ? `${title} — ${studioSuffix}`
    : settingsContent.seoTitle;

  const resolvedDescription =
    pageOverrideDescription?.trim() || description || settingsContent.seoDescription;

  const resolvedKeywords = (settingsContent.seoKeywords ?? '').trim();

  const resolvedOgImage = toAbsoluteUrl(
    image || settingsContent.ogImage || DEFAULT_OG_IMAGE_URL
  );
  const resolvedOgImageAlt =
    imageAlt?.trim() ||
    (project ? `${project.title} — ${project.categoryName}` : `${studioSuffix} showcase`);
  const resolvedSiteName =
    settingsContent.ogSiteName?.trim() ||
    `${settingsContent.studioName || 'Twinstamedia'} — ${settingsContent.brandName}`;
  const resolvedTwitterCard = settingsContent.twitterCard || 'summary_large_image';

  const origin = getSiteOrigin();
  const cleanPathname = location.pathname === '/' ? '/' : location.pathname.replace(/\/+$/, '');
  const resolvedCanonical = `${origin}${cleanPathname}`;
  const isAdminRoute = noIndex || pageKey === 'admin' || cleanPathname.startsWith('/admin');
  const resolvedRobots = isAdminRoute
    ? 'noindex, nofollow, noarchive'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  useEffect(() => {
    document.title = resolvedTitle;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!content) {
        if (el) el.remove();
        return;
      }
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    const setLink = (rel: string, href: string) => {
      let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', rel);
        document.head.appendChild(el);
      }
      el.setAttribute('href', href);
    };

    setMeta('meta[name="description"]', 'name', 'description', resolvedDescription);
    setMeta('meta[name="keywords"]', 'name', 'keywords', resolvedKeywords);
    setMeta('meta[name="robots"]', 'name', 'robots', resolvedRobots);
    setMeta('meta[property="og:type"]', 'property', 'og:type', ogType);
    setMeta('meta[property="og:locale"]', 'property', 'og:locale', 'en_US');
    setMeta('meta[property="og:title"]', 'property', 'og:title', resolvedTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', resolvedDescription);
    setMeta('meta[property="og:site_name"]', 'property', 'og:site_name', resolvedSiteName);
    setMeta('meta[property="og:url"]', 'property', 'og:url', resolvedCanonical);
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', resolvedTwitterCard);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', resolvedTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', resolvedDescription);
    setMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', resolvedOgImageAlt);

    if (resolvedOgImage) {
      setMeta('meta[property="og:image"]', 'property', 'og:image', resolvedOgImage);
      setMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', resolvedOgImageAlt);
      setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', resolvedOgImage);
    }

    setLink('canonical', resolvedCanonical);

    // Dynamic Schema.org JSON-LD Graph
    if (!isAdminRoute) {
      const sameAs = [
        sanitizeHref(contactContent.linkedin),
        sanitizeHref(contactContent.behance),
        sanitizeHref(contactContent.instagram),
        ...(contactContent.otherLinks ?? []).map((l) => sanitizeHref(l.url)),
      ].filter(Boolean);

      const logoAbsolute = toAbsoluteUrl(settingsContent.logoUrl || DEFAULT_BRAND_LOGO_URL);
      const profilePhotoAbsolute = toAbsoluteUrl(aboutContent.profilePhotoUrl);

      const personNode: Record<string, unknown> = {
        '@type': 'Person',
        '@id': `${origin}/#person`,
        name: aboutContent.fullName || settingsContent.brandName || 'Temple Sylvester',
        jobTitle: aboutContent.roleTitle,
        description: aboutContent.aboutIntro,
        ...(profilePhotoAbsolute ? { image: profilePhotoAbsolute } : {}),
        ...(aboutContent.skills?.length ? { knowsAbout: aboutContent.skills } : {}),
        ...(sameAs.length ? { sameAs } : {}),
        worksFor: { '@id': `${origin}/#organization` },
      };

      const orgNode: Record<string, unknown> = {
        '@type': 'ProfessionalService',
        '@id': `${origin}/#organization`,
        name: studioSuffix,
        alternateName: settingsContent.studioName || 'Twinstamedia',
        url: origin,
        description: settingsContent.seoDescription,
        areaServed: 'Worldwide',
        founder: { '@id': `${origin}/#person` },
        ...(logoAbsolute ? { logo: logoAbsolute, image: logoAbsolute } : {}),
        ...(sameAs.length ? { sameAs } : {}),
        ...(visibleTestimonials.length > 0
          ? {
              review: visibleTestimonials.slice(0, 6).map((t) => ({
                '@type': 'Review',
                reviewBody: t.quote,
                author: {
                  '@type': 'Person',
                  name: t.authorName,
                  ...(t.company ? { affiliation: t.company } : {}),
                },
                itemReviewed: {
                  '@type': 'ProfessionalService',
                  name: studioSuffix,
                },
              })),
            }
          : {}),
      };

      const websiteNode: Record<string, unknown> = {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: origin,
        name: resolvedSiteName,
        description: settingsContent.seoDescription,
        publisher: { '@id': `${origin}/#organization` },
        inLanguage: 'en-US',
      };

      const graph: Record<string, unknown>[] = [websiteNode, orgNode, personNode];

      const makeBreadcrumbs = (crumbs: { name: string; item: string }[]) => ({
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: c.name,
          item: c.item,
        })),
      });

      if (pageKey === 'projects') {
        graph.push(
          makeBreadcrumbs([
            { name: 'Home', item: `${origin}/` },
            { name: 'Selected Projects', item: `${origin}/projects` },
          ]),
          {
            '@type': 'CollectionPage',
            name: resolvedTitle,
            description: resolvedDescription,
            url: resolvedCanonical,
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: publishedProjects.length,
              itemListElement: publishedProjects.map((p, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                url: `${origin}/projects/${p.slug}`,
                name: p.title,
              })),
            },
          }
        );
      } else if (pageKey === 'project-detail' && project) {
        const projectImg = toAbsoluteUrl(project.coverImageUrl);
        graph.push(
          makeBreadcrumbs([
            { name: 'Home', item: `${origin}/` },
            { name: 'Selected Projects', item: `${origin}/projects` },
            { name: project.title, item: resolvedCanonical },
          ]),
          {
            '@type': 'CreativeWork',
            name: project.title,
            headline: project.title,
            description: project.shortDescription,
            url: resolvedCanonical,
            genre: project.categoryName,
            datePublished: project.year,
            creator: { '@id': `${origin}/#person` },
            publisher: { '@id': `${origin}/#organization` },
            ...(projectImg ? { image: projectImg } : {}),
            ...(project.client ? { sourceOrganization: { '@type': 'Organization', name: project.client } } : {}),
          }
        );
      } else if (pageKey === 'services') {
        graph.push(
          makeBreadcrumbs([
            { name: 'Home', item: `${origin}/` },
            { name: 'Services', item: `${origin}/services` },
          ]),
          {
            '@type': 'OfferCatalog',
            name: 'Creative & Brand Design Services',
            itemListElement: visibleServices.map((srv) => ({
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: srv.title,
                description: srv.description,
                provider: { '@id': `${origin}/#organization` },
              },
            })),
          }
        );
      } else if (pageKey === 'about') {
        graph.push(
          makeBreadcrumbs([
            { name: 'Home', item: `${origin}/` },
            { name: 'About Me', item: `${origin}/about` },
          ]),
          {
            '@type': 'ProfilePage',
            name: resolvedTitle,
            description: resolvedDescription,
            url: resolvedCanonical,
            mainEntity: { '@id': `${origin}/#person` },
          }
        );
      } else if (pageKey === 'contact') {
        graph.push(
          makeBreadcrumbs([
            { name: 'Home', item: `${origin}/` },
            { name: 'Contact', item: `${origin}/contact` },
          ]),
          {
            '@type': 'ContactPage',
            name: resolvedTitle,
            description: resolvedDescription,
            url: resolvedCanonical,
            mainEntity: { '@id': `${origin}/#organization` },
          }
        );
      }

      let ldScript = document.getElementById('twinsta-structured-data') as HTMLScriptElement | null;
      if (!ldScript) {
        ldScript = document.createElement('script');
        ldScript.id = 'twinsta-structured-data';
        ldScript.type = 'application/ld+json';
        document.head.appendChild(ldScript);
      }
      ldScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': graph,
      });
    } else {
      const ldScript = document.getElementById('twinsta-structured-data');
      if (ldScript) ldScript.remove();
    }
  }, [
    resolvedTitle,
    resolvedDescription,
    resolvedKeywords,
    resolvedRobots,
    resolvedOgImage,
    resolvedOgImageAlt,
    resolvedSiteName,
    resolvedTwitterCard,
    resolvedCanonical,
    ogType,
    isAdminRoute,
    origin,
    pageKey,
    project,
    studioSuffix,
    settingsContent,
    aboutContent,
    contactContent,
    publishedProjects,
    visibleServices,
    visibleTestimonials,
  ]);

  return null;
};
