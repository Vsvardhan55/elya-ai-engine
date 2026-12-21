import React, { useState, useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  Code2,
  FileText,
  Languages,
  Lightbulb,
  MessageSquare,
  Mic,
  Paperclip,
  PenTool,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  ActionId,
  Conversation,
  DocumentItem,
  MemoryItem,
  User,
  WorkspaceView,
} from '../types';
import { resolveUserCompanion } from '../data/companions';
import { ElyaLogo } from './branding';
import { Badge, Button, Card } from './ui';

interface HomeViewProps {
  user?: User | null;
  conversations: Conversation[];
  memories?: MemoryItem[];
  documents?: DocumentItem[];
  recentToolIds?: ActionId[];
  attachedDocument: DocumentItem | null;
  onRemoveAttachedDocument: () => void;
  onOpenDocuments: () => void;
  onOpenVoice: () => void;
  onSendFromHome: (prompt: string) => void;
  onOpenConversation: (id: string) => void;
  onOpenAction: (actionId: ActionId | null) => void;
  onNavigate: (view: WorkspaceView) => void;
}

const TOOL_LABELS: Partial<Record<ActionId, { title: string; group: string }>> = {
  write: { title: 'Write content', group: 'Writing' },
  grammar: { title: 'Improve grammar', group: 'Writing' },
  rewrite: { title: 'Rewrite text', group: 'Writing' },
  email: { title: 'Generate emails', group: 'Writing' },
  captions: { title: 'Generate captions', group: 'Writing' },
  story: { title: 'Story writer', group: 'Writing' },
  tone_shift: { title: 'Tone shifter', group: 'Writing' },
  explain: { title: 'Explain anything', group: 'Learning' },
  summarize: { title: 'Summarize text', group: 'Learning' },
  translate: { title: 'Translate languages', group: 'Learning' },
  study_notes: { title: 'Study notes', group: 'Learning' },
  quiz: { title: 'Quiz & flashcards', group: 'Learning' },
  eli5: { title: 'Explain simply', group: 'Learning' },
  ideas: { title: 'Generate ideas', group: 'Productivity' },
  document: { title: 'Analyze documents', group: 'Productivity' },
  extract: { title: 'Extract info', group: 'Productivity' },
  organize: { title: 'Organize info', group: 'Productivity' },
  meeting_notes: { title: 'Meeting recap', group: 'Productivity' },
  pros_cons: { title: 'Decision matrix', group: 'Productivity' },
  code_helper: { title: 'Code generator', group: 'Code & Tech' },
  debug_code: { title: 'Debug code', group: 'Code & Tech' },
  explain_code: { title: 'Explain code', group: 'Code & Tech' },
  daily_planner: { title: 'Day planner', group: 'Daily Life' },
  recipe_meal: { title: 'Meal ideas', group: 'Daily Life' },
  workout_wellness: { title: 'Wellness plan', group: 'Daily Life' },
};

