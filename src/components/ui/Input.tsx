import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  wrapperClassName?: string;
}

export const Input: React.FC<InputProps> = ({
  leftIcon,
  rightSlot,
  wrapperClassName = '',
  className = '',
  ...props
}) => (
  <div className={`relative flex items-center ${wrapperClassName}`}>
    {leftIcon && (
      <span className="pointer-events-none absolute left-3 text-[#7F93B0] flex items-center">
        {leftIcon}
      </span>
    )}
    <input
      className={`w-full bg-[#0A1233] border border-[rgba(8,199,214,0.20)] focus:border-[#08C7D6] rounded-xl py-2.5 text-sm text-[#FFFFFF] placeholder-[#7F93B0] focus:outline-none focus:ring-2 focus:ring-[#08C7D6]/20 transition-colors ${
        leftIcon ? 'pl-9' : 'px-3.5'
      } ${rightSlot ? 'pr-9' : 'pr-3.5'} ${className}`}
      {...props}
    />
    {rightSlot && (
      <span className="absolute right-2.5 flex items-center">{rightSlot}</span>
    )}
  </div>
);

export const Textarea: React.FC<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
> = ({ className = '', ...props }) => (
  <textarea
    className={`w-full bg-[#0A1233] border border-[rgba(8,199,214,0.20)] focus:border-[#08C7D6] rounded-xl p-3 text-sm text-[#FFFFFF] placeholder-[#7F93B0] focus:outline-none focus:ring-2 focus:ring-[#08C7D6]/20 transition-colors ${className}`}
    {...props}
  />
);

export const Select: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement>
> = ({ className = '', children, ...props }) => (
  <select
    className={`bg-[#0A1233] border border-[rgba(8,199,214,0.20)] focus:border-[#08C7D6] rounded-xl px-3 py-2 text-xs font-medium text-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#08C7D6]/20 transition-colors cursor-pointer ${className}`}
    {...props}
  >
    {children}
  </select>
);
