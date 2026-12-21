import React from 'react';

export interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({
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
    className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0A1233] hover:bg-[#101B3D] border border-[rgba(8,199,214,0.16)] transition-colors cursor-pointer text-left disabled:opacity-50"
  >
    <div className="min-w-0">
      <p className="text-xs font-semibold text-[#FFFFFF]">{label}</p>
      {description && (
        <p className="text-[11px] text-[#B8C6D9] mt-0.5 leading-relaxed">{description}</p>
      )}
    </div>
    <span
      aria-hidden="true"
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 ${
        checked
          ? 'bg-[#08C7D6] border-[#08C7D6]'
          : 'bg-[#17264D] border-[rgba(184,198,217,0.24)]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full shadow transition-transform duration-150 ${
          checked ? 'translate-x-4 bg-[#02023E]' : 'translate-x-0.5 bg-[#FFFFFF]'
        }`}
      />
    </span>
  </button>
);
