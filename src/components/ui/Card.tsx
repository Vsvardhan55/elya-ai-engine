import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'interactive';
  glow?: 'none' | 'violet' | 'cyan' | 'magenta';
}

export const Card: React.FC<CardProps> = ({
  variant = 'default',
  glow = 'none',
  className = '',
  children,
  ...props
}) => {
  const baseVariant = {
    default: 'bg-[#101B3D]/90 border border-[rgba(8,199,214,0.18)]',
    elevated: 'bg-[#0A1233]/96 border border-[rgba(8,199,214,0.24)] shadow-[0_14px_38px_rgba(2,2,34,0.45)]',
    interactive:
      'bg-[#101B3D]/86 hover:bg-[#17264D] border border-[rgba(8,199,214,0.18)] hover:border-[rgba(8,199,214,0.42)] transition-colors duration-150',
  }[variant];

  const glowStyle =
    glow === 'none'
      ? ''
      : 'shadow-[0_10px_28px_rgba(2,2,34,0.38),0_0_24px_rgba(8,199,214,0.10)]';

  return (
    <div className={`rounded-2xl ${baseVariant} ${glowStyle} ${className}`} {...props}>
      {children}
    </div>
  );
};
