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
  Search,
  PanelRightClose,
  PanelRightOpen,
  Users,
} from 'lucide-react';
import { ActionId, Conversation, DocumentItem, Message, User } from '../types';
import { MarkdownView } from './MarkdownView';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';
import { ActionsPanel } from './ActionsPanel';
import { resolveUserCompanion } from '../data/companions';
import {
  CosmicBadge,
  CosmicButton,
  CosmicCard,
  CosmicDropdown,
  CosmicInput,
  CosmicLoader,
  CosmicTabs,
  CosmicTextarea,
} from './cosmic';

interface ChatAreaProps {
  user?: User | null;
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
  onDeleteConversation: (id: string) => void;
  onClearConversation: () => void;
  onSendMessage: (prompt: string) => void;
  onEditAndResend: (messageId: string, updatedContent: string) => void;
  onStopGeneration: () => void;
  onRegenerate: () => void;
  onFeedback: (messageId: string, feedback: 'like' | 'dislike') => void;
  onOpenDocuments: () => void;
  onOpenVoice: () => void;
  onOpenCompanions?: () => void;
  onToolUsed?: (actionId: ActionId) => void;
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
  user,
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
  onDeleteConversation,
  onClearConversation,
  onSendMessage,
  onEditAndResend,
  onStopGeneration,
  onRegenerate,
  onFeedback,
  onOpenDocuments,
  onOpenVoice,
  onOpenCompanions,
  onToolUsed,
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
  const [historyQuery, setHistoryQuery] = useState('');
  const [contextOpen, setContextOpen] = useState(true);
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
  const activeCompanion = resolveUserCompanion(user);
  const companionSrc = user ? user.avatar || activeCompanion.image : undefined;
  const emptyChatExpression: ElyaExpression = isIdle
    ? 'sleepy'
    : mascotPokeExpr || (emptyViewKind === 'new-chat' ? 'excited' : 'happy');

