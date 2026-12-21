import React from 'react';
import { BRAND_ASSETS, BRAND_NAME } from '../../constants/branding';

export type ElyaLogoVariant =
  | 'horizontal-white'
  | 'horizontal-color'
  | 'stacked-white'
  | 'stacked-color'
  | 'mark-white'
  | 'mark-color'
  | 'original';

export interface ElyaLogoProps {
  variant?: ElyaLogoVariant;
  /** Height in pixels of the logo mark or stacked logo. */
  size?: number;
  className?: string;
  alt?: string;
  priority?: boolean;
}

export const ElyaLogo: React.FC<ElyaLogoProps> = ({
  variant = 'horizontal-white',
  size = 28,
  className = '',
  alt = BRAND_NAME,
  priority = false,
}) => {
  const fetchPriority = priority ? 'high' : undefined;
  const loading = priority ? 'eager' : undefined;

  if (variant === 'horizontal-white' || variant === 'horizontal-color') {
    const markSrc = variant === 'horizontal-color' ? BRAND_ASSETS.markColor : BRAND_ASSETS.markWhite;
    const wordmarkHeight = Math.round(size * 0.72);
    return (
      <span className={`inline-flex items-center gap-2 select-none shrink-0 ${className}`}>
        <img
          src={markSrc}
          alt=""
          aria-hidden="true"
          width={size}
          height={size}
          loading={loading}
          fetchPriority={fetchPriority}
          referrerPolicy="no-referrer"
          className="object-contain shrink-0 block"
          style={{ width: `${size}px`, height: `${size}px` }}
          draggable={false}
        />
        <img
          src={BRAND_ASSETS.wordmarkWhite}
          alt={alt}
          loading={loading}
          fetchPriority={fetchPriority}
          referrerPolicy="no-referrer"
          className="w-auto object-contain shrink-0 block"
          style={{ height: `${wordmarkHeight}px` }}
          draggable={false}
        />
      </span>
    );
  }

  const srcMap: Record<Exclude<ElyaLogoVariant, 'horizontal-white' | 'horizontal-color'>, string> = {
    'stacked-white': BRAND_ASSETS.logoWhite,
    'stacked-color': BRAND_ASSETS.logoColorDarkBg,
    'mark-white': BRAND_ASSETS.markWhite,
    'mark-color': BRAND_ASSETS.markColor,
    original: BRAND_ASSETS.originalPng,
  };

  return (
    <img
      src={srcMap[variant]}
      alt={alt}
      loading={loading}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      className={`w-auto object-contain select-none shrink-0 block ${className}`}
      style={{ height: `${size}px` }}
      draggable={false}
    />
  );
};
