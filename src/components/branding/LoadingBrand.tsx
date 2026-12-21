import React from 'react';
import { ElyaLogo } from './ElyaLogo';

interface LoadingBrandProps {
  label?: string;
}

export const LoadingBrand: React.FC<LoadingBrandProps> = ({
  label = 'Loading your workspace...',
}) => (
  <div className="min-h-screen w-screen flex flex-col items-center justify-center gap-6 elya-canvas-bg text-[#FFFFFF] px-6">
    <ElyaLogo variant="stacked-color" size={118} priority />
    <div className="flex items-center gap-2.5 text-sm font-medium text-[#B8C6D9]">
      <span
        aria-hidden="true"
        className="cosmic-holo-spin inline-block w-4 h-4 rounded-full border-2 border-[#08C7D6] border-t-transparent"
      />
      <span>{label}</span>
    </div>
  </div>
);
