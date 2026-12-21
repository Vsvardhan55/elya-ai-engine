import React from 'react';

export interface BadgeProps {
  variant?: 'violet' | 'cyan' | 'blue' | 'magenta' | 'success' | 'danger' | 'neutral';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'cyan',
  children,
  className = '',
}) => {
  const styles = {
    violet: 'bg-[#08C7D6]/14 border-[#08C7D6]/30 text-[#9EF4FB]',
    cyan: 'bg-[#08C7D6]/14 border-[#08C7D6]/35 text-[#9EF4FB]',
    blue: 'bg-[#0A5E8A]/30 border-[#08C7D6]/30 text-sky-100',
    magenta: 'bg-[#08C7D6]/14 border-[#08C7D6]/30 text-[#9EF4FB]',
    neutral: 'bg-[#17264D] border-[rgba(184,198,217,0.2)] text-[#B8C6D9]',
    success: 'bg-emerald-500/14 border-emerald-400/35 text-emerald-200',
    danger: 'bg-rose-500/14 border-rose-400/40 text-rose-200',
  }[variant];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${styles} ${className}`}
    >
      {children}
    </span>
  );
};
