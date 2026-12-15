import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/* ============================================================================
   1. CosmicButton
   ============================================================================ */
export interface CosmicButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const CosmicButton: React.FC<CosmicButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...props
}) => {
  const sizeClasses = {
    xs: 'px-2.5 py-1.5 text-[11px] rounded-xl gap-1',
    sm: 'px-3.5 py-2 text-xs rounded-xl gap-1.5',
    md: 'px-4 py-2.5 text-xs sm:text-sm rounded-2xl gap-2',
    lg: 'px-5 py-3 text-sm rounded-2xl gap-2',
  }[size];

  const variantClasses = {
    primary:
      'bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#8B5CF6] hover:brightness-110 text-[#070716] font-black shadow-[0_8px_26px_rgba(59,130,246,0.34)] border border-cyan-300/40',
    secondary:
      'bg-[#17142D]/85 hover:bg-[#231E44] text-[#F8FAFC] font-bold border border-[rgba(139,92,246,0.32)] hover:border-cyan-400/50 shadow-xs',
    outline:
      'bg-transparent hover:bg-[#17142D]/70 text-[#A5B4CC] hover:text-[#F8FAFC] font-bold border border-[rgba(139,92,246,0.32)] hover:border-violet-400/60',
    ghost:
      'bg-transparent hover:bg-[#1E1A3E]/80 text-[#A5B4CC] hover:text-[#F8FAFC] font-semibold border border-transparent',
    danger:
      'bg-rose-600/90 hover:bg-rose-500 text-white font-bold border border-rose-400/40 shadow-[0_6px_18px_rgba(225,29,72,0.28)]',
  }[variant];

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

/* ============================================================================
   2. CosmicCard
   ============================================================================ */
export interface CosmicCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'interactive';
  glow?: 'none' | 'violet' | 'cyan' | 'magenta';
}

export const CosmicCard: React.FC<CosmicCardProps> = ({
  variant = 'default',
  glow = 'none',
  className = '',
  children,
  ...props
}) => {
  const baseVariant = {
    default: 'bg-[#17142D]/78 backdrop-blur-xl border border-[rgba(139,92,246,0.24)]',
    elevated: 'bg-[#111530]/88 backdrop-blur-xl border border-[rgba(139,92,246,0.3)]',
    interactive:
      'bg-[#17142D]/75 hover:bg-[#1E1A3C]/90 backdrop-blur-xl border border-[rgba(139,92,246,0.24)] hover:border-cyan-400/50 transition-all duration-200',
  }[variant];

  const glowStyle = {
    none: 'shadow-[0_18px_50px_rgba(3,4,16,0.58)]',
    violet: 'shadow-[0_18px_50px_rgba(3,4,16,0.65),0_0_28px_rgba(139,92,246,0.2)]',
    cyan: 'shadow-[0_18px_50px_rgba(3,4,16,0.65),0_0_28px_rgba(34,211,238,0.2)]',
    magenta: 'shadow-[0_18px_50px_rgba(3,4,16,0.65),0_0_28px_rgba(217,70,239,0.2)]',
  }[glow];

  return (
    <div className={`rounded-3xl ${baseVariant} ${glowStyle} ${className}`} {...props}>
      {children}
    </div>
  );
};

/* ============================================================================
   3. CosmicInput / CosmicTextarea / CosmicSelect
   ============================================================================ */
export interface CosmicInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  wrapperClassName?: string;
}

export const CosmicInput: React.FC<CosmicInputProps> = ({
  leftIcon,
  rightSlot,
  wrapperClassName = '',
  className = '',
  ...props
}) => (
  <div className={`relative flex items-center ${wrapperClassName}`}>
    {leftIcon && (
      <span className="pointer-events-none absolute left-3.5 text-[#718096] flex items-center">
        {leftIcon}
      </span>
    )}
    <input
      className={`w-full bg-[#090C20]/90 border border-[rgba(139,92,246,0.28)] focus:border-[#22D3EE] rounded-2xl py-2.5 text-sm text-[#F8FAFC] placeholder-[#718096] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/25 transition-colors ${
        leftIcon ? 'pl-10' : 'px-3.5'
      } ${rightSlot ? 'pr-10' : 'pr-3.5'} ${className}`}
      {...props}
    />
    {rightSlot && (
      <span className="absolute right-2.5 flex items-center">{rightSlot}</span>
    )}
  </div>
);

