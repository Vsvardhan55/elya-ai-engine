import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidthClass?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050A24]/82 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
        className={`relative w-full ${maxWidthClass} bg-[#0A1233] border border-[rgba(8,199,214,0.28)] rounded-2xl shadow-[0_24px_64px_rgba(2,2,30,0.78)] overflow-hidden flex flex-col max-h-[90vh]`}
      >
        {(title || icon) && (
          <div className="w-full flex items-center justify-between gap-3 px-5 py-4 border-b border-[rgba(8,199,214,0.16)] bg-[#101B3D]/60 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {icon && <div className="shrink-0">{icon}</div>}
              <div className="min-w-0">
                {title && (
                  <h2 className="font-semibold text-sm sm:text-base text-[#FFFFFF] truncate">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-xs text-[#B8C6D9] truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};
