import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Paperclip,
  Mic,
  Square,
  Copy,
  Check,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  FileText,
  X,
  Volume2,
  Plus,
  Trash2,
  Sparkles,
  MessageCircleHeart,
  FolderCog,
  ArrowLeft,
} from 'lucide-react';
import { Message, Conversation, DocumentItem } from '../types';
import { MarkdownView } from './MarkdownView';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';

interface ChatAreaProps {
  conversation: Conversation | null;
  messages: Message[];
  showHome: boolean;
  emptyViewKind: 'welcome' | 'new-chat' | 'empty';
  isIdle: boolean;
  isStreaming: boolean;
  streamingContent: string;
  streamError: string;
  onClearError: () => void;
  onEnterChat: () => void;
  onBackHome: () => void;
  onGoActions: () => void;
  onGoManage: () => void;
  onNewChat: () => void;
  onClearConversation: () => void;
  onSendMessage: (prompt: string) => void;
  onStopGeneration: () => void;
  onRegenerate: () => void;
  onFeedback: (messageId: string, feedback: 'like' | 'dislike') => void;
  onOpenDocuments: () => void;
  onOpenVoice: () => void;
  attachedDocument: DocumentItem | null;
  onRemoveAttachedDocument: () => void;
}

const STARTER_PROMPTS = [
  'Help me plan a calm, productive day',
  'Explain quantum computing in simple words',
  'Write a warm thank-you note to a teammate',
];

