import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Paperclip,
  Mic,
  FileText,
  X,
  MessageCircleHeart,
  Sparkles,
  BookOpen,
  Lightbulb,
  PenTool,
  Languages,
  ArrowRight,
  Clock,
  Brain,
  FolderOpen,
  Orbit,
} from 'lucide-react';
import { ActionId, Conversation, DocumentItem, MemoryItem, User } from '../types';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';
import { resolveUserCompanion } from '../data/companions';
import { CosmicBadge, CosmicButton, CosmicCard } from './cosmic';

interface HomeViewProps {
  user?: User | null;
  conversations: Conversation[];
  memories?: MemoryItem[];
  documents?: DocumentItem[];
  isIdle: boolean;
  attachedDocument: DocumentItem | null;
  onRemoveAttachedDocument: () => void;
  onOpenDocuments: () => void;
  onOpenVoice: () => void;
  onSendFromHome: (prompt: string) => void;
  onOpenConversation: (id: string) => void;
  onOpenAction: (actionId: ActionId) => void;
  onOpenUse: () => void;
  onOpenManageSection?: (section: 'history' | 'memory' | 'documents' | 'settings') => void;
}

const SUGGESTIONS: Array<{ label: string; prompt?: string; actionId?: ActionId }> = [
  { label: 'Help me write something.', actionId: 'write' },
  { label: 'Explain a difficult topic.', actionId: 'explain' },
  { label: 'Summarize a document.', actionId: 'document' },
  { label: 'Give me creative ideas.', actionId: 'ideas' },
  { label: 'Translate something.', actionId: 'translate' },
  { label: "Let's have a conversation.", prompt: "Hi ELYA! Let's have a friendly chat today." },
];

