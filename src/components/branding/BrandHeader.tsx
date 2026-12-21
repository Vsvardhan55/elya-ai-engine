import React from 'react';
import { ElyaLogo, ElyaLogoVariant } from './ElyaLogo';

interface BrandHeaderProps {
  variant?: ElyaLogoVariant;
  size?: number;
  subtitle?: string;
  onClick?: () => void;
  className?: string;
}

export const BrandHeader: React.FC<BrandHeaderProps> = ({
  variant = 'horizontal-white',
  size = 26,
  subtitle,
  onClick,
  className = '',
}) => {
  const inner = (
    <span className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      <ElyaLogo variant={variant} size={size} priority />
      {subtitle && (
        <span className="hidden sm:inline text-xs font-medium text-[#7F93B0] border-l border-[rgba(8,199,214,0.2)] pl-2.5 truncate">
          {subtitle}
        </span>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="ELYA AI Home"
        className="inline-flex items-center cursor-pointer rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08C7D6]"
      >
        {inner}
      </button>
    );
  }

  return inner;
};