export const ChatArea: React.FC<ChatAreaProps> = ({
  conversation,
  messages,
  showHome,
  emptyViewKind,
  isIdle,
  isStreaming,
  streamingContent,
  streamError,
  onClearError,
  onEnterChat,
  onBackHome,
  onGoActions,
  onGoManage,
  onNewChat,
  onClearConversation,
  onSendMessage,
  onStopGeneration,
  onRegenerate,
  onFeedback,
  onOpenDocuments,
  onOpenVoice,
  attachedDocument,
  onRemoveAttachedDocument,
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [mascotPokeExpr, setMascotPokeExpr] = useState<ElyaExpression | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pokeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!showHome) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, streamingContent, isStreaming, showHome]);

  useEffect(() => {
    setConfirmClear(false);
  }, [conversation?.id, showHome]);

  useEffect(() => {
    return () => {
      if (pokeTimeoutRef.current) clearTimeout(pokeTimeoutRef.current);
    };
  }, []);

  const handleMascotTap = () => {
    const reactions: ElyaExpression[] = ['laughing', 'excited', 'happy', 'surprised'];
    const next = reactions[Math.floor(Math.random() * reactions.length)];
    setMascotPokeExpr(next);
    if (pokeTimeoutRef.current) clearTimeout(pokeTimeoutRef.current);
    pokeTimeoutRef.current = setTimeout(() => setMascotPokeExpr(null), 2600);
  };

  const handleSend = () => {
    if ((!input.trim() && !attachedDocument) || isStreaming) return;
    const prompt = input.trim();
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    if (showHome) {
      onEnterChat();
    }
    onSendMessage(prompt);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputResize = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const clean = text.replace(/```[\s\S]*?```/g, 'Code block omitted.').replace(/[#*`_]/g, '');
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const lastAssistantMsgId = [...messages].reverse().find(m => m.role === 'assistant')?.id;
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');

  // SIMPLE HOME SCREEN
  if (showHome) {
    const homeExpression: ElyaExpression = isIdle
      ? 'sleepy'
      : mascotPokeExpr || 'waving';

    return (
      <main className="flex-1 overflow-y-auto lavender-backdrop px-4 sm:px-6 py-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center space-y-6 animate-fadeIn">
          {/* Small cute animated AI avatar */}
          <ElyaMascot
            expression={homeExpression}
            size={116}
            animated
            priority
            onClick={handleMascotTap}
            title="Tap to say hi to ELYA"
          />

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-ink">
              Hey! I&apos;m ELYA 💜
            </h1>
            <p className="text-sm sm:text-base text-ink-muted font-medium max-w-md mx-auto">
              Your personal AI companion. What shall we do today?
            </p>
          </div>

          {/* Three main cards */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4 text-left pt-1">
            <button
              type="button"
              onClick={onEnterChat}
              className="group p-5 rounded-3xl bg-surface border border-edge hover:border-[#B8A1E3] shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col gap-3"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#B8A1E3]/25 dark:bg-[#B8A1E3]/20 text-cta flex items-center justify-center group-hover:scale-105 transition-transform">
                <MessageCircleHeart className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-ink">Chat with ELYA</h2>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  {messages.length > 0
                    ? 'Jump back into your conversation or start fresh.'
                    : 'Ask questions, brainstorm, or talk by voice.'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onGoActions}
              className="group p-5 rounded-3xl bg-surface border border-edge hover:border-[#F6C6D8] shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col gap-3"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#F6C6D8]/35 dark:bg-[#F6C6D8]/20 text-[#8b3f63] dark:text-[#F6C6D8] flex items-center justify-center group-hover:scale-105 transition-transform">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-ink">Explore AI Actions</h2>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  Summarize, explain, translate, write, polish, or analyze files.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onGoManage}
              className="group p-5 rounded-3xl bg-surface border border-edge hover:border-[#B9DDF5] shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col gap-3"
            >
              <div className="w-10 h-10 rounded-2xl bg-[#B9DDF5]/40 dark:bg-[#B9DDF5]/20 text-[#2e678c] dark:text-[#B9DDF5] flex items-center justify-center group-hover:scale-105 transition-transform">
                <FolderCog className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-ink">Manage My Space</h2>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  View chat history, AI memory, profile, theme, and status.
                </p>
              </div>
            </button>
          </div>

          {/* Quick message bar directly on home */}
          <div className="w-full max-w-2xl pt-2">
            {attachedDocument && (
              <div className="mb-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface border border-edge text-xs text-ink shadow-xs">
                <FileText className="w-3.5 h-3.5 text-cta" />
                <span className="font-bold truncate max-w-[200px]">{attachedDocument.name}</span>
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

            <div className="flex items-end gap-2 bg-surface border border-edge focus-within:border-[#B8A1E3] rounded-2xl p-2 shadow-sm transition-colors">
              <button
                type="button"
                onClick={onOpenDocuments}
                title="Attach document"
                aria-label="Attach document"
                className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer shrink-0"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenVoice}
                title="Voice input"
                aria-label="Open voice input"
                className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer shrink-0"
              >
                <Mic className="w-4 h-4" />
              </button>

              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInputResize}
                onKeyDown={handleKeyDown}
                placeholder="Ask ELYA anything..."
                rows={1}
                className="flex-1 bg-transparent py-2 px-1 text-sm text-ink placeholder-ink-muted focus:outline-none resize-none max-h-36 leading-relaxed"
              />

              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim() && !attachedDocument}
                aria-label="Send message"
                className="p-2.5 rounded-xl bg-gradient-to-r from-[#B8A1E3] via-[#D8B4E2] to-[#F6C6D8] hover:brightness-95 text-[#40334F] font-bold disabled:opacity-40 cursor-pointer shrink-0 transition-all shadow-xs"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const emptyChatExpression: ElyaExpression = isIdle
    ? 'sleepy'
    : mascotPokeExpr || (emptyViewKind === 'new-chat' ? 'excited' : 'happy');

  // MAIN USE CHAT WORKSPACE
  return (
    <main className="flex-1 flex flex-col h-full overflow-hidden lavender-backdrop">
      {/* Compact Workspace Bar */}
      <div className="px-4 sm:px-6 py-2.5 border-b border-edge bg-surface/75 backdrop-blur-sm flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer shrink-0"
            title="Back to Home"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Home</span>
          </button>

          <span className="text-ink-muted/50 select-none">/</span>

          <h2 className="text-xs sm:text-sm font-extrabold text-ink truncate">
            {conversation?.title || 'New Conversation'}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNewChat}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#B8A1E3]/30 to-[#F6C6D8]/30 hover:from-[#B8A1E3]/45 hover:to-[#F6C6D8]/45 border border-edge text-xs font-bold text-ink transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-cta" />
            <span>New chat</span>
          </button>

          {messages.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearConversation();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2.5 py-1.5 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-semibold text-ink cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer"
                title="Clear current conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          {messages.length === 0 && !isStreaming ? (
            <div className="py-12 flex flex-col items-center text-center space-y-5 animate-fadeIn">
              <ElyaMascot
                expression={emptyChatExpression}
                size={112}
                animated
                priority
                onClick={handleMascotTap}
                title="Tap ELYA"
              />
              <div className="space-y-1.5">
                <h3 className="text-lg font-extrabold text-ink">
                  {emptyViewKind === 'new-chat'
                    ? 'Fresh chat ready! What shall we explore?'
                    : 'Start a friendly chat with ELYA'}
                </h3>
                <p className="text-xs sm:text-sm text-ink-muted max-w-md">
                  Type a message below, attach a document, or tap the microphone to talk.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 max-w-xl">
                {STARTER_PROMPTS.map(prompt => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    className="px-3.5 py-2 rounded-2xl bg-surface hover:bg-hover border border-edge text-xs font-semibold text-ink transition-colors cursor-pointer shadow-xs"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map(msg => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="mt-1 shrink-0">
                      <ElyaMascot
                        expression="happy"
                        size={36}
                        variant="badge"
                        animated={false}
                      />
                    </div>
                  )}

                  <div className={`max-w-[88%] sm:max-w-[82%] space-y-1.5 ${isUser ? 'items-end' : ''}`}>
                    <div
                      className={`rounded-2xl px-4 py-3 ${
                        isUser
                          ? 'bg-[#B8A1E3]/25 dark:bg-[#B8A1E3]/20 border border-[#B8A1E3]/50 text-ink text-[15px] leading-relaxed whitespace-pre-wrap'
                          : 'bg-surface border border-edge text-ink shadow-xs'
                      }`}
                    >
                      {isUser ? msg.content : <MarkdownView content={msg.content} />}
                    </div>

                    {/* Assistant Response Toolbar */}
                    {!isUser && (
                      <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs text-ink-muted">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-hover hover:text-ink transition-colors cursor-pointer"
                          title="Copy response"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span className="text-emerald-700 dark:text-emerald-300 font-semibold">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSpeak(msg.content)}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-hover hover:text-ink transition-colors cursor-pointer"
                          title="Read aloud"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Speak</span>
                        </button>

                        {msg.id === lastAssistantMsgId && !isStreaming && (
                          <button
                            type="button"
                            onClick={onRegenerate}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-hover hover:text-ink transition-colors cursor-pointer"
                            title="Regenerate response"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Regenerate</span>
                          </button>
                        )}

                        <div className="flex items-center gap-0.5 ml-auto">
                          <button
                            type="button"
                            onClick={() => onFeedback(msg.id, 'like')}
                            aria-label="Helpful response"
                            className={`p-1 rounded-lg transition-colors cursor-pointer ${
                              msg.metadata?.feedback === 'like'
                                ? 'text-cta bg-elevated'
                                : 'hover:bg-hover hover:text-ink'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onFeedback(msg.id, 'dislike')}
                            aria-label="Not helpful response"
                            className={`p-1 rounded-lg transition-colors cursor-pointer ${
                              msg.metadata?.feedback === 'dislike'
                                ? 'text-rose-500 bg-elevated'
                                : 'hover:bg-hover hover:text-ink'
                            }`}
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Streaming Indicator */}
          {isStreaming && (
            <div className="flex gap-3 justify-start animate-fadeIn">
              <div className="mt-1 shrink-0">
                <ElyaMascot
                  expression="thinking"
                  size={36}
                  variant="badge"
                  isStreaming
                  animated
                />
              </div>
              <div className="max-w-[88%] sm:max-w-[82%] rounded-2xl bg-surface border border-edge px-4 py-3 text-ink shadow-xs">
                {streamingContent ? (
                  <MarkdownView content={streamingContent} />
                ) : (
                  <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted py-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#B8A1E3] animate-pulse" />
                    <span>ELYA is thinking...</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Friendly Error Display */}
          {streamError && !isStreaming && (
            <div className="p-4 rounded-2xl bg-surface border border-rose-300/70 dark:border-rose-700/60 shadow-sm flex items-start gap-3 animate-fadeIn">
              <ElyaMascot expression="crying" size={48} animated={false} />
              <div className="flex-1 min-w-0 space-y-2">
                <p className="text-xs sm:text-sm font-semibold text-ink leading-relaxed">
                  {streamError}
                </p>
                <div className="flex items-center gap-2">
                  {lastUserMsg && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearError();
                        onRegenerate();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      Try Again
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClearError}
                    className="px-3 py-1.5 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-semibold text-ink cursor-pointer transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Bottom Composer */}
      <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0">
        <div className="max-w-3xl mx-auto">
          {attachedDocument && (
            <div className="mb-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface border border-edge text-xs text-ink shadow-xs">
              <FileText className="w-3.5 h-3.5 text-cta" />
              <span className="font-bold truncate max-w-[220px]">{attachedDocument.name}</span>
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

          <div className="flex items-end gap-2 bg-surface border border-edge focus-within:border-[#B8A1E3] rounded-2xl p-2 shadow-sm transition-colors">
            <button
              type="button"
              onClick={onOpenDocuments}
              title="Attach document"
              aria-label="Attach document"
              className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer shrink-0"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenVoice}
              title="Voice input"
              aria-label="Voice input"
              className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer shrink-0"
            >
              <Mic className="w-4 h-4" />
            </button>

            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputResize}
              onKeyDown={handleKeyDown}
              placeholder="Message ELYA..."
              rows={1}
              className="flex-1 bg-transparent py-2 px-1 text-sm text-ink placeholder-ink-muted focus:outline-none resize-none max-h-40 leading-relaxed"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopGeneration}
                aria-label="Stop response"
                title="Stop generating"
                className="p-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shrink-0 transition-colors"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim() && !attachedDocument}
                aria-label="Send message"
                title="Send message"
                className="p-2.5 rounded-xl bg-gradient-to-r from-[#B8A1E3] via-[#D8B4E2] to-[#F6C6D8] hover:brightness-95 text-[#40334F] font-bold disabled:opacity-40 cursor-pointer shrink-0 transition-all shadow-xs"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