const QUICK_SHORTCUTS: Array<{
  key: string;
  actionId?: ActionId;
  title: string;
  subtitle: string;
  tint: string;
  icon: React.ReactNode;
}> = [
  {
    key: 'chat',
    title: 'Chat with ELYA.',
    subtitle: 'Talk naturally, ask questions, or think out loud',
    tint: 'bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-violet-200',
    icon: <MessageCircleHeart className="w-4 h-4" />,
  },
  {
    key: 'write',
    actionId: 'write',
    title: 'Write Something.',
    subtitle: 'Draft emails, notes, captions, or polish grammar',
    tint: 'bg-[#D946EF]/20 border border-[#D946EF]/40 text-fuchsia-200',
    icon: <PenTool className="w-4 h-4" />,
  },
  {
    key: 'explain',
    actionId: 'explain',
    title: 'Learn Something New.',
    subtitle: 'Simple explanations and clear study notes',
    tint: 'bg-[#22D3EE]/20 border border-[#22D3EE]/40 text-cyan-200',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    key: 'document',
    actionId: 'document',
    title: 'Summarize Documents.',
    subtitle: 'Upload files and get fast summaries or key answers',
    tint: 'bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-sky-200',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    key: 'translate',
    actionId: 'translate',
    title: 'Translate Languages.',
    subtitle: 'Natural translations across everyday languages',
    tint: 'bg-[#22D3EE]/20 border border-[#22D3EE]/40 text-cyan-200',
    icon: <Languages className="w-4 h-4" />,
  },
  {
    key: 'ideas',
    actionId: 'ideas',
    title: 'Explore Ideas.',
    subtitle: 'Brainstorm fresh plans, creative topics, and solutions',
    tint: 'bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-violet-200',
    icon: <Lightbulb className="w-4 h-4" />,
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  user,
  conversations,
  memories = [],
  documents = [],
  isIdle,
  attachedDocument,
  onRemoveAttachedDocument,
  onOpenDocuments,
  onOpenVoice,
  onSendFromHome,
  onOpenConversation,
  onOpenAction,
  onOpenUse,
  onOpenManageSection,
}) => {
  const [input, setInput] = useState('');
  const [pokeExpression, setPokeExpression] = useState<ElyaExpression | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pokeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (pokeTimerRef.current) clearTimeout(pokeTimerRef.current);
    };
  }, []);

  const handleMascotTap = () => {
    const reactions: ElyaExpression[] = ['happy', 'excited', 'laughing', 'surprised'];
    setPokeExpression(reactions[Math.floor(Math.random() * reactions.length)]);
    if (pokeTimerRef.current) clearTimeout(pokeTimerRef.current);
    pokeTimerRef.current = setTimeout(() => setPokeExpression(null), 2500);
  };

  const handleSend = () => {
    if (!input.trim() && !attachedDocument) return;
    const text = input.trim();
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    onSendFromHome(text);
  };

  const recentConversations = conversations.slice(0, 3);
  const activeMascotExpression: ElyaExpression = isIdle ? 'sleepy' : pokeExpression || 'waving';
  const activeCompanion = resolveUserCompanion(user);
  const heroCompanionSrc =
    user && !isIdle && !pokeExpression ? user.avatar || activeCompanion.image : undefined;

  return (
    <main className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="max-w-5xl mx-auto space-y-7 animate-fadeIn">
        {/* Hero Greeting + Cute Cosmic Mascot + Composer */}
        <section className="flex flex-col items-center text-center space-y-5 pt-1">
          <div className="relative flex flex-col items-center">
            <ElyaMascot
              expression={activeMascotExpression}
              customSrc={heroCompanionSrc}
              customAlt={`${activeCompanion.name} companion`}
              size={126}
              animated
              priority
              onClick={handleMascotTap}
              title="Tap to say hi to ELYA"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none -mt-3 w-36 h-3 rounded-full bg-gradient-to-r from-[#22D3EE]/35 via-[#8B5CF6]/45 to-[#D946EF]/35 blur-md"
            />
          </div>

          <div className="space-y-2 max-w-xl mx-auto">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight cosmic-text-gradient">
              Hey! I&apos;m ELYA
            </h1>
            <p className="text-sm sm:text-base text-[#F8FAFC] font-bold">
              Your cosmic personal AI companion, ready to make every day clearer.
            </p>
            <p className="text-xs sm:text-sm text-[#A5B4CC] leading-relaxed">
              Ask questions, explore ideas, create content, understand documents, or talk aloud across your unified space.
            </p>
            {user && (
              <p className="text-xs font-semibold text-[#22D3EE] pt-0.5">
                {activeCompanion.name} ({activeCompanion.category}) · &ldquo;{activeCompanion.welcomeMessage}&rdquo;
              </p>
            )}
          </div>

          {/* Large Cosmic Prompt Composer */}
          <div className="w-full max-w-2xl space-y-3">
            {attachedDocument && (
              <CosmicBadge variant="cyan">
                <FileText className="w-3.5 h-3.5" />
                <span className="truncate max-w-[240px]">{attachedDocument.name}</span>
                <button
                  type="button"
                  onClick={onRemoveAttachedDocument}
                  aria-label="Remove attached document"
                  className="hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </CosmicBadge>
            )}

            <CosmicCard
              glow="violet"
              className="flex items-end gap-2 p-2.5 sm:p-3 focus-within:border-[#22D3EE]/70 transition-colors"
            >
              <button
                type="button"
                onClick={onOpenDocuments}
                title="Attach document"
                aria-label="Attach document"
                className="p-2.5 rounded-2xl text-[#A5B4CC] hover:text-[#22D3EE] hover:bg-[#231E46] transition-colors cursor-pointer shrink-0"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenVoice}
                title="Talk with ELYA"
                aria-label="Voice input"
                className="p-2.5 rounded-2xl text-[#A5B4CC] hover:text-[#D946EF] hover:bg-[#231E46] transition-colors cursor-pointer shrink-0"
              >
                <Mic className="w-4 h-4" />
              </button>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask ELYA anything, paste text, or launch an idea..."
                rows={2}
                className="flex-1 bg-transparent py-2 px-1 text-sm sm:text-[15px] text-[#F8FAFC] placeholder-[#718096] focus:outline-none resize-none max-h-40 leading-relaxed"
              />

              <CosmicButton
                type="button"
                variant="primary"
                size="md"
                onClick={handleSend}
                disabled={!input.trim() && !attachedDocument}
                aria-label="Send message to ELYA"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Ask ELYA</span>
              </CosmicButton>
            </CosmicCard>

            {/* Quick Suggestion Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {SUGGESTIONS.map(s => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => {
                    if (s.actionId) {
                      onOpenAction(s.actionId);
                    } else if (s.prompt) {
                      onSendFromHome(s.prompt);
                    }
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-[#17142D]/80 hover:bg-[#231E48] border border-[rgba(139,92,246,0.26)] hover:border-cyan-400/50 text-xs font-semibold text-[#F8FAFC] transition-all cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Glowing Cosmic Statistics Strip */}
        <section aria-label="Workspace overview" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <CosmicCard
            variant="interactive"
            glow="cyan"
            onClick={() => onOpenManageSection?.('history')}
            className="p-4 flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#22D3EE]/15 border border-[#22D3EE]/40 flex items-center justify-center text-[#22D3EE] shrink-0">
              <MessageCircleHeart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-black text-[#F8FAFC] tabular-nums leading-none">
                {conversations.length}
              </p>
              <p className="text-xs text-[#A5B4CC] mt-1 truncate">Conversations</p>
            </div>
          </CosmicCard>

          <CosmicCard
            variant="interactive"
            glow="violet"
            onClick={() => onOpenManageSection?.('memory')}
            className="p-4 flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/45 flex items-center justify-center text-violet-300 shrink-0">
              <Brain className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-black text-[#F8FAFC] tabular-nums leading-none">
                {memories.length}
              </p>
              <p className="text-xs text-[#A5B4CC] mt-1 truncate">Saved Memories</p>
            </div>
          </CosmicCard>

          <CosmicCard
            variant="interactive"
            glow="none"
            onClick={() => onOpenManageSection?.('documents')}
            className="p-4 flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#3B82F6]/20 border border-[#3B82F6]/45 flex items-center justify-center text-sky-300 shrink-0">
              <FolderOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-black text-[#F8FAFC] tabular-nums leading-none">
                {documents.length}
              </p>
              <p className="text-xs text-[#A5B4CC] mt-1 truncate">Documents</p>
            </div>
          </CosmicCard>

          <CosmicCard
            variant="interactive"
            glow="magenta"
            onClick={() => onOpenManageSection?.('settings')}
            className="p-4 flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#D946EF]/18 border border-[#D946EF]/40 flex items-center justify-center text-fuchsia-300 shrink-0">
              <Orbit className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-[#F8FAFC] truncate leading-tight">
                {activeCompanion.name}
              </p>
              <p className="text-xs text-[#A5B4CC] mt-0.5 truncate">{activeCompanion.category}</p>
            </div>
          </CosmicCard>
        </section>

        {/* Bottom Overview: Recent Conversations + 6 Quick Shortcut Cards */}
        <section className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Recently Used Conversations (2 cols) */}
          <CosmicCard className="lg:col-span-2 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#F8FAFC] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#22D3EE]" />
                  <span>Recent Conversations</span>
                </h2>
                <button
                  type="button"
                  onClick={onOpenUse}
                  className="text-xs font-bold text-[#22D3EE] hover:underline cursor-pointer"
                >
                  Open Chat
                </button>
              </div>

              {recentConversations.length === 0 ? (
                <div className="p-5 rounded-2xl bg-[#0B1026]/80 border border-[rgba(139,92,246,0.2)] text-center space-y-3">
                  <p className="text-xs text-[#A5B4CC]">
                    No conversations yet. Start chatting with ELYA whenever you&apos;re ready!
                  </p>
                  <CosmicButton type="button" size="sm" onClick={onOpenUse}>
                    <MessageCircleHeart className="w-3.5 h-3.5" />
                    <span>Start First Chat</span>
                  </CosmicButton>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentConversations.map(conv => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => onOpenConversation(conv.id)}
                      className="w-full p-3 rounded-2xl bg-[#0B1026]/85 hover:bg-[#1E1A40] border border-[rgba(139,92,246,0.22)] hover:border-cyan-400/50 text-left transition-all cursor-pointer flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#F8FAFC] truncate">{conv.title}</p>
                        <p className="text-[11px] text-[#A5B4CC] mt-0.5 tabular-nums">
                          {new Date(conv.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#718096] group-hover:text-[#22D3EE] shrink-0 transition-colors" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <CosmicButton
              type="button"
              variant="secondary"
              size="md"
              onClick={onOpenVoice}
              className="w-full"
            >
              <Mic className="w-3.5 h-3.5 text-[#D946EF]" />
              <span>Start Voice Conversation</span>
            </CosmicButton>
          </CosmicCard>

          {/* 6 Functional Quick Action Shortcut Cards (3 cols) */}
          <CosmicCard className="lg:col-span-3 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[#F8FAFC] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#8B5CF6]" />
                <span>Quick Actions</span>
              </h2>
              <button
                type="button"
                onClick={() => onOpenAction('summarize')}
                className="text-xs font-bold text-[#22D3EE] hover:underline cursor-pointer"
              >
                All AI Tools
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {QUICK_SHORTCUTS.map(card => (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => (card.actionId ? onOpenAction(card.actionId) : onOpenUse())}
                  className="group p-3.5 rounded-2xl bg-[#0B1026]/80 hover:bg-[#1E1A42] border border-[rgba(139,92,246,0.22)] hover:border-cyan-400/50 text-left transition-all cursor-pointer flex flex-col gap-2"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.tint} group-hover:scale-105 transition-transform`}>
                    {card.icon}
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-extrabold text-[#F8FAFC]">{card.title}</p>
                    <p className="text-[11px] text-[#A5B4CC] mt-0.5 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </CosmicCard>
        </section>
      </div>
    </main>
  );
};
