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
} from 'lucide-react';
import { ActionId, Conversation, DocumentItem } from '../types';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';

interface HomeViewProps {
  conversations: Conversation[];
  isIdle: boolean;
  attachedDocument: DocumentItem | null;
  onRemoveAttachedDocument: () => void;
  onOpenDocuments: () => void;
  onOpenVoice: () => void;
  onSendFromHome: (prompt: string) => void;
  onOpenConversation: (id: string) => void;
  onOpenAction: (actionId: ActionId) => void;
  onOpenUse: () => void;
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
  id: ActionId;
  title: string;
  subtitle: string;
  tint: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'write',
    title: 'Write & Polish',
    subtitle: 'Draft emails, notes, captions, or fix grammar',
    tint: 'bg-[#B8A1E3]/25 text-cta',
    icon: <PenTool className="w-4 h-4" />,
  },
  {
    id: 'explain',
    title: 'Learn & Summarize',
    subtitle: 'Explain topics simply, create study notes, or translate',
    tint: 'bg-[#B9DDF5]/45 dark:bg-[#B9DDF5]/20 text-[#2b6287] dark:text-[#B9DDF5]',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    id: 'ideas',
    title: 'Brainstorm Ideas',
    subtitle: 'Spark fresh creative concepts and structured plans',
    tint: 'bg-[#F6C6D8]/40 dark:bg-[#F6C6D8]/20 text-[#8b3f63] dark:text-[#F6C6D8]',
    icon: <Lightbulb className="w-4 h-4" />,
  },
  {
    id: 'document',
    title: 'Understand Documents',
    subtitle: 'Upload PDF, TXT, or Markdown and ask questions',
    tint: 'bg-[#B8E6D0]/55 dark:bg-[#B8E6D0]/20 text-[#225a41] dark:text-[#B8E6D0]',
    icon: <Sparkles className="w-4 h-4" />,
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  conversations,
  isIdle,
  attachedDocument,
  onRemoveAttachedDocument,
  onOpenDocuments,
  onOpenVoice,
  onSendFromHome,
  onOpenConversation,
  onOpenAction,
  onOpenUse,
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

  return (
    <main className="flex-1 overflow-y-auto lavender-backdrop px-4 sm:px-6 py-8 sm:py-10">
      <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
        {/* Hero Greeting + Cute Animated Mascot + Large Chat Input */}
        <section className="flex flex-col items-center text-center space-y-5 pt-2">
          <ElyaMascot
            expression={activeMascotExpression}
            size={122}
            animated
            priority
            onClick={handleMascotTap}
            title="Tap to say hi to ELYA"
          />

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-ink">
              Hey! I&apos;m ELYA 💜
            </h1>
            <p className="text-sm sm:text-base text-ink-muted font-medium max-w-lg mx-auto">
              Your little AI companion, ready to help with anything.
            </p>
          </div>

          {/* Large Welcome Chat Input */}
          <div className="w-full max-w-2xl space-y-3">
            {attachedDocument && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface border border-edge text-xs text-ink shadow-xs">
                <FileText className="w-3.5 h-3.5 text-cta" />
                <span className="font-bold truncate max-w-[240px]">{attachedDocument.name}</span>
                <button
                  type="button"
                  onClick={onRemoveAttachedDocument}
                  aria-label="Remove attached document"
                  className="text-ink-muted hover:text-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2 bg-surface border border-edge focus-within:border-[#B8A1E3] rounded-3xl p-2.5 sm:p-3 shadow-md transition-colors">
              <button
                type="button"
                onClick={onOpenDocuments}
                title="Attach document"
                aria-label="Attach document"
                className="p-2.5 rounded-2xl text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer shrink-0"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenVoice}
                title="Talk with ELYA"
                aria-label="Voice input"
                className="p-2.5 rounded-2xl text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer shrink-0"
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
                placeholder="Ask ELYA anything, paste text, or share an idea..."
                rows={2}
                className="flex-1 bg-transparent py-2 px-1 text-sm sm:text-[15px] text-ink placeholder-ink-muted focus:outline-none resize-none max-h-40 leading-relaxed"
              />

              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim() && !attachedDocument}
                aria-label="Send message to ELYA"
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#B8A1E3] via-[#D8B4E2] to-[#F6C6D8] hover:brightness-95 text-[#40334F] text-xs font-extrabold disabled:opacity-40 cursor-pointer shrink-0 transition-all shadow-xs"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Ask ELYA</span>
              </button>
            </div>

            {/* Quick Suggestion Buttons */}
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
                  className="px-3.5 py-2 rounded-2xl bg-surface/90 hover:bg-hover border border-edge text-xs font-semibold text-ink transition-colors cursor-pointer shadow-xs"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom 2-Column Overview: Recent Conversations + Useful AI Action Shortcuts */}
        <section className="grid grid-cols-1 lg:grid-cols-5 gap-6 pt-2">
          {/* Recently Used Conversations (2 cols) */}
          <div className="lg:col-span-2 p-5 rounded-3xl bg-surface border border-edge shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cta" />
                  <span>Recent Conversations</span>
                </h2>
                <button
                  type="button"
                  onClick={onOpenUse}
                  className="text-xs font-bold text-cta hover:underline cursor-pointer"
                >
                  Open Chat
                </button>
              </div>

              {recentConversations.length === 0 ? (
                <div className="p-5 rounded-2xl bg-elevated/60 border border-edge text-center space-y-2">
                  <p className="text-xs text-ink-muted">
                    No conversations yet. Start chatting with ELYA whenever you&apos;re ready!
                  </p>
                  <button
                    type="button"
                    onClick={onOpenUse}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cta text-white text-xs font-bold cursor-pointer"
                  >
                    <MessageCircleHeart className="w-3.5 h-3.5" />
                    <span>Start First Chat</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentConversations.map(conv => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => onOpenConversation(conv.id)}
                      className="w-full p-3 rounded-2xl bg-elevated/70 hover:bg-hover border border-edge text-left transition-colors cursor-pointer flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink truncate">{conv.title}</p>
                        <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">
                          {new Date(conv.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-cta shrink-0 transition-colors" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenVoice}
              className="w-full py-2.5 px-4 rounded-2xl bg-elevated hover:bg-hover border border-edge text-xs font-bold text-ink flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Mic className="w-3.5 h-3.5 text-cta" />
              <span>Start Voice Conversation</span>
            </button>
          </div>

          {/* Useful AI Action Shortcuts (3 cols) */}
          <div className="lg:col-span-3 p-5 rounded-3xl bg-surface border border-edge shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
                <Languages className="w-4 h-4 text-cta" />
                <span>Useful AI Shortcuts</span>
              </h2>
              <button
                type="button"
                onClick={() => onOpenAction('summarize')}
                className="text-xs font-bold text-cta hover:underline cursor-pointer"
              >
                Explore All Tools
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_SHORTCUTS.map(card => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onOpenAction(card.id)}
                  className="group p-4 rounded-2xl bg-elevated/60 hover:bg-hover border border-edge text-left transition-all cursor-pointer flex flex-col gap-2.5"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.tint} group-hover:scale-105 transition-transform`}>
                    {card.icon}
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-extrabold text-ink">{card.title}</p>
                    <p className="text-[11px] text-ink-muted mt-0.5 leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};