const QUICK_ACTIONS: Array<{
  actionId: ActionId;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    actionId: 'write',
    title: 'Draft & Write',
    description: 'Emails, notes, or polished copy',
    icon: PenTool,
  },
  {
    actionId: 'explain',
    title: 'Learn & Explain',
    description: 'Break down any topic clearly',
    icon: BookOpen,
  },
  {
    actionId: 'document',
    title: 'Analyze Files',
    description: 'Summarize uploaded documents',
    icon: FileText,
  },
  {
    actionId: 'code_helper',
    title: 'Code Assistant',
    description: 'Generate, explain, or debug code',
    icon: Code2,
  },
  {
    actionId: 'translate',
    title: 'Translate',
    description: 'Natural translation in seconds',
    icon: Languages,
  },
  {
    actionId: 'ideas',
    title: 'Brainstorm',
    description: 'Structured ideas and plans',
    icon: Lightbulb,
  },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const HomeView: React.FC<HomeViewProps> = ({
  user,
  conversations,
  memories = [],
  documents = [],
  recentToolIds = [],
  attachedDocument,
  onRemoveAttachedDocument,
  onOpenDocuments,
  onOpenVoice,
  onSendFromHome,
  onOpenConversation,
  onOpenAction,
  onNavigate,
}) => {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const companion = resolveUserCompanion(user);
  const firstName = user?.name?.trim().split(/\s+/)[0] || '';
  const recentConversations = conversations.slice(0, 4);
  const recentDocs = documents.slice(0, 3);
  const recentTools = (recentToolIds.length > 0 ? recentToolIds : ['write', 'explain', 'summarize', 'code_helper'] as ActionId[])
    .slice(0, 4)
    .map(id => ({ id, ...(TOOL_LABELS[id] || { title: id, group: 'Tool' }) }));

  const handleSend = () => {
    if (!input.trim() && !attachedDocument) return;
    const text = input.trim();
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    onSendFromHome(text);
  };

  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto space-y-8 animate-fadeIn">
        {/* Top Greeting + Primary Composer */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <ElyaLogo variant="mark-color" size={26} priority />
                <span className="text-xs font-medium text-[#7F93B0]">
                  Personal AI Workspace
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]">
                {getGreeting()}
                {firstName ? `, ${firstName}` : ''}
              </h2>
              <p className="text-sm text-[#B8C6D9] max-w-xl">
                Start a conversation, launch an AI tool, or continue where you left off.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button variant="secondary" size="sm" onClick={() => onNavigate('voice')}>
                <Mic className="w-3.5 h-3.5 text-[#08C7D6]" />
                <span>Voice Studio</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => onNavigate('tools')}>
                <Sparkles className="w-3.5 h-3.5 text-[#08C7D6]" />
                <span>Explore 25 Tools</span>
              </Button>
            </div>
          </div>

          {/* Primary Conversation Composer */}
          <Card variant="elevated" className="p-3 sm:p-4 space-y-3 focus-within:border-[#08C7D6]/60 transition-colors">
            {attachedDocument && (
              <div className="flex items-center gap-2">
                <Badge variant="cyan">
                  <FileText className="w-3 h-3" />
                  <span className="truncate max-w-[240px]">{attachedDocument.name}</span>
                  <button
                    type="button"
                    onClick={onRemoveAttachedDocument}
                    aria-label="Remove attached document"
                    className="hover:text-[#FFFFFF] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              </div>
            )}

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
              placeholder={`Ask ${companion.name} or ELYA anything...`}
              rows={2}
              className="w-full bg-transparent text-sm sm:text-[15px] text-[#FFFFFF] placeholder-[#7F93B0] focus:outline-none resize-none max-h-40 leading-relaxed"
            />

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[rgba(184,198,217,0.10)]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenDocuments}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D] transition-colors cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Attach file</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenVoice}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D] transition-colors cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Speak</span>
                </button>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={handleSend}
                disabled={!input.trim() && !attachedDocument}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </Button>
            </div>
          </Card>
        </section>

        {/* Activity Overview Strip (Clean tabular figures, hairline dividers) */}
        <section
          aria-label="Activity overview"
          className="grid grid-cols-2 lg:grid-cols-4 border-y border-[rgba(8,199,214,0.16)] divide-y lg:divide-y-0 lg:divide-x divide-[rgba(8,199,214,0.14)]"
        >
          {[
            { label: 'Conversations', value: conversations.length, hint: 'Saved threads', view: 'history' as WorkspaceView },
            { label: 'AI Tools', value: 25, hint: '5 categories', view: 'tools' as WorkspaceView },
            { label: 'Documents', value: documents.length, hint: 'Indexed files', view: 'documents' as WorkspaceView },
            { label: 'Memories', value: memories.length, hint: 'Personal context', view: 'settings' as WorkspaceView },
          ].map(stat => (
            <button
              key={stat.label}
              type="button"
              onClick={() => onNavigate(stat.view)}
              className="text-left px-4 py-4 hover:bg-[#101B3D]/55 transition-colors cursor-pointer"
            >
              <p className="text-2xl font-bold text-[#FFFFFF] tabular-nums leading-none">
                {stat.value}
              </p>
              <p className="text-xs font-medium text-[#B8C6D9] mt-1.5">
                {stat.label} <span aria-hidden="true" className="text-[#7F93B0]">·</span>{' '}
                <span className="text-[#7F93B0]">{stat.hint}</span>
              </p>
            </button>
          ))}
        </section>

        {/* Quick Actions Grid */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#FFFFFF]">Quick actions</h3>
            <button
              type="button"
              onClick={() => onOpenAction(null)}
              className="text-xs font-medium text-[#08C7D6] hover:underline cursor-pointer"
            >
              View all tools
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {QUICK_ACTIONS.map(item => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.actionId}
                  variant="interactive"
                  onClick={() => onOpenAction(item.actionId)}
                  className="p-4 flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#0A1233] border border-[rgba(8,199,214,0.20)] flex items-center justify-center text-[#08C7D6] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#FFFFFF]">{item.title}</p>
                    <p className="text-xs text-[#B8C6D9] mt-0.5 leading-relaxed">{item.description}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Main Two-Column Overview */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Recent Conversations + Recently Used Tools */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#FFFFFF]">Recent conversations</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="text-xs font-medium text-[#08C7D6] hover:underline cursor-pointer"
                >
                  See all
                </button>
              </div>

              {recentConversations.length === 0 ? (
                <Card className="p-6 text-center space-y-3">
                  <p className="text-xs text-[#B8C6D9]">
                    No conversations yet. Start your first chat using the prompt box above.
                  </p>
                  <Button variant="primary" size="sm" onClick={() => onNavigate('chat')}>
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Open AI Chat</span>
                  </Button>
                </Card>
              ) : (
                <Card className="divide-y divide-[rgba(184,198,217,0.10)] overflow-hidden">
                  {recentConversations.map(conv => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => onOpenConversation(conv.id)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#17264D]/75 transition-colors cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#FFFFFF] truncate">{conv.title}</p>
                        <p className="text-xs text-[#7F93B0] tabular-nums mt-0.5">
                          Updated {new Date(conv.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#7F93B0] group-hover:text-[#08C7D6] shrink-0 transition-colors" />
                    </button>
                  ))}
                </Card>
              )}
            </div>

            {/* Recently Used AI Tools */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#FFFFFF]">
                  {recentToolIds.length > 0 ? 'Recently used tools' : 'Popular AI tools'}
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {recentTools.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onOpenAction(t.id)}
                    className="p-3 rounded-xl bg-[#101B3D]/80 hover:bg-[#17264D] border border-[rgba(8,199,214,0.16)] hover:border-[rgba(8,199,214,0.38)] text-left transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#FFFFFF] truncate">{t.title}</p>
                    <p className="text-[11px] text-[#7F93B0] mt-0.5 truncate">{t.group}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Active Companion + Documents & Voice Shortcuts */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#FFFFFF]">Active companion</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('companions')}
                  className="text-xs font-medium text-[#08C7D6] hover:underline cursor-pointer"
                >
                  Browse all 24
                </button>
              </div>
              <div className="flex items-center gap-3.5">
                <img
                  src={user?.avatar || companion.image}
                  alt={companion.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-contain bg-[#0A1233] border border-[rgba(8,199,214,0.22)] p-1 shrink-0"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold text-[#FFFFFF] truncate">{companion.name}</p>
                  <p className="text-xs text-[#7F93B0]">{companion.category} · {companion.starTag}</p>
                  <p className="text-xs text-[#B8C6D9] line-clamp-2 pt-0.5 leading-relaxed">
                    {companion.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => onNavigate('companions')}>
                  <Users className="w-3.5 h-3.5 text-[#08C7D6]" />
                  <span>Switch Companion</span>
                </Button>
                <Button variant="outline" size="sm" onClick={() => onNavigate('chat')}>
                  <span>Chat</span>
                </Button>
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#FFFFFF]">Documents</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="text-xs font-medium text-[#08C7D6] hover:underline cursor-pointer"
                >
                  Open library
                </button>
              </div>
              {recentDocs.length === 0 ? (
                <p className="text-xs text-[#B8C6D9] leading-relaxed">
                  Upload PDF, TXT, Markdown, CSV, JSON, or code files to analyze them in chat.
                </p>
              ) : (
                <div className="divide-y divide-[rgba(184,198,217,0.10)]">
                  {recentDocs.map(doc => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => onNavigate('documents')}
                      className="w-full py-2 flex items-center justify-between gap-2 text-left hover:text-[#08C7D6] transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-medium text-[#FFFFFF] truncate">{doc.name}</span>
                      <span className="text-[11px] text-[#7F93B0] tabular-nums shrink-0">
                        {Math.max(1, Math.ceil(doc.fileSize / 1024))} KB
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <Button variant="secondary" size="sm" className="w-full" onClick={onOpenDocuments}>
                <Paperclip className="w-3.5 h-3.5 text-[#08C7D6]" />
                <span>Upload Document</span>
              </Button>
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
};
