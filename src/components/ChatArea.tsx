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
  VolumeX,
  Plus,
  Trash2,
  Sparkles,
  MessageCircleHeart,
  Edit3,
  History,
} from 'lucide-react';
import { ActionId, Conversation, DocumentItem, Message } from '../types';
import { MarkdownView } from './MarkdownView';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';
import { ActionsPanel } from './ActionsPanel';

interface ChatAreaProps {
  conversation: Conversation | null;
  conversations: Conversation[];
  messages: Message[];
  useSubView: 'chat' | 'tools';
  selectedActionId: ActionId | null;
  onChangeUseSubView: (view: 'chat' | 'tools', actionId?: ActionId | null) => void;
  emptyViewKind: 'welcome' | 'new-chat' | 'empty';
  isIdle: boolean;
  isStreaming: boolean;
  streamingContent: string;
  streamError: string;
  onClearError: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onClearConversation: () => void;
  onSendMessage: (prompt: string) => void;
  onEditAndResend: (messageId: string, updatedContent: string) => void;
  onStopGeneration: () => void;
  onRegenerate: () => void;
  onFeedback: (messageId: string, feedback: 'like' | 'dislike') => void;
  onOpenDocuments: () => void;
  onOpenVoice: () => void;
  attachedDocument: DocumentItem | null;
  onRemoveAttachedDocument: () => void;
  documents: DocumentItem[];
  onDocumentUploaded: (doc: DocumentItem) => void;
  onContinueActionInChat: (title: string, userPrompt: string, assistantReply: string) => void;
  voiceSpeed?: number;
}

const STARTER_PROMPTS = [
  'Help me plan a calm, productive day',
  'Explain quantum computing in simple words',
  'Write a warm thank-you note to a teammate',
];

