import React, { useMemo, useState } from 'react';
import {
  Bell,
  LogIn,
  LogOut,
  Menu,
  Mic,
  Moon,
  Search,
  Sparkles,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import {
  ActionId,
  AiStatus,
  Conversation,
  DocumentItem,
  MemoryItem,
  ThemeMode,
  User,
  WorkspaceView,
} from '../../types';
import { resolveUserCompanion } from '../../data/companions';
import { Badge, Dropdown } from '../ui';

const VIEW_LABELS: Record<WorkspaceView, string> = {
  home: 'Home',
  chat: 'AI Chat',
  history: 'Chat History',
  tools: 'AI Tools',
  companions: 'AI Companions',
  documents: 'Documents',
  voice: 'Voice Studio',
  projects: 'My Projects',
  profile: 'Profile',
  settings: 'Settings',
  help: 'Help & Support',
};

const TOOL_SHORTCUTS: Array<{ id: ActionId; title: string; group: string }> = [
  { id: 'write', title: 'Write content', group: 'Writing' },
  { id: 'grammar', title: 'Improve grammar', group: 'Writing' },
  { id: 'rewrite', title: 'Rewrite text', group: 'Writing' },
  { id: 'email', title: 'Generate emails', group: 'Writing' },
  { id: 'captions', title: 'Generate captions', group: 'Writing' },
  { id: 'story', title: 'Story & creative writer', group: 'Writing' },
  { id: 'tone_shift', title: 'Tone shifter', group: 'Writing' },
  { id: 'explain', title: 'Explain anything', group: 'Learning' },
  { id: 'summarize', title: 'Summarize text', group: 'Learning' },
  { id: 'translate', title: 'Translate languages', group: 'Learning' },
  { id: 'study_notes', title: 'Create study notes', group: 'Learning' },
  { id: 'quiz', title: 'Quiz & flashcards', group: 'Learning' },
  { id: 'eli5', title: 'Explain like I’m 10', group: 'Learning' },
  { id: 'ideas', title: 'Generate ideas', group: 'Productivity' },
  { id: 'document', title: 'Analyze documents', group: 'Productivity' },
  { id: 'extract', title: 'Extract key information', group: 'Productivity' },
  { id: 'organize', title: 'Organize information', group: 'Productivity' },
  { id: 'meeting_notes', title: 'Meeting recap & actions', group: 'Productivity' },
  { id: 'pros_cons', title: 'Decision & pros/cons', group: 'Productivity' },
  { id: 'code_helper', title: 'Code generator', group: 'Code & Tech' },
  { id: 'debug_code', title: 'Debug & fix code', group: 'Code & Tech' },
  { id: 'explain_code', title: 'Explain code', group: 'Code & Tech' },
  { id: 'daily_planner', title: 'Day & study planner', group: 'Daily Life' },
  { id: 'recipe_meal', title: 'Recipe & meal ideas', group: 'Daily Life' },
  { id: 'workout_wellness', title: 'Fitness & wellness plan', group: 'Daily Life' },
];

export interface HeaderProps {
  activeView: WorkspaceView;
  conversations: Conversation[];
  memories: MemoryItem[];
  documents: DocumentItem[];
  theme: ThemeMode;
  aiStatus: AiStatus;
  user: User | null;
  onToggleTheme: () => void;
  onCheckAiStatus: () => void;
  onNavigate: (view: WorkspaceView) => void;
  onSelectConversation: (id: string) => void;
  onSelectTool: (actionId: ActionId) => void;
  onOpenVoiceModal: () => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onLogout: () => void;
  onOpenMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  conversations,
  memories,
  documents,
  theme,
  aiStatus,
  user,
  onToggleTheme,
  onCheckAiStatus,
  onNavigate,
  onSelectConversation,
  onSelectTool,
  onOpenVoiceModal,
  onOpenLogin,
  onOpenRegister,
  onLogout,
  onOpenMobileMenu,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const activeCompanion = resolveUserCompanion(user);

  const results = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { chats: [], tools: [] };
    return {
      chats: conversations.filter(c => c.title.toLowerCase().includes(q)).slice(0, 4),
      tools: TOOL_SHORTCUTS.filter(
        t => t.title.toLowerCase().includes(q) || t.group.toLowerCase().includes(q)
      ).slice(0, 5),
    };
  }, [searchQuery, conversations]);

  const showResults =
    searchFocused &&
    searchQuery.trim().length > 0 &&
    (results.chats.length > 0 || results.tools.length > 0);

  return (
    <header className="relative h-14 px-4 sm:px-6 border-b border-[rgba(8,199,214,0.16)] bg-[#050A24]/92 backdrop-blur-md flex items-center justify-between gap-4 z-30 shrink-0 select-none">
      {/* Zone 1: Mobile Menu + Contextual Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="md:hidden p-2 rounded-lg text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#101B3D] cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap">
          <span className="hidden sm:inline text-[#7F93B0] font-medium">ELYA AI</span>
          <span aria-hidden="true" className="hidden sm:inline text-[#7F93B0]/60">/</span>
          <h1 className="font-semibold text-[#FFFFFF] truncate">
            {VIEW_LABELS[activeView]}
          </h1>
        </div>
      </div>

      {/* Zone 2: Live Workspace Search */}
      <div className="relative hidden sm:block flex-1 max-w-md">
        <Search className="w-3.5 h-3.5 text-[#7F93B0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search conversations or AI tools..."
          aria-label="Search conversations or AI tools"
          className="w-full bg-[#0A1233] border border-[rgba(8,199,214,0.18)] focus:border-[#08C7D6] rounded-xl pl-8 pr-8 py-1.5 text-xs text-[#FFFFFF] placeholder-[#7F93B0] focus:outline-none transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7F93B0] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {showResults && (
          <div className="absolute left-0 right-0 mt-2 rounded-xl bg-[#0A1233] border border-[rgba(8,199,214,0.28)] shadow-[0_20px_50px_rgba(2,2,30,0.82)] p-2 space-y-2 z-50">
            {results.chats.length > 0 && (
              <div className="space-y-0.5">
                <p className="px-2 py-1 text-[11px] font-semibold text-[#7F93B0]">Conversations</p>
                {results.chats.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onMouseDown={() => {
                      onSelectConversation(c.id);
                      setSearchQuery('');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-[#FFFFFF] hover:bg-[#17264D] truncate cursor-pointer"
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            )}
            {results.tools.length > 0 && (
              <div className="space-y-0.5">
                <p className="px-2 py-1 text-[11px] font-semibold text-[#7F93B0]">AI Tools</p>
                {results.tools.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onMouseDown={() => {
                      onSelectTool(t.id);
                      setSearchQuery('');
                    }}
                    className="w-full flex items-center justify-between gap-2 text-left px-2.5 py-1.5 rounded-lg text-xs text-[#FFFFFF] hover:bg-[#17264D] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-3.5 h-3.5 text-[#08C7D6] shrink-0" />
                      <span className="truncate">{t.title}</span>
                    </span>
                    <span className="text-[11px] text-[#7F93B0] shrink-0">{t.group}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Zone 3: Compact Actions & Profile */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenVoiceModal}
          aria-label="Quick Voice Assistant"
          title="Quick Voice Assistant (Ctrl+Shift+E)"
          className="p-2 rounded-lg text-[#B8C6D9] hover:text-[#08C7D6] hover:bg-[#101B3D] transition-colors cursor-pointer"
        >
          <Mic className="w-4 h-4" />
        </button>

        <Dropdown
          isOpen={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
          widthClass="w-72"
          trigger={
            <button
              type="button"
              onClick={() => setNotificationsOpen(prev => !prev)}
              aria-label="Notifications and status"
              title="Notifications"
              className="p-2 rounded-lg text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#101B3D] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
            </button>
          }
        >
          <div className="p-1.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#FFFFFF]">Workspace Summary</span>
              <Badge variant={aiStatus.online ? 'success' : 'danger'}>
                {aiStatus.online ? 'Online' : 'Offline'}
              </Badge>
            </div>
            <p className="text-xs text-[#B8C6D9] leading-relaxed">
              {aiStatus.statusText}
            </p>
            <div className="grid grid-cols-3 gap-2 text-center border-t border-b border-[rgba(184,198,217,0.12)] py-2.5">
              <div>
                <p className="text-sm font-semibold text-[#FFFFFF] tabular-nums">{conversations.length}</p>
                <p className="text-[11px] text-[#7F93B0]">Chats</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#FFFFFF] tabular-nums">{memories.length}</p>
                <p className="text-[11px] text-[#7F93B0]">Memories</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#FFFFFF] tabular-nums">{documents.length}</p>
                <p className="text-[11px] text-[#7F93B0]">Files</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onCheckAiStatus();
                onNavigate('settings');
                setNotificationsOpen(false);
              }}
              className="w-full py-2 rounded-lg bg-[#101B3D] hover:bg-[#17264D] border border-[rgba(8,199,214,0.22)] text-xs font-medium text-[#08C7D6] cursor-pointer transition-colors"
            >
              Manage AI Settings
            </button>
          </div>
        </Dropdown>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to standard navy' : 'Switch to deep midnight'}
          title={theme === 'dark' ? 'Standard Navy' : 'Deep Midnight'}
          className="p-2 rounded-lg text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#101B3D] transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <span aria-hidden="true" className="hidden sm:block w-px h-5 bg-[rgba(184,198,217,0.16)] mx-1" />

        {user ? (
          <Dropdown
            isOpen={profileOpen}
            onClose={() => setProfileOpen(false)}
            widthClass="w-60"
            trigger={
              <button
                type="button"
                onClick={() => setProfileOpen(prev => !prev)}
                className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-xl hover:bg-[#101B3D] border border-transparent hover:border-[rgba(8,199,214,0.22)] text-xs font-medium text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <img
                  src={user.avatar || activeCompanion.image}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-lg object-contain bg-[#101B3D]"
                />
                <span className="hidden sm:inline max-w-[96px] truncate">{user.name}</span>
              </button>
            }
          >
            <div className="p-1 space-y-1">
              <div className="px-2.5 py-2 border-b border-[rgba(184,198,217,0.12)] mb-1">
                <p className="text-xs font-semibold text-[#FFFFFF] truncate">{user.name}</p>
                <p className="text-[11px] text-[#7F93B0] font-mono truncate">
                  {user.accessId || 'Account'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onNavigate('profile');
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-[#FFFFFF] hover:bg-[#17264D] cursor-pointer"
              >
                <UserCircle2 className="w-3.5 h-3.5 text-[#08C7D6]" />
                <span>Profile & Account</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenLogin();
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D] cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Switch Account</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  setProfileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-rose-300 hover:bg-rose-950/40 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </Dropdown>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#FFFFFF] hover:bg-[#101B3D] transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="hidden sm:inline-flex px-3 py-1.5 rounded-lg bg-[#08C7D6] hover:bg-[#19D4E2] text-[#02023E] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Get Started
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
