import React from 'react';
import {
  Sparkles,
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
} from 'lucide-react';
import { AssistantMode, ModelInfo, User } from '../types';

interface NavbarProps {
  user: User | null;
  activeMode: AssistantMode;
  onSelectMode: (mode: AssistantMode) => void;
  activeModel: string;
  models: ModelInfo[];
  ollamaOnline: boolean;
  onOpenModelSettings: () => void;
  onOpenVoice: () => void;
  onOpenMemory: () => void;
  onOpenDocuments: () => void;
  onOpenAuth: () => void;
  onOpenDesktopGuide: () => void;
  onLogout: () => void;
  memoryCount: number;
  documentCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activeMode,
  onSelectMode,
  activeModel,
  models,
  ollamaOnline,
  onOpenModelSettings,
  onOpenVoice,
  onOpenMemory,
  onOpenDocuments,
  onOpenAuth,
  onOpenDesktopGuide,
  onLogout,
  memoryCount,
  documentCount,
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
    <header className="h-14 border-b border-neutral-800/80 bg-neutral-950/80 backdrop-blur-md px-4 flex items-center justify-between z-30 select-none">
      {/* Brand & Identity */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5 group cursor-pointer" onClick={() => onSelectMode('chat')}>
          <div className="relative w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-indigo-600 p-[1.5px] shadow-lg shadow-cyan-500/20">
            <div className="w-full h-full bg-neutral-950 rounded-[7px] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform duration-300" />
            </div>
            {/* Pulsing online core dot */}
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cyan-400 animate-pulse ring-2 ring-neutral-950" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-wider bg-gradient-to-r from-neutral-100 via-neutral-200 to-cyan-300 bg-clip-text text-transparent">
                ELYA
              </span>
              <span className="text-[10px] font-mono uppercase px-1 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/50 text-cyan-400 font-bold tracking-widest">
                AI
              </span>
            </div>
          </div>
        </div>

        <span className="hidden sm:inline text-neutral-700 text-sm">/</span>

        {/* Specialized Modes Tabs */}
        <div className="hidden lg:flex items-center gap-1 p-0.5 bg-neutral-900/90 border border-neutral-800 rounded-lg">
          {modes.map(mode => {
            const isActive = activeMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => onSelectMode(mode.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  isActive
                    ? 'bg-neutral-800 text-cyan-300 shadow-sm border border-neutral-700/80 font-semibold'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-850'
                }`}
              >
                {mode.icon}
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Center/Right Actions & Model Status */}
      <div className="flex items-center gap-2">
        {/* Model Selector / Status Button */}
        <button
          onClick={onOpenModelSettings}
          className="flex items-center gap-2 px-3 py-1.5 bg-neutral-900/90 hover:bg-neutral-850 border border-neutral-800 rounded-lg text-xs transition-colors cursor-pointer group"
          title="Configure Local Ollama & Cloud Model Routing"
        >
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                ollamaOnline ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]' : 'bg-cyan-400'
              }`}
            />
            <Cpu className="w-3.5 h-3.5 text-neutral-400 group-hover:text-cyan-400 transition-colors" />
            <span className="font-mono text-neutral-200 font-medium max-w-[130px] truncate">
              {currentModelInfo ? currentModelInfo.name : activeModel}
            </span>
          </div>
          <span className="text-[10px] text-neutral-500 bg-neutral-950 px-1.5 py-0.5 rounded border border-neutral-800/80">
            {ollamaOnline ? 'Local' : 'Cloud'}
          </span>
          <ChevronDown className="w-3 h-3 text-neutral-500" />
        </button>

        {/* ELYA Voice Assistant Button (J.A.R.V.I.S. Mode) */}
        <button
          onClick={onOpenVoice}
          className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-950/70 to-blue-950/70 border border-cyan-700/50 hover:border-cyan-500 text-cyan-300 text-xs font-semibold shadow-md shadow-cyan-950/40 transition-all cursor-pointer group"
          title="Open ELYA Voice Room (J.A.R.V.I.S. Voice Engine)"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
          </span>
          <Mic className="w-3.5 h-3.5 text-cyan-300 group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline">Voice Mode</span>
        </button>

        {/* Documents Intelligence Trigger */}
        <button
          onClick={onOpenDocuments}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-850 border border-neutral-800 text-neutral-300 text-xs transition-colors cursor-pointer"
          title="Uploaded Documents & Semantic Knowledge"
        >
          <FileText className="w-3.5 h-3.5 text-neutral-400" />
          <span className="font-mono text-[11px] text-neutral-400 font-semibold">{documentCount}</span>
        </button>

        {/* Memory Trigger */}
        <button
          onClick={onOpenMemory}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-850 border border-neutral-800 text-neutral-300 text-xs transition-colors cursor-pointer"
          title="AI Memory & Long-term Context"
        >
          <Brain className="w-3.5 h-3.5 text-neutral-400" />
          <span className="font-mono text-[11px] text-cyan-400 font-semibold">{memoryCount}</span>
        </button>

        {/* Desktop & Python Guide */}
        <button
          onClick={onOpenDesktopGuide}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-850 border border-neutral-800 text-neutral-300 text-xs transition-colors cursor-pointer"
          title="Cross-platform Desktop Setup & Python Voice Service"
        >
          <Laptop className="w-3.5 h-3.5 text-neutral-400" />
        </button>

        {/* User Profile / Auth */}
        <div className="relative">
          {user ? (
            <div>
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-lg bg-neutral-900/90 hover:bg-neutral-850 border border-neutral-800 text-xs cursor-pointer transition-colors"
              >
                <img
                  src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=128&q=80'}
                  alt={user.name}
                  className="w-6 h-6 rounded-md object-cover border border-neutral-700"
                />
                <span className="hidden md:inline font-medium text-neutral-200 text-xs max-w-[100px] truncate">
                  {user.name}
                </span>
                <ChevronDown className="w-3 h-3 text-neutral-500" />
              </button>

              {profileDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 rounded-xl bg-neutral-900/95 border border-neutral-800 shadow-2xl p-2 z-50 backdrop-blur-xl">
                    <div className="px-3 py-2 border-b border-neutral-800">
                      <p className="text-sm font-semibold text-neutral-100">{user.name}</p>
                      <p className="text-xs text-neutral-400 font-mono truncate">{user.email}</p>
                    </div>

                    <div className="py-1">
                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onOpenMemory();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer text-left"
                      >
                        <Brain className="w-3.5 h-3.5 text-cyan-400" />
                        <span>AI Memory & Preferences</span>
                      </button>

                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onOpenModelSettings();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer text-left"
                      >
                        <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Ollama & AI Parameters</span>
                      </button>

                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onOpenDesktopGuide();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer text-left"
                      >
                        <Activity className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Desktop & Voice Setup</span>
                      </button>
                    </div>

                    <div className="pt-1 border-t border-neutral-800">
                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-400 hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer text-left"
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
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 text-xs font-medium text-neutral-200 cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5 text-cyan-400" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