export const CosmicTextarea: React.FC<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
> = ({ className = '', ...props }) => (
  <textarea
    className={`w-full bg-[#090C20]/90 border border-[rgba(139,92,246,0.28)] focus:border-[#22D3EE] rounded-2xl p-3.5 text-sm text-[#F8FAFC] placeholder-[#718096] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/25 transition-colors ${className}`}
    {...props}
  />
);

export const CosmicSelect: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement>
> = ({ className = '', children, ...props }) => (
  <select
    className={`bg-[#090C20]/95 border border-[rgba(139,92,246,0.28)] focus:border-[#22D3EE] rounded-xl px-3 py-2 text-xs font-semibold text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/25 transition-colors cursor-pointer ${className}`}
    {...props}
  >
    {children}
  </select>
);

/* ============================================================================
   4. CosmicModal
   ============================================================================ */
export interface CosmicModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidthClass?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const CosmicModal: React.FC<CosmicModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-xl',
  headerActions,
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040510]/80 backdrop-blur-md animate-fadeIn select-none"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
        className={`relative w-full ${maxWidthClass} bg-[#110F27]/95 backdrop-blur-2xl border border-[rgba(139,92,246,0.38)] rounded-3xl shadow-[0_28px_80px_rgba(2,4,16,0.9),0_0_40px_rgba(139,92,246,0.22)] overflow-hidden flex flex-col max-h-[90vh]`}
      >
        {(title || icon) && (
          <div className="w-full flex items-center justify-between gap-3 px-6 py-4 border-b border-[rgba(139,92,246,0.22)] bg-[#17142D]/60 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {icon && <div className="shrink-0">{icon}</div>}
              <div className="min-w-0">
                {title && (
                  <h2 className="font-extrabold text-sm sm:text-base text-[#F8FAFC] truncate">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-xs text-[#A5B4CC] truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-xl text-[#A5B4CC] hover:text-[#F8FAFC] hover:bg-[#231E46] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

/* ============================================================================
   5. CosmicDropdown
   ============================================================================ */
export interface CosmicDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  trigger: React.ReactNode;
  align?: 'left' | 'right';
  widthClass?: string;
  children: React.ReactNode;
}

export const CosmicDropdown: React.FC<CosmicDropdownProps> = ({
  isOpen,
  onClose,
  trigger,
  align = 'right',
  widthClass = 'w-72',
  children,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  return (
    <div ref={containerRef} className="relative">
      {trigger}
      {isOpen && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-2 ${widthClass} rounded-2xl bg-[#13102B]/96 backdrop-blur-2xl border border-[rgba(139,92,246,0.35)] shadow-[0_20px_50px_rgba(2,4,16,0.85),0_0_24px_rgba(34,211,238,0.16)] p-2.5 z-50 animate-fadeIn`}
        >
          {children}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   6. CosmicToggle
   ============================================================================ */
export interface CosmicToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export const CosmicToggle: React.FC<CosmicToggleProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#0D1026]/80 hover:bg-[#17142D]/90 border border-[rgba(139,92,246,0.22)] transition-colors cursor-pointer text-left disabled:opacity-50"
  >
    <div className="min-w-0">
      <p className="text-xs font-bold text-[#F8FAFC]">{label}</p>
      {description && (
        <p className="text-[11px] text-[#A5B4CC] mt-0.5">{description}</p>
      )}
    </div>
    <span
      aria-hidden="true"
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-all duration-200 ${
        checked
          ? 'bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] border-cyan-300/60 shadow-[0_0_14px_rgba(34,211,238,0.45)]'
          : 'bg-[#1D1B38] border-[rgba(139,92,246,0.3)]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </span>
  </button>
);

/* ============================================================================
   7. CosmicLoader
   ============================================================================ */
export interface CosmicLoaderProps {
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const CosmicLoader: React.FC<CosmicLoaderProps> = ({
  label = 'ELYA is thinking...',
  size = 'sm',
  className = '',
}) => (
  <div className={`inline-flex items-center gap-2.5 ${className}`}>
    <span
      className={`relative inline-flex items-center justify-center ${
        size === 'md' ? 'w-6 h-6' : 'w-4 h-4'
      }`}
      aria-hidden="true"
    >
      <span className="cosmic-holo-spin absolute inset-0 rounded-full border-2 border-t-[#22D3EE] border-r-[#8B5CF6] border-b-[#D946EF]/40 border-l-transparent" />
      <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] shadow-[0_0_8px_#22D3EE]" />
    </span>
    {label && (
      <span className="text-xs font-semibold text-[#A5B4CC]">{label}</span>
    )}
  </div>
);

/* ============================================================================
   8. CosmicTooltip
   ============================================================================ */
export interface CosmicTooltipProps {
  content: string;
  children: React.ReactNode;
  className?: string;
}

export const CosmicTooltip: React.FC<CosmicTooltipProps> = ({
  content,
  children,
  className = '',
}) => (
  <div className={`group/tooltip relative inline-flex ${className}`}>
    {children}
    <span
      role="tooltip"
      className="pointer-events-none opacity-0 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-[#17142D]/95 border border-[rgba(139,92,246,0.38)] text-[11px] font-semibold text-[#F8FAFC] whitespace-nowrap shadow-lg z-50"
    >
      {content}
    </span>
  </div>
);

/* ============================================================================
   9. CosmicBadge
   ============================================================================ */
export interface CosmicBadgeProps {
  variant?: 'violet' | 'cyan' | 'blue' | 'magenta' | 'success' | 'danger';
  children: React.ReactNode;
  className?: string;
}

export const CosmicBadge: React.FC<CosmicBadgeProps> = ({
  variant = 'violet',
  children,
  className = '',
}) => {
  const styles = {
    violet: 'bg-[#8B5CF6]/20 border-[#8B5CF6]/40 text-violet-200',
    cyan: 'bg-[#22D3EE]/15 border-[#22D3EE]/40 text-cyan-200',
    blue: 'bg-[#3B82F6]/20 border-[#3B82F6]/40 text-sky-200',
    magenta: 'bg-[#D946EF]/18 border-[#D946EF]/40 text-fuchsia-200',
    success: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200',
    danger: 'bg-rose-500/18 border-rose-400/45 text-rose-200',
  }[variant];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap ${styles} ${className}`}
    >
      {children}
    </span>
  );
};

/* ============================================================================
   10. CosmicTabs
   ============================================================================ */
export interface CosmicTabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export interface CosmicTabsProps<T extends string> {
  tabs: Array<CosmicTabItem<T>>;
  activeTab: T;
  onChange: (id: T) => void;
  variant?: 'pill' | 'segmented';
  ariaLabel?: string;
  className?: string;
}

export function CosmicTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  variant = 'segmented',
  ariaLabel = 'Tabs',
  className = '',
}: CosmicTabsProps<T>) {
  if (variant === 'pill') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`flex flex-wrap items-center gap-2 ${className}`}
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
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 border ${
                active
                  ? 'bg-gradient-to-r from-[#22D3EE] via-[#818CF8] to-[#D946EF] border-cyan-300/65 text-[#070716] shadow-[0_0_20px_rgba(34,211,238,0.4)]'
                  : 'bg-[#17142D]/80 hover:bg-[#231E46] border-[rgba(139,92,246,0.28)] hover:border-cyan-400/50 text-[#A5B4CC] hover:text-[#F8FAFC]'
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
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[#0B1026]/90 border border-[rgba(139,92,246,0.26)] ${className}`}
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              active
                ? 'bg-gradient-to-r from-[#22D3EE] via-[#3B82F6] to-[#8B5CF6] text-[#070716] shadow-[0_0_16px_rgba(34,211,238,0.3)]'
                : 'text-[#A5B4CC] hover:text-[#F8FAFC] hover:bg-[#1C183B]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};
