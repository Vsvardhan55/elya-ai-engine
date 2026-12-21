import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...props
}) => {
  const sizeClasses = {
    xs: 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5',
    sm: 'px-3 py-2 text-xs rounded-lg gap-1.5',
    md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
    lg: 'px-5 py-3 text-sm rounded-xl gap-2',
  }[size];

  const variantClasses = {
    primary:
      'bg-[#08C7D6] hover:bg-[#19D4E2] text-[#02023E] font-semibold border border-[#08C7D6] shadow-[0_6px_18px_rgba(8,199,214,0.22)]',
    secondary:
      'bg-[#101B3D] hover:bg-[#17264D] text-[#FFFFFF] font-medium border border-[rgba(8,199,214,0.20)] hover:border-[rgba(8,199,214,0.40)]',
    outline:
      'bg-transparent hover:bg-[#101B3D] text-[#B8C6D9] hover:text-[#FFFFFF] font-medium border border-[rgba(8,199,214,0.24)] hover:border-[rgba(8,199,214,0.48)]',
    ghost:
      'bg-transparent hover:bg-[#17264D]/80 text-[#B8C6D9] hover:text-[#FFFFFF] font-medium border border-transparent',
    danger:
      'bg-rose-600/90 hover:bg-rose-500 text-[#FFFFFF] font-semibold border border-rose-400/35',
  }[variant];

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08C7D6] focus-visible:ring-offset-1 focus-visible:ring-offset-[#050A24] disabled:opacity-45 disabled:cursor-not-allowed ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
