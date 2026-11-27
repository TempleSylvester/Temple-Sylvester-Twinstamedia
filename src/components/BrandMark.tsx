import React, { useEffect, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { DEFAULT_BRAND_LOGO_URL } from '../lib/seedDefaults';
import { sanitizeImageUrl } from '../lib/urlSafety';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  overrideBrandName?: string;
  overrideStudioName?: string;
  overrideLogoUrl?: string;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 'sm',
  overrideBrandName,
  overrideStudioName,
  overrideLogoUrl,
  className = '',
}) => {
  const { homeContent, settingsContent } = usePortfolio();

  const brandName =
    overrideBrandName ?? (settingsContent.brandName || homeContent.brandName || 'Temple Sylvester');
  const studioName =
    overrideStudioName ?? (settingsContent.studioName || homeContent.studioName || 'Twinstamedia');
  const logoUrl = sanitizeImageUrl(
    overrideLogoUrl ?? (settingsContent.logoUrl || homeContent.logoUrl || DEFAULT_BRAND_LOGO_URL)
  );

  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  const sizes = {
    sm: {
      img: 'w-9 h-9',
      title: 'text-base sm:text-lg',
      sub: 'text-[10px] tracking-[0.18em] mt-0.5',
      gap: 'gap-2.5',
    },
    md: {
      img: 'w-11 h-11',
      title: 'text-lg sm:text-xl',
      sub: 'text-[11px] tracking-[0.2em] mt-1',
      gap: 'gap-3',
    },
    lg: {
      img: 'w-14 h-14',
      title: 'text-xl sm:text-2xl',
      sub: 'text-xs tracking-[0.22em] mt-1',
      gap: 'gap-3.5',
    },
  }[size];

  const initials = brandName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className={`inline-flex items-center ${sizes.gap} ${className}`}>
      {logoUrl && !imgError ? (
        <img
          src={logoUrl}
          alt={`${brandName} — ${studioName} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${sizes.img} object-contain shrink-0`}
        />
      ) : (
        <span
          className={`${sizes.img} inline-flex items-center justify-center font-display text-sm font-bold text-[#170000] dark:text-[#F7F2F2] tracking-tight shrink-0`}
        >
          {initials || 'TS'}
        </span>
      )}

      <div className="flex flex-col leading-none min-w-0">
        <span
          className={`font-display ${sizes.title} font-bold tracking-tight text-[#170000] dark:text-[#F7F2F2] whitespace-nowrap truncate`}
        >
          {brandName}
        </span>
        {studioName && (
          <span
            className={`font-mono-tabular ${sizes.sub} uppercase text-[#6E4A4A] dark:text-[#B09494] whitespace-nowrap truncate`}
          >
            {studioName}
          </span>
        )}
      </div>
    </div>
  );
};
