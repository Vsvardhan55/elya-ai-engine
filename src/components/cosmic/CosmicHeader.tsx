import React, { useState, useMemo } from 'react';
import {
  Bell,
  FolderCog,
  Home,
  LogIn,
  LogOut,
  Menu,
  MessageCircleHeart,
  Mic,
  Search,
  Sparkles,
  Sun,
  Moon,
  UserCog,
  X,
} from 'lucide-react';
import {
  ActionId,
  AiStatus,
  Conversation,
  DocumentItem,
  MemoryItem,
  PrimaryTab,
  ThemeMode,
  User,
} from '../../types';
import type { ElyaExpression } from '../ElyaMascot';
import { resolveUserCompanion } from '../../data/companions';
import { BrandLogo } from '../BrandLogo';
import { CosmicDropdown, CosmicBadge } from './CosmicPrimitives';
import { ManageSection } from './CosmicSidebar';

interface CosmicHeaderProps {
  activeTab: PrimaryTab;
  onSelectTab: (tab: PrimaryTab) => void;
  onSelectTools: (actionId?: ActionId | null) => void;
  onSelectManageSection: (section: ManageSection) => void;
  onSelectConversation: (id: string) => void;
  conversations: Conversation[];
  memories: MemoryItem[];
  documents: DocumentItem[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  aiStatus: AiStatus;
  onCheckAiStatus: () => void;
  mascotExpression?: ElyaExpression;
  user?: User | null;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onLogout: () => void;
  onOpenVoice: () => void;
  onOpenMobileMenu: () => void;
}

const TOOL_SHORTCUTS: Array<{ id: ActionId; title: string }> = [
  { id: 'write', title: 'Write content' },
  { id: 'grammar', title: 'Improve grammar' },
  { id: 'rewrite', title: 'Rewrite text' },
  { id: 'email', title: 'Generate emails' },
  { id: 'captions', title: 'Generate captions' },
  { id: 'story', title: 'Story & creative writer' },
  { id: 'tone_shift', title: 'Tone shifter' },
  { id: 'explain', title: 'Explain anything' },
  { id: 'summarize', title: 'Summarize text' },
  { id: 'translate', title: 'Translate languages' },
  { id: 'study_notes', title: 'Create study notes' },
  { id: 'quiz', title: 'Quiz & flashcards' },
  { id: 'eli5', title: 'Explain like I’m 10' },
  { id: 'ideas', title: 'Generate ideas' },
  { id: 'document', title: 'Analyze documents' },
  { id: 'extract', title: 'Extract key information' },
  { id: 'organize', title: 'Organize information' },
  { id: 'meeting_notes', title: 'Meeting recap & actions' },
  { id: 'pros_cons', title: 'Decision & pros/cons' },
  { id: 'code_helper', title: 'Code generator' },
  { id: 'debug_code', title: 'Debug & fix code' },
  { id: 'explain_code', title: 'Explain code' },
  { id: 'daily_planner', title: 'Day & study planner' },
  { id: 'recipe_meal', title: 'Recipe & meal ideas' },
  { id: 'workout_wellness', title: 'Fitness & wellness plan' },
];

export const CosmicHeader: React.FC<CosmicHeaderProps> = ({
  activeTab,
  onSelectTab,
  onSelectTools,
  onSelectManageSection,
  onSelectConversation,
  conversations,
  memories,
  documents,
  theme,
  onToggleTheme,
  aiStatus,
  onCheckAiStatus,
  mascotExpression: _mascotExpression = 'happy',
  user,
  onOpenLogin,
  onOpenRegister,
  onLogout,
  onOpenVoice,
  onOpenMobileMenu,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const activeCompanion = resolveUserCompanion(user);

  const navItems: Array<{ id: PrimaryTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'HOME', icon: <Home className="w-3.5 h-3.5" /> },
    { id: 'use', label: 'USE', icon: <MessageCircleHeart className="w-3.5 h-3.5" /> },
    { id: 'manage', label: 'MANAGE', icon: <FolderCog className="w-3.5 h-3.5" /> },
  ];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { chats: [], tools: [] };
    return {
      chats: conversations.filter(c => c.title.toLowerCase().includes(q)).slice(0, 4),
      tools: TOOL_SHORTCUTS.filter(t => t.title.toLowerCase().includes(q)).slice(0, 4),
    };
  }, [searchQuery, conversations]);

  const showSearchResults =
    searchFocused &&
    searchQuery.trim().length > 0 &&
    (searchResults.chats.length > 0 || searchResults.tools.length > 0);

  return (
    <header className="relative h-14 border-b border-[rgba(8,199,214,0.20)] bg-[#050A24]/88 backdrop-blur-2xl shadow-[0_6px_30px_rgba(2,2,34,0.55),0_1px_18px_rgba(8,199,214,0.10)] px-3 sm:px-5 flex items-center justify-between gap-3 z-30 select-none shrink-0">
      {/* Left: Mobile Drawer Trigger + Official ELYA AI Brand Logo */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="md:hidden p-2 rounded-xl bg-[#101B3D]/90 hover:bg-[#17264D] border border-[rgba(8,199,214,0.22)] text-[#FFFFFF] cursor-pointer"
        >
          <Menu className="w-4 h-4 text-[#08C7D6]" />
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-label="ELYA AI Home"
          className="flex items-center cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08C7D6] rounded-xl py-1 pr-1"
        >
          <BrandLogo variant="horizontal-white" size={28} priority />
        </button>
      </div>

      {/* Center: Primary Tabs + Functional Cosmic Search Bar */}
      <div className="flex items-center gap-3 flex-1 justify-center max-w-2xl min-w-0">
        <nav
          aria-label="Primary sections"
          className="hidden lg:flex items-center gap-1 p-1 rounded-2xl bg-[#0A1233]/90 border border-[rgba(8,199,214,0.26)] shrink-0"
        >
          {navItems.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#08C7D6] to-[#0696C8] text-[#02023E] shadow-[0_0_16px_rgba(8,199,214,0.3)]'
                    : 'text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Live Cosmic Search Bar */}
        <div className="relative hidden sm:block flex-1 max-w-xs min-w-[160px]">
          <Search className="w-3.5 h-3.5 text-[#7F93B0] absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search chats or AI tools..."
            aria-label="Search chats or AI tools"
            className="w-full bg-[#0A1233]/90 border border-[rgba(8,199,214,0.26)] focus:border-[#08C7D6] rounded-2xl pl-8 pr-7 py-1.5 text-xs text-[#FFFFFF] placeholder-[#7F93B0] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2 text-[#7F93B0] hover:text-[#FFFFFF] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {showSearchResults && (
            <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-[#0A1233]/96 backdrop-blur-2xl border border-[rgba(8,199,214,0.35)] shadow-2xl p-2 space-y-2 z-50">
              {searchResults.chats.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10px] font-bold text-[#7F93B0]">Conversations</p>
                  {searchResults.chats.map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onMouseDown={() => {
                        onSelectConversation(c.id);
                        setSearchQuery('');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs text-[#FFFFFF] hover:bg-[#17264D] truncate cursor-pointer"
                    >
                      {c.title}
                    </button>
                  ))}
                </div>
              )}

              {searchResults.tools.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10px] font-bold text-[#7F93B0]">AI Tools</p>
                  {searchResults.tools.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onMouseDown={() => {
                        onSelectTools(t.id);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-xl text-xs text-cyan-200 hover:bg-[#17264D] cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" />
                      <span className="truncate">{t.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Voice, Notifications, Theme Ambiance, Profile Avatar */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenVoice}
          aria-label="Open Voice Assistant"
          title="Voice Assistant"
          className="hidden sm:inline-flex p-2 rounded-xl bg-[#101B3D]/85 hover:bg-[#17264D] border border-[rgba(8,199,214,0.3)] text-[#0696C8] hover:text-sky-300 transition-colors cursor-pointer"
        >
          <Mic className="w-4 h-4" />
        </button>

        {/* Functional Notifications & Cloud AI Status Dropdown */}
        <CosmicDropdown
          isOpen={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
          widthClass="w-72"
          trigger={
            <button
              type="button"
              onClick={() => setNotificationsOpen(prev => !prev)}
              aria-label="Workspace notifications and AI status"
              title="Notifications & Cloud AI Status"
              className="relative p-2 rounded-xl bg-[#101B3D]/85 hover:bg-[#17264D] border border-[rgba(8,199,214,0.28)] text-[#B8C6D9] hover:text-[#FFFFFF] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4 text-cyan-300" />
            </button>
          }
        >
          <div className="space-y-3 p-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#FFFFFF]">Cosmic Workspace</span>
              <CosmicBadge variant={aiStatus.online ? 'cyan' : 'danger'}>
                {aiStatus.online ? 'Cloud Online' : 'Offline'}
              </CosmicBadge>
            </div>
            <p className="text-xs text-[#B8C6D9] leading-relaxed">
              {aiStatus.statusText}
            </p>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="p-2 rounded-xl bg-[#0A1233] border border-[rgba(8,199,214,0.2)]">
                <p className="text-xs font-black text-[#FFFFFF] tabular-nums">{conversations.length}</p>
                <p className="text-[10px] text-[#B8C6D9]">Chats</p>
              </div>
              <div className="p-2 rounded-xl bg-[#0A1233] border border-[rgba(8,199,214,0.2)]">
                <p className="text-xs font-black text-[#FFFFFF] tabular-nums">{memories.length}</p>
                <p className="text-[10px] text-[#B8C6D9]">Memories</p>
              </div>
              <div className="p-2 rounded-xl bg-[#0A1233] border border-[rgba(8,199,214,0.2)]">
                <p className="text-xs font-black text-[#FFFFFF] tabular-nums">{documents.length}</p>
                <p className="text-[10px] text-[#B8C6D9]">Files</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onCheckAiStatus();
                onSelectManageSection('settings');
                setNotificationsOpen(false);
              }}
              className="w-full py-2 rounded-xl bg-[#17264D] hover:bg-[#17264D] border border-[rgba(8,199,214,0.28)] text-xs font-bold text-cyan-300 cursor-pointer transition-colors"
            >
              Open Cloud AI Settings
            </button>
          </div>
        </CosmicDropdown>

        {/* Theme Contrast Ambiance Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to Cosmic Nebula glow' : 'Switch to Deep Space midnight'}
          title={theme === 'dark' ? 'Cosmic Nebula Glow' : 'Deep Space Midnight'}
          className="p-2 rounded-xl bg-[#101B3D]/85 hover:bg-[#17264D] border border-[rgba(8,199,214,0.28)] text-[#FFFFFF] transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#08C7D6]" />
          ) : (
            <Moon className="w-4 h-4 text-[#08C7D6]" />
          )}
        </button>

        {/* Profile Avatar / Auth Controls */}
        {user ? (
          <CosmicDropdown
            isOpen={profileOpen}
            onClose={() => setProfileOpen(false)}
            widthClass="w-64"
            trigger={
              <button
                type="button"
                onClick={() => setProfileOpen(prev => !prev)}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#101B3D]/90 hover:bg-[#17264D] border border-[rgba(8,199,214,0.32)] text-xs font-bold text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <img
                  src={user.avatar || activeCompanion.image}
                  alt={`${activeCompanion.name} avatar`}
                  className="w-5 h-5 rounded-full object-contain"
                />
                <span className="hidden sm:inline max-w-[90px] truncate">{user.name}</span>
              </button>
            }
          >
            <div className="space-y-2 p-1">
              <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[#0A1233] border border-[rgba(8,199,214,0.2)]">
                <img
                  src={user.avatar || activeCompanion.image}
                  alt={activeCompanion.name}
                  className="w-9 h-9 rounded-xl object-contain shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#FFFFFF] truncate">{user.name}</p>
                  <p className="text-[11px] text-[#B8C6D9] truncate">
                    {activeCompanion.name} · {user.accessId || 'Guest'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectManageSection('settings');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#FFFFFF] hover:bg-[#17264D] transition-colors cursor-pointer"
              >
                <UserCog className="w-3.5 h-3.5 text-cyan-300" />
                <span>Personalization · Change Companion</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenLogin();
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D] transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-cyan-300" />
                <span>Switch Account</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onLogout();
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-300 hover:bg-rose-950/50 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </CosmicDropdown>
        ) : (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#101B3D]/85 hover:bg-[#17264D] border border-[rgba(8,199,214,0.3)] text-xs font-bold text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5 text-cyan-300" />
              <span>Login</span>
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#08C7D6] to-[#0696C8] text-[#02023E] text-xs font-black transition-all hover:brightness-110 cursor-pointer whitespace-nowrap shrink-0"
            >
              Register
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
