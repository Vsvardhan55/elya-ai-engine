import React from 'react';
import {
  Cpu,
  Mic,
  Brain,
  FileText,
  User as UserIcon,
  LogOut,
  Sliders,
  Laptop,
  Code,
  PenTool,
  GraduationCap,
  MessageSquare,
  Palette,
  ChevronDown,
  Activity,
  Menu,
} from 'lucide-react';
import { AssistantMode, ModelInfo, User } from '../types';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';

interface NavbarProps {
  user: User | null;
  activeMode: AssistantMode;
  onSelectMode: (mode: AssistantMode) => void;
  activeModel: string;
  models: ModelInfo[];
  ollamaOnline: boolean;
  onToggleSidebar: () => void;
  onOpenModelSettings: () => void;
  onOpenVoice: () => void;
  onOpenMemory: () => void;
  onOpenDocuments: () => void;
  onOpenAuth: () => void;
  onOpenDesktopGuide: () => void;
  onLogout: () => void;
  memoryCount: number;
  documentCount: number;
  mascotExpression?: ElyaExpression;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activeMode,
  onSelectMode,
  activeModel,
  models,
  ollamaOnline,
  onToggleSidebar,
  onOpenModelSettings,
  onOpenVoice,
  onOpenMemory,
  onOpenDocuments,
  onOpenAuth,
  onOpenDesktopGuide,
  onLogout,
  memoryCount,
  documentCount,
  mascotExpression = 'happy',
}) => {
  const [profileDropdownOpen, setProfileDropdownOpen] = React.useState(false);
  const currentModelInfo = models.find(m => m.id === activeModel);

  const modes: Array<{ id: AssistantMode; label: string; icon: React.ReactNode }> = [
    { id: 'chat', label: 'Chat', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'coding', label: 'Coding', icon: <Code className="w-3.5 h-3.5" /> },
    { id: 'writing', label: 'Writing', icon: <PenTool className="w-3.5 h-3.5" /> },
    { id: 'learning', label: 'Learning', icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { id: 'document', label: 'Document', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'creative', label: 'Creative', icon: <Palette className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="h-14 border-b border-edge bg-surface/95 backdrop-blur-md px-4 flex items-center justify-between z-30 select-none">
      {/* Brand & Identity */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={onToggleSidebar}
          className="md:hidden p-1.5 rounded-lg text-slate-300 hover:text-violet-300 hover:bg-hover transition-colors cursor-pointer"
          title="Toggle Conversation History"
          aria-label="Toggle Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 group cursor-pointer" onClick={() => onSelectMode('chat')}>
          <div className="relative shrink-0">
            <ElyaMascot
              expression={mascotExpression}
              size={36}
              variant="badge"
              animated
              priority
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-surface pointer-events-none" />
          </div>
          <div className="flex flex-col">
            <span className="font-black text-base tracking-wide text-white leading-tight">
              ELYA AI
            </span>
            <span className="hidden sm:block text-[10px] text-violet-300 font-bold tracking-wide leading-none">
              Elf Companion
            </span>
          </div>
        </div>

        <span className="hidden lg:inline text-edge text-sm">/</span>

        {/* Specialized Modes Tabs */}
        <div className="hidden lg:flex items-center gap-1 p-1 bg-elevated border border-edge rounded-lg">
          {modes.map(mode => {
            const isActive = activeMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => onSelectMode(mode.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-emerald-500 text-white shadow-sm'
                    : 'text-slate-300 hover:text-violet-300 hover:bg-hover'
                }`}
              >
                {mode.icon}
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Actions & Model Status */}
      <div className="flex items-center gap-2">
        {/* Model Selector / Status Button */}
        <button
          onClick={onOpenModelSettings}
          className="flex items-center gap-2 px-3 py-1.5 bg-elevated hover:bg-hover border border-edge rounded-lg text-xs transition-colors cursor-pointer group"
          title="Configure Local Ollama & Cloud Model Routing"
        >
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                ollamaOnline ? 'bg-emerald-400' : 'bg-violet-400'
              }`}
            />
            <Cpu className="w-3.5 h-3.5 text-blue-400 group-hover:text-violet-300 transition-colors" />
            <span className="font-mono text-slate-100 font-semibold max-w-[130px] truncate">
              {currentModelInfo ? currentModelInfo.name : activeModel}
            </span>
          </div>
          <span className="text-[10px] text-emerald-300 bg-surface px-1.5 py-0.5 rounded border border-edge font-bold">
            {ollamaOnline ? 'Local' : 'Cloud'}
          </span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </button>

        {/* ELYA Voice Assistant Button */}
        <button
          onClick={onOpenVoice}
          className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600/25 via-emerald-500/20 to-violet-500/25 border border-emerald-400/45 hover:border-violet-400/70 text-emerald-300 hover:text-violet-200 text-xs font-bold transition-all cursor-pointer group"
          title="Open ELYA Voice Room (J.A.R.V.I.S. Voice Engine)"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-400" />
          </span>
          <Mic className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline">Voice Mode</span>
        </button>

        {/* Documents Intelligence Trigger */}
        <button
          onClick={onOpenDocuments}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-hover border border-edge text-slate-200 text-xs transition-colors cursor-pointer"
          title="Uploaded Documents & Semantic Knowledge"
        >
          <FileText className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-mono text-[11px] text-emerald-300 font-bold">{documentCount}</span>
        </button>

        {/* Memory Trigger */}
        <button
          onClick={onOpenMemory}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-hover border border-edge text-slate-200 text-xs transition-colors cursor-pointer"
          title="AI Memory & Long-term Context"
        >
          <Brain className="w-3.5 h-3.5 text-violet-400" />
          <span className="font-mono text-[11px] text-violet-300 font-bold">{memoryCount}</span>
        </button>

        {/* Desktop & Python Guide */}
        <button
          onClick={onOpenDesktopGuide}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-hover border border-edge text-blue-300 hover:text-violet-300 text-xs transition-colors cursor-pointer"
          title="Cross-platform Desktop Setup & Python Voice Service"
        >
          <Laptop className="w-3.5 h-3.5" />
        </button>

        {/* User Profile / Auth */}
        <div className="relative">
          {user ? (
            <div>
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-lg bg-elevated hover:bg-hover border border-edge text-xs cursor-pointer transition-colors"
              >
                <img
                  src={user.avatar || '/assets/aistudio/c5cdd587-fd43-48ae-af48-dc9a543199d0_7b41f465.png'}
                  alt={user.name}
                  onError={e => {
                    e.currentTarget.src = '/assets/aistudio/c5cdd587-fd43-48ae-af48-dc9a543199d0_7b41f465.png';
                  }}
                  className="w-6 h-6 rounded-md object-cover border border-blue-400/50"
                />
                <span className="hidden md:inline font-bold text-slate-100 text-xs max-w-[100px] truncate">
                  {user.name}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {profileDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 rounded-xl bg-surface border border-edge shadow-2xl p-2 z-50">
                    <div className="px-3 py-2 border-b border-edge">
                      <p className="text-sm font-extrabold text-white">{user.name}</p>
                      <p className="text-xs text-blue-300 font-mono truncate">{user.email}</p>
                    </div>

                    <div className="py-1">
                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onOpenMemory();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-hover rounded-lg transition-colors cursor-pointer text-left"
                      >
                        <Brain className="w-3.5 h-3.5 text-violet-400" />
                        <span>AI Memory & Preferences</span>
                      </button>

                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onOpenModelSettings();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-hover rounded-lg transition-colors cursor-pointer text-left"
                      >
                        <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Ollama & AI Parameters</span>
                      </button>

                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onOpenDesktopGuide();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-hover rounded-lg transition-colors cursor-pointer text-left"
                      >
                        <Activity className="w-3.5 h-3.5 text-blue-400" />
                        <span>Desktop & Voice Setup</span>
                      </button>
                    </div>

                    <div className="pt-1 border-t border-edge">
                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-violet-300 hover:bg-hover rounded-lg transition-colors cursor-pointer text-left"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
