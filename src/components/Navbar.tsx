import React from 'react';
import { Sun, Moon, Home, MessageCircleHeart, FolderCog } from 'lucide-react';
import { AiStatus, PrimaryTab, ThemeMode } from '../types';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';

interface NavbarProps {
  activeTab: PrimaryTab;
  onSelectTab: (tab: PrimaryTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  aiStatus: AiStatus;
  mascotExpression?: ElyaExpression;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  aiStatus,
  mascotExpression = 'happy',
}) => {
  const navItems: Array<{ id: PrimaryTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'HOME', icon: <Home className="w-3.5 h-3.5" /> },
    { id: 'use', label: 'USE', icon: <MessageCircleHeart className="w-3.5 h-3.5" /> },
    { id: 'manage', label: 'MANAGE', icon: <FolderCog className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="h-14 border-b border-edge bg-surface/90 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-4 sm:gap-8 z-30 select-none shrink-0">
      {/* Zone 1: Single-line Brand */}
      <button
        type="button"
        onClick={() => onSelectTab('home')}
        className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xl py-1 pr-1"
      >
        <ElyaMascot
          expression={mascotExpression}
          size={34}
          variant="badge"
          animated
          priority
        />
        <span className="font-black text-base sm:text-lg tracking-tight text-ink whitespace-nowrap">
          ELYA AI
        </span>
      </button>

      {/* Zone 2: Strictly THREE Primary Sections (HOME | USE | MANAGE) */}
      <nav
        aria-label="Primary navigation"
        className="flex items-center gap-1 p-1 rounded-2xl bg-elevated border border-edge shrink-0"
      >
        {navItems.map(item => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-xl text-xs font-extrabold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#B8A1E3] via-[#D8B4E2] to-[#F6C6D8] text-[#40334F] shadow-sm'
                  : 'text-ink-muted hover:text-ink hover:bg-hover/70'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Cloud status & Lavender Dream / Midnight Galaxy toggle */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => onSelectTab('manage')}
          className={`hidden md:inline-flex items-center text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer hover:underline ${
            aiStatus.online
              ? 'text-cta'
              : 'text-rose-600 dark:text-rose-300'
          }`}
          title={aiStatus.message || aiStatus.statusText}
        >
          {aiStatus.online ? 'ELYA is online 💜' : 'ELYA is temporarily unavailable'}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to Lavender Dream light mode' : 'Switch to Midnight Galaxy dark mode'}
          title={theme === 'dark' ? 'Lavender Dream (Light)' : 'Midnight Galaxy (Dark)'}
          className="p-2 rounded-xl bg-elevated hover:bg-hover border border-edge text-ink transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#F6C6D8]" />
          ) : (
            <Moon className="w-4 h-4 text-cta" />
          )}
        </button>
      </div>
    </header>
  );
};
