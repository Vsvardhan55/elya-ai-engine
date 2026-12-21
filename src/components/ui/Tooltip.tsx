import React from 'react';

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
  className?: string;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  className = '',
}) => (
  <div className={`group/tooltip relative inline-flex ${className}`}>
    {children}
    <span
      role="tooltip"
      className="pointer-events-none opacity-0 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-[#101B3D] border border-[rgba(8,199,214,0.28)] text-[11px] font-medium text-[#FFFFFF] whitespace-nowrap shadow-lg z-50"
    >
      {content}
    </span>
  </div>
);
