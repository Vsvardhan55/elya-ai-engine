import React from 'react';

export interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = 'h-4 w-full' }) => (
  <div
    aria-hidden="true"
    className={`rounded-lg bg-[#17264D]/75 animate-pulse ${className}`}
  />
);

export interface LoaderProps {
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const Loader: React.FC<LoaderProps> = ({
  label = 'ELYA is thinking...',
  size = 'sm',
  className = '',
}) => (
  <div className={`inline-flex items-center gap-2.5 ${className}`}>
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${
        size === 'md' ? 'w-5 h-5' : 'w-4 h-4'
      }`}
      aria-hidden="true"
    >
      <span className="cosmic-holo-spin absolute inset-0 rounded-full border-2 border-[#08C7D6] border-t-transparent" />
    </span>
    {label && (
      <span className="text-xs font-medium text-[#B8C6D9]">{label}</span>
    )}
  </div>
);