export const ChatArea: React.FC<ChatAreaProps> = ({
  conversation,
  conversations,
  messages,
  useSubView,
  selectedActionId,
  onChangeUseSubView,
  emptyViewKind,
  isIdle,
  isStreaming,
  streamingContent,
  streamError,
  onClearError,
  onNewChat,
  onSelectConversation,
  onClearConversation,
  onSendMessage,
  onEditAndResend,
  onStopGeneration,
  onRegenerate,
  onFeedback,
  onOpenDocuments,
  onOpenVoice,
  attachedDocument,
  onRemoveAttachedDocument,
  documents,
  onDocumentUploaded,
  onContinueActionInChat,
  voiceSpeed = 1.0,
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [mascotPokeExpr, setMascotPokeExpr] = useState<ElyaExpression | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pokeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (useSubView === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, streamingContent, isStreaming, useSubView]);

  useEffect(() => {
    setConfirmClear(false);
    setEditingMsgId(null);
    setHistoryOpen(false);
  }, [conversation?.id]);

  useEffect(() => {
    return () => {
      if (pokeTimeoutRef.current) clearTimeout(pokeTimeoutRef.current);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const handleMascotTap = () => {
    const reactions: ElyaExpression[] = ['laughing', 'excited', 'happy', 'surprised'];
    setMascotPokeExpr(reactions[Math.floor(Math.random() * reactions.length)]);
    if (pokeTimeoutRef.current) clearTimeout(pokeTimeoutRef.current);
    pokeTimeoutRef.current = setTimeout(() => setMascotPokeExpr(null), 2600);
  };

  const handleSend = () => {
    if ((!input.trim() && !attachedDocument) || isStreaming) return;
    const prompt = input.trim();
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    onSendMessage(prompt);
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

  const handleToggleSpeak = (msgId: string, text: string) => {
    if (!('speechSynthesis' in window)) return;

    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const clean = text.replace(/```[\s\S]*?```/g, 'Code block omitted.').replace(/[#*`_]/g, '');
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = voiceSpeed;
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const lastAssistantMsgId = [...messages].reverse().find(m => m.role === 'assistant')?.id;
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
  const emptyChatExpression: ElyaExpression = isIdle
    ? 'sleepy'
    : mascotPokeExpr || (emptyViewKind === 'new-chat' ? 'excited' : 'happy');

  return (
    <main className="flex-1 flex flex-col h-full overflow-hidden lavender-backdrop relative">
      {/* Compact Workspace Toolbar */}
      <div className="px-4 sm:px-6 py-2.5 border-b border-edge bg-surface/80 backdrop-blur-sm flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2 min-w-0">
          {/* Chat vs AI Tools toggle inside USE */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-elevated border border-edge shrink-0">
            <button
              type="button"
              onClick={() => onChangeUseSubView('chat')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                useSubView === 'chat'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <MessageCircleHeart className="w-3.5 h-3.5 text-cta" />
              <span>Chat</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeUseSubView('tools', selectedActionId)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                useSubView === 'tools'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-cta" />
              <span>AI Tools</span>
            </button>
          </div>

          {useSubView === 'chat' && (
            <h2 className="hidden md:block text-xs sm:text-sm font-extrabold text-ink truncate max-w-[260px]">
              {conversation?.title || 'New Conversation'}
            </h2>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Quick Conversation History Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setHistoryOpen(prev => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-bold text-ink transition-colors cursor-pointer"
              title="Recent conversations"
            >
              <History className="w-3.5 h-3.5 text-cta" />
              <span className="hidden sm:inline">History</span>
            </button>

            {historyOpen && (
              <div className="absolute right-0 mt-2 w-72 max-h-80 overflow-y-auto rounded-2xl bg-surface border border-edge shadow-xl p-2 space-y-1 z-30">
                <div className="px-2 py-1 text-[11px] font-extrabold text-ink-muted">
                  Recent Conversations ({conversations.length})
                </div>
                {conversations.length === 0 ? (
                  <p className="px-2 py-3 text-xs text-ink-muted">No saved chats yet.</p>
                ) : (
                  conversations.slice(0, 10).map(conv => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        onSelectConversation(conv.id);
                        setHistoryOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer truncate block ${
                        conv.id === conversation?.id
                          ? 'bg-elevated font-extrabold text-cta'
                          : 'hover:bg-hover text-ink font-medium'
                      }`}
                    >
                      {conv.title}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onNewChat}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#B8A1E3]/30 to-[#F6C6D8]/30 hover:from-[#B8A1E3]/45 hover:to-[#F6C6D8]/45 border border-edge text-xs font-bold text-ink transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-cta" />
            <span>New chat</span>
          </button>

          {useSubView === 'chat' && messages.length > 0 && (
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
                  Confirm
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
                title="Clear conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Sub-view 1: AI Tools Panel inside USE */}
      {useSubView === 'tools' ? (
        <ActionsPanel
          initialActionId={selectedActionId}
          documents={documents}
          onDocumentUploaded={onDocumentUploaded}
          onContinueInChat={onContinueActionInChat}
        />
      ) : (
        <>
          {/* Sub-view 2: Main Conversational Interface */}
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
                        ? 'Hey! Ready for a fresh conversation 💜'
                        : 'Hey! Welcome back 💜 What shall we create today?'}
                    </h3>
                    <p className="text-xs sm:text-sm text-ink-muted max-w-md">
                      Type a message below, attach a file, switch to AI Tools, or tap the mic to talk.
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
                  const isEditingThis = editingMsgId === msg.id;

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

                      <div className={`max-w-[88%] sm:max-w-[82%] space-y-1.5 ${isUser ? 'flex flex-col items-end' : ''}`}>
                        {isEditingThis ? (
                          <div className="w-full min-w-[260px] sm:min-w-[380px] p-3 rounded-2xl bg-surface border border-cta shadow-sm space-y-2">
                            <textarea
                              value={editingText}
                              onChange={e => setEditingText(e.target.value)}
                              rows={3}
                              autoFocus
                              className="w-full bg-elevated border border-edge rounded-xl p-2.5 text-sm text-ink focus:outline-none focus:border-cta resize-y"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingMsgId(null)}
                                className="px-3 py-1.5 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-semibold text-ink cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingText.trim()) {
                                    onEditAndResend(msg.id, editingText.trim());
                                  }
                                  setEditingMsgId(null);
                                }}
                                disabled={!editingText.trim() || isStreaming}
                                className="px-3.5 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                Save &amp; Resend
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`rounded-2xl px-4 py-3 ${
                              isUser
                                ? 'bg-[#B8A1E3]/25 dark:bg-[#B8A1E3]/20 border border-[#B8A1E3]/50 text-ink text-[15px] leading-relaxed whitespace-pre-wrap'
                                : 'bg-surface border border-edge text-ink shadow-xs'
                            }`}
                          >
                            {isUser ? msg.content : <MarkdownView content={msg.content} />}
                          </div>
                        )}

                        {/* Edit & Resend toolbar for User messages */}
                        {isUser && !isEditingThis && !isStreaming && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMsgId(msg.id);
                              setEditingText(msg.content);
                            }}
                            className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer"
                            title="Edit and resend message"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        )}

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
                              onClick={() => handleToggleSpeak(msg.id, msg.content)}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-hover hover:text-ink transition-colors cursor-pointer"
                              title={speakingMsgId === msg.id ? 'Stop speaking' : 'Read aloud'}
                            >
                              {speakingMsgId === msg.id ? (
                                <>
                                  <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                                  <span className="text-rose-600 dark:text-rose-300 font-semibold">Stop</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" />
                                  <span>Speak</span>
                                </>
                              )}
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
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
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
        </>
      )}
    </main>
  );
};
