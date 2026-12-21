import React from 'react';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export interface TabsProps<T extends string> {
  tabs: Array<TabItem<T>>;
  activeTab: T;
  onChange: (id: T) => void;
  variant?: 'pill' | 'segmented';
  ariaLabel?: string;
  className?: string;
}

export function Tabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  variant = 'segmented',
  ariaLabel = 'Tabs',
  className = '',
}: TabsProps<T>) {
  if (variant === 'pill') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`flex flex-wrap items-center gap-1.5 ${className}`}
      >
        {tabs.map(tab => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 border ${
                active
                  ? 'bg-[#08C7D6] border-[#08C7D6] text-[#02023E] font-semibold'
                  : 'bg-[#101B3D]/70 hover:bg-[#17264D] border-[rgba(8,199,214,0.18)] text-[#B8C6D9] hover:text-[#FFFFFF]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0A1233] border border-[rgba(8,199,214,0.18)] ${className}`}
    >
      {tabs.map(tab => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              active
                ? 'bg-[#08C7D6] text-[#02023E] font-semibold'
                : 'text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