  return (
    <main className="relative z-10 flex-1 flex flex-col h-full overflow-hidden">
      {/* Cosmic Workspace Toolbar */}
      <div className="px-4 sm:px-6 py-2.5 border-b border-[rgba(8,199,214,0.22)] bg-[#0A1233]/75 backdrop-blur-xl flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <CosmicTabs
            tabs={[
              {
                id: 'chat',
                label: 'Chat',
                icon: <MessageCircleHeart className="w-3.5 h-3.5" />,
              },
              {
                id: 'tools',
                label: 'AI Tools',
                icon: <Sparkles className="w-3.5 h-3.5" />,
              },
            ]}
            activeTab={useSubView}
            onChange={view => onChangeUseSubView(view, view === 'tools' ? selectedActionId : undefined)}
            ariaLabel="Switch between AI Chat and AI Tools"
          />

          {useSubView === 'chat' && (
            <h2 className="hidden md:block text-xs sm:text-sm font-extrabold text-[#FFFFFF] truncate max-w-[260px]">
              {conversation?.title || 'New Conversation'}
            </h2>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <CosmicDropdown
            isOpen={historyOpen}
            onClose={() => setHistoryOpen(false)}
            widthClass="w-72"
            trigger={
              <CosmicButton
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => setHistoryOpen(prev => !prev)}
                title="Recent conversations"
              >
                <History className="w-3.5 h-3.5 text-[#08C7D6]" />
                <span className="hidden sm:inline">History</span>
              </CosmicButton>
            }
          >
            <div className="space-y-2 max-h-72 overflow-y-auto">
              <CosmicInput
                type="text"
                value={historyQuery}
                onChange={e => setHistoryQuery(e.target.value)}
                placeholder="Search chats..."
                leftIcon={<Search className="w-3.5 h-3.5 text-[#7F93B0]" />}
                className="py-1.5 text-xs rounded-xl"
              />
              <div className="px-1 text-[11px] font-bold text-[#B8C6D9]">
                Recent Conversations ({conversations.length})
              </div>
              {conversations.length === 0 ? (
                <p className="px-2 py-3 text-xs text-[#7F93B0]">No saved chats yet.</p>
              ) : (
                conversations
                  .filter(c => c.title.toLowerCase().includes(historyQuery.trim().toLowerCase()))
                  .slice(0, 12)
                  .map(conv => (
                    <div
                      key={conv.id}
                      className={`flex items-center gap-1 rounded-xl px-2 py-1 transition-colors ${
                        conv.id === conversation?.id
                          ? 'bg-[#101B3D] border border-cyan-400/35'
                          : 'hover:bg-[#17264D]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectConversation(conv.id);
                          setHistoryOpen(false);
                        }}
                        className={`flex-1 min-w-0 py-1 px-1 text-left text-xs cursor-pointer truncate ${
                          conv.id === conversation?.id
                            ? 'font-extrabold text-[#08C7D6]'
                            : 'text-[#FFFFFF] font-medium'
                        }`}
                      >
                        {conv.title}
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        title="Delete conversation"
                        aria-label={`Delete ${conv.title}`}
                        className="p-1 rounded-lg text-[#7F93B0] hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
              )}
            </div>
          </CosmicDropdown>

          <CosmicButton
            type="button"
            variant="primary"
            size="xs"
            onClick={onNewChat}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New chat</span>
          </CosmicButton>

          {useSubView === 'chat' && messages.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5">
                <CosmicButton
                  type="button"
                  variant="danger"
                  size="xs"
                  onClick={() => {
                    onClearConversation();
                    setConfirmClear(false);
                  }}
                >
                  Confirm
                </CosmicButton>
                <CosmicButton
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancel
                </CosmicButton>
              </div>
            ) : (
              <CosmicButton
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setConfirmClear(true)}
                title="Clear conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </CosmicButton>
            )
          )}
          {useSubView === 'chat' && (
            <button
              type="button"
              onClick={() => setContextOpen(prev => !prev)}
              title={contextOpen ? 'Hide context panel' : 'Show context panel'}
              aria-label={contextOpen ? 'Hide context panel' : 'Show context panel'}
              className="hidden xl:inline-flex items-center justify-center p-1.5 rounded-lg bg-[#101B3D] hover:bg-[#17264D] border border-[rgba(8,199,214,0.22)] text-[#B8C6D9] hover:text-[#FFFFFF] transition-colors cursor-pointer"
            >
              {contextOpen ? (
                <PanelRightClose className="w-3.5 h-3.5" />
              ) : (
                <PanelRightOpen className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Sub-view 1: AI Tools Panel */}
      {useSubView === 'tools' ? (
        <ActionsPanel
          initialActionId={selectedActionId}
          documents={documents}
          onDocumentUploaded={onDocumentUploaded}
          onContinueInChat={onContinueActionInChat}
          onToolUsed={onToolUsed}
        />
      ) : (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* Sub-view 2: Main Conversational Interface */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
            <div className="max-w-3xl mx-auto space-y-5">
              {messages.length === 0 && !isStreaming ? (
                <div className="py-12 flex flex-col items-center text-center space-y-5 animate-fadeIn">
                  <ElyaMascot
                    expression={emptyChatExpression}
                    customSrc={isIdle || mascotPokeExpr ? undefined : companionSrc}
                    customAlt={`${activeCompanion.name} companion`}
                    size={114}
                    animated
                    priority
                    onClick={handleMascotTap}
                    title="Tap ELYA"
                  />
                  <div className="space-y-1.5">
                    <h3 className="text-xl font-bold tracking-tight text-[#FFFFFF]">
                      {emptyViewKind === 'new-chat'
                        ? "Ready for a fresh conversation"
                        : "How can I help you today?"}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#B8C6D9] max-w-md">
                      Type a message below, attach a document, open AI Tools, or start a voice session.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2 max-w-xl">
                    {STARTER_PROMPTS.map(prompt => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => onSendMessage(prompt)}
                        className="px-3.5 py-2 rounded-2xl bg-[#101B3D]/80 hover:bg-[#17264D] border border-[rgba(8,199,214,0.28)] hover:border-cyan-400/55 text-xs font-semibold text-[#FFFFFF] transition-all cursor-pointer"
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
                            customSrc={companionSrc}
                            customAlt={`${activeCompanion.name} companion`}
                            size={36}
                            variant="badge"
                            animated={false}
                          />
                        </div>
                      )}

                      <div className={`max-w-[88%] sm:max-w-[82%] space-y-1.5 ${isUser ? 'flex flex-col items-end' : ''}`}>
                        {isEditingThis ? (
                          <CosmicCard glow="cyan" className="w-full min-w-[260px] sm:min-w-[380px] p-3 space-y-2 rounded-2xl">
                            <CosmicTextarea
                              value={editingText}
                              onChange={e => setEditingText(e.target.value)}
                              rows={3}
                              autoFocus
                              className="p-2.5 text-sm resize-y"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <CosmicButton
                                type="button"
                                variant="secondary"
                                size="xs"
                                onClick={() => setEditingMsgId(null)}
                              >
                                Cancel
                              </CosmicButton>
                              <CosmicButton
                                type="button"
                                variant="primary"
                                size="xs"
                                onClick={() => {
                                  if (editingText.trim()) {
                                    onEditAndResend(msg.id, editingText.trim());
                                  }
                                  setEditingMsgId(null);
                                }}
                                disabled={!editingText.trim() || isStreaming}
                              >
                                Save &amp; Resend
                              </CosmicButton>
                            </div>
                          </CosmicCard>
                        ) : (
                          <div
                            className={`rounded-2xl px-4 py-3 ${
                              isUser
                                ? 'bg-gradient-to-br from-[#08C7D6]/26 via-[#0696C8]/20 to-[#0A1233]/75 border border-[rgba(8,199,214,0.5)] text-[#FFFFFF] text-[15px] leading-relaxed whitespace-pre-wrap shadow-[0_8px_24px_rgba(8,199,214,0.18)]'
                                : 'bg-[#101B3D]/82 backdrop-blur-xl border border-[rgba(8,199,214,0.28)] text-[#FFFFFF] shadow-[0_12px_32px_rgba(2,2,36,0.55)]'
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
                            className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold text-[#B8C6D9] hover:text-[#08C7D6] hover:bg-[#101B3D] transition-colors cursor-pointer"
                            title="Edit and resend message"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        )}

                        {/* Assistant Response Toolbar */}
                        {!isUser && (
                          <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs text-[#B8C6D9]">
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-[#101B3D] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                              title="Copy response"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  <span className="text-emerald-300 font-semibold">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-[#08C7D6]" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleSpeak(msg.id, msg.content)}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-[#101B3D] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                              title={speakingMsgId === msg.id ? 'Stop speaking' : 'Read aloud'}
                            >
                              {speakingMsgId === msg.id ? (
                                <>
                                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                                  <span className="text-rose-300 font-semibold">Stop</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5 text-[#08C7D6]" />
                                  <span>Speak</span>
                                </>
                              )}
                            </button>

                            {msg.id === lastAssistantMsgId && !isStreaming && (
                              <button
                                type="button"
                                onClick={onRegenerate}
                                className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-[#101B3D] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                                title="Regenerate response"
                              >
                                <RotateCcw className="w-3.5 h-3.5 text-[#08C7D6]" />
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
                                    ? 'text-[#08C7D6] bg-[#101B3D]'
                                    : 'hover:bg-[#101B3D] hover:text-[#FFFFFF]'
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
                                    ? 'text-rose-400 bg-[#101B3D]'
                                    : 'hover:bg-[#101B3D] hover:text-[#FFFFFF]'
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
                  <div className="max-w-[88%] sm:max-w-[82%] rounded-2xl bg-[#101B3D]/85 backdrop-blur-xl border border-cyan-400/35 px-4 py-3 text-[#FFFFFF] shadow-[0_8px_28px_rgba(8,199,214,0.14)]">
                    {streamingContent ? (
                      <MarkdownView content={streamingContent} />
                    ) : (
                      <CosmicLoader label="Thinking..." size="sm" className="py-1" />
                    )}
                  </div>
                </div>
              )}

              {streamError && !isStreaming && (
                <CosmicCard className="p-4 border-rose-500/45 bg-rose-950/35 flex items-start gap-3 animate-fadeIn rounded-2xl">
                  <ElyaMascot expression="crying" size={48} animated={false} />
                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="text-xs sm:text-sm font-semibold text-rose-100 leading-relaxed">
                      {streamError}
                    </p>
                    <div className="flex items-center gap-2">
                      {lastUserMsg && (
                        <CosmicButton
                          type="button"
                          variant="primary"
                          size="xs"
                          onClick={() => {
                            onClearError();
                            onRegenerate();
                          }}
                        >
                          Try Again
                        </CosmicButton>
                      )}
                      <CosmicButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={onClearError}
                      >
                        Dismiss
                      </CosmicButton>
                    </div>
                  </div>
                </CosmicCard>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Bottom Cosmic Composer */}
          <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0">
            <div className="max-w-3xl mx-auto">
              {attachedDocument && (
                <div className="mb-2">
                  <CosmicBadge variant="cyan">
                    <FileText className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[220px]">{attachedDocument.name}</span>
                    <button
                      type="button"
                      onClick={onRemoveAttachedDocument}
                      aria-label="Remove attached document"
                      className="hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </CosmicBadge>
                </div>
              )}

              <CosmicCard
                glow="violet"
                className="flex items-end gap-2 rounded-2xl p-2 focus-within:border-[#08C7D6]/70 transition-colors"
              >
                <button
                  type="button"
                  onClick={onOpenDocuments}
                  title="Attach document"
                  aria-label="Attach document"
                  className="p-2 rounded-xl text-[#B8C6D9] hover:text-[#08C7D6] hover:bg-[#17264D] transition-colors cursor-pointer shrink-0"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenVoice}
                  title="Voice input"
                  aria-label="Voice input"
                  className="p-2 rounded-xl text-[#B8C6D9] hover:text-[#0696C8] hover:bg-[#17264D] transition-colors cursor-pointer shrink-0"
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
                  className="flex-1 bg-transparent py-2 px-1 text-sm text-[#FFFFFF] placeholder-[#7F93B0] focus:outline-none resize-none max-h-40 leading-relaxed"
                />

                {isStreaming ? (
                  <CosmicButton
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={onStopGeneration}
                    aria-label="Stop response"
                    title="Stop generating"
                    className="px-2.5 py-2.5"
                  >
                    <Square className="w-4 h-4 fill-current" />
                  </CosmicButton>
                ) : (
                  <CosmicButton
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleSend}
                    disabled={!input.trim() && !attachedDocument}
                    aria-label="Send message"
                    title="Send message"
                    className="px-3 py-2.5"
                  >
                    <Send className="w-4 h-4" />
                  </CosmicButton>
                )}
              </CosmicCard>
            </div>
          </div>
          </div>

          {/* Collapsible Contextual Right Panel */}
          {contextOpen && (
            <aside className="hidden xl:flex flex-col w-72 shrink-0 border-l border-[rgba(8,199,214,0.16)] bg-[#0A1233]/55 backdrop-blur-lg p-4 space-y-4 overflow-y-auto">
              {/* Active Companion */}
              <div className="rounded-xl bg-[#101B3D]/90 border border-[rgba(8,199,214,0.18)] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7F93B0]">
                    Companion
                  </span>
                  {onOpenCompanions && (
                    <button
                      type="button"
                      onClick={onOpenCompanions}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#08C7D6] hover:underline cursor-pointer"
                    >
                      <Users className="w-3 h-3" />
                      Switch
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={companionSrc || activeCompanion.image}
                    alt={activeCompanion.name}
                    className="w-11 h-11 rounded-xl object-contain bg-[#0A1233] border border-[rgba(8,199,214,0.2)] p-1 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#FFFFFF] truncate">
                      {activeCompanion.name}
                    </p>
                    <p className="text-xs text-[#B8C6D9] truncate">
                      {activeCompanion.category}
                    </p>
                  </div>
                </div>
              </div>

              {/* Attached Document */}
              <div className="rounded-xl bg-[#101B3D]/90 border border-[rgba(8,199,214,0.18)] p-3.5 space-y-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7F93B0] block">
                  Document Context
                </span>
                {attachedDocument ? (
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <FileText className="w-4 h-4 text-[#08C7D6] shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#FFFFFF] truncate">
                          {attachedDocument.name}
                        </p>
                        <p className="text-[11px] text-[#B8C6D9] tabular-nums mt-0.5">
                          {Math.max(1, Math.ceil(attachedDocument.fileSize / 1024))} KB ·{' '}
                          {attachedDocument.textContent.length.toLocaleString()} chars
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <CosmicButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={onOpenDocuments}
                        className="flex-1"
                      >
                        Change
                      </CosmicButton>
                      <CosmicButton
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={onRemoveAttachedDocument}
                      >
                        Remove
                      </CosmicButton>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#B8C6D9] leading-relaxed">
                      Attach a PDF, Markdown, code, or text file to ask questions about it.
                    </p>
                    <CosmicButton
                      type="button"
                      variant="secondary"
                      size="xs"
                      onClick={onOpenDocuments}
                      className="w-full"
                    >
                      <Paperclip className="w-3.5 h-3.5 text-[#08C7D6]" />
                      Attach Document
                    </CosmicButton>
                  </div>
                )}
              </div>

              {/* Conversation Details */}
              <div className="rounded-xl bg-[#101B3D]/90 border border-[rgba(8,199,214,0.18)] p-3.5 space-y-2.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7F93B0] block">
                  Details
                </span>
                <dl className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#B8C6D9]">Messages</dt>
                    <dd className="font-semibold text-[#FFFFFF] tabular-nums">
                      {messages.length}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#B8C6D9]">Saved Docs</dt>
                    <dd className="font-semibold text-[#FFFFFF] tabular-nums">
                      {documents.length}
                    </dd>
                  </div>
                  {conversation?.updatedAt && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#B8C6D9]">Updated</dt>
                      <dd className="font-medium text-[#FFFFFF] tabular-nums">
                        {new Date(conversation.updatedAt).toLocaleDateString()}
                      </dd>
                    </div>
                  )}
                </dl>
                <div className="pt-2 border-t border-[rgba(8,199,214,0.14)] flex flex-col gap-1.5">
                  <CosmicButton
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={onNewChat}
                    className="w-full justify-start"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#08C7D6]" />
                    New Conversation
                  </CosmicButton>
                  <CosmicButton
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => onChangeUseSubView('tools')}
                    className="w-full justify-start"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#08C7D6]" />
                    Open AI Tools
                  </CosmicButton>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}
    </main>
  );
};
