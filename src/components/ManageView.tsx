import React, { useState, useRef, useEffect } from 'react';
import {
  History,
  Brain,
  User as UserIcon,
  Settings,
  FileText,
  Search,
  Trash2,
  Edit3,
  Download,
  Plus,
  Check,
  X,
  Sun,
  Moon,
  Sparkles,
  LogOut,
  LogIn,
  RefreshCw,
  Upload,
  MessageCircleHeart,
} from 'lucide-react';
import {
  AiStatus,
  Conversation,
  DocumentItem,
  MemoryItem,
  ThemeMode,
  User,
} from '../types';
import { api } from '../services/api';
import { extractDocumentText } from './DocumentModal';
import { ElyaMascot } from './ElyaMascot';

type ManageSection = 'history' | 'memory' | 'documents' | 'settings';

interface ManageViewProps {
  user: User | null;
  conversations: Conversation[];
  activeConversationId: string | null;
  memories: MemoryItem[];
  documents: DocumentItem[];
  theme: ThemeMode;
  aiStatus: AiStatus;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onClearAllConversations: () => void;
  onExportConversation: (conv: Conversation, format: 'markdown' | 'json') => void;
  onMemoryAdded: (mem: MemoryItem) => void;
  onMemoryDeleted: (id: string) => void;
  onDocumentUploaded: (doc: DocumentItem) => void;
  onDocumentDeleted: (id: string) => void;
  onUseDocumentInChat: (doc: DocumentItem) => void;
  onUpdateProfile: (updates: Partial<User>) => Promise<void>;
  onOpenAuth: () => void;
  onLogout: () => void;
  onToggleTheme: (nextTheme?: ThemeMode) => void;
  onCheckAiStatus: () => Promise<void>;
}

export const ManageView: React.FC<ManageViewProps> = ({
  user,
  conversations,
  activeConversationId,
  memories,
  documents,
  theme,
  aiStatus,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onRenameConversation,
  onClearAllConversations,
  onExportConversation,
  onMemoryAdded,
  onMemoryDeleted,
  onDocumentUploaded,
  onDocumentDeleted,
  onUseDocumentInChat,
  onUpdateProfile,
  onOpenAuth,
  onLogout,
  onToggleTheme,
  onCheckAiStatus,
}) => {
  const [section, setSection] = useState<ManageSection>('history');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Memory state
  const [newFact, setNewFact] = useState('');
  const [category, setCategory] = useState<'preference' | 'personal' | 'technical' | 'work'>('preference');
  const [customInstructions, setCustomInstructions] = useState(user?.customInstructions || '');
  const [savingInstructions, setSavingInstructions] = useState(false);
  const [instructionsSaved, setInstructionsSaved] = useState(false);
  const [addingMemory, setAddingMemory] = useState(false);
  const [memoryError, setMemoryError] = useState('');

  // Profile & Settings state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);

  useEffect(() => {
    setProfileName(user?.name || '');
    setCustomInstructions(user?.customInstructions || '');
  }, [user]);

  // Docs upload state
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docError, setDocError] = useState('');
  const docInputRef = useRef<HTMLInputElement>(null);

  const filteredConversations = conversations.filter(c =>
    c.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const sectionTabs: Array<{ id: ManageSection; label: string; icon: React.ReactNode }> = [
    { id: 'history', label: 'Chat History', icon: <History className="w-4 h-4" /> },
    { id: 'memory', label: 'AI Memory', icon: <Brain className="w-4 h-4" /> },
    { id: 'documents', label: 'Documents', icon: <FileText className="w-4 h-4" /> },
    { id: 'settings', label: 'Profile & Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFact.trim() || addingMemory) return;
    setAddingMemory(true);
    setMemoryError('');
    try {
      const mem = await api.addMemory(newFact.trim(), category);
      onMemoryAdded(mem);
      setNewFact('');
    } catch (err: any) {
      setMemoryError(err?.message || 'Unable to save memory right now.');
    } finally {
      setAddingMemory(false);
    }
  };

  const handleSaveInstructions = async () => {
    setSavingInstructions(true);
    setMemoryError('');
    try {
      await onUpdateProfile({ customInstructions });
      setInstructionsSaved(true);
      setTimeout(() => setInstructionsSaved(false), 2000);
    } catch (err: any) {
      setMemoryError(err?.message || 'Unable to save custom instructions.');
    } finally {
      setSavingInstructions(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim() || savingProfile) return;
    setSavingProfile(true);
    try {
      await onUpdateProfile({ name: profileName.trim() });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2000);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadDoc = async (file: File) => {
    setIsUploadingDoc(true);
    setDocError('');
    try {
      const textContent = await extractDocumentText(file);
      const uploaded = await api.uploadDocument({
        name: file.name,
        textContent,
        mimeType: file.type || 'text/plain',
        fileSize: file.size,
      });
      onDocumentUploaded(uploaded);
    } catch (err: any) {
      setDocError(err?.message || 'File upload failed.');
    } finally {
      setIsUploadingDoc(false);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto lavender-backdrop px-4 sm:px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
        {/* Header & Sub-Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ElyaMascot expression="happy" size={52} animated priority />
            <div>
              <h1 className="text-2xl font-black tracking-tight text-ink">Manage My Space</h1>
              <p className="text-xs sm:text-sm text-ink-muted">
                Saved conversations, AI memory, documents, profile, and settings.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-surface border border-edge shadow-xs">
            {sectionTabs.map(tab => {
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#B8A1E3] via-[#D8B4E2] to-[#F6C6D8] text-[#40334F] shadow-xs'
                      : 'text-ink-muted hover:text-ink hover:bg-hover'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SECTION 1: CHAT HISTORY & SAVED CONVERSATIONS */}
        {section === 'history' && (
          <section className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full bg-elevated border border-edge rounded-xl pl-9 pr-3 py-2 text-xs text-ink placeholder-ink-muted focus:outline-none focus:border-cta"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onNewChat}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#B8A1E3] to-[#F6C6D8] text-[#40334F] text-xs font-extrabold cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Conversation</span>
                </button>

                {conversations.length > 0 && (
                  confirmClearAll ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClearAllConversations();
                          setConfirmClearAll(false);
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm Clear All
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        className="px-3 py-2 rounded-xl bg-elevated border border-edge text-xs font-semibold text-ink cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(true)}
                      className="px-3 py-2 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-semibold text-ink-muted hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer transition-colors"
                    >
                      Clear All
                    </button>
                  )
                )}
              </div>
            </div>

            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-elevated/60 border border-edge text-xs text-ink-muted">
                {searchQuery ? 'No matching conversations found.' : 'No saved conversations yet.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredConversations.map(conv => {
                  const isActive = conv.id === activeConversationId;
                  const isEditing = editingConvId === conv.id;

                  return (
                    <div
                      key={conv.id}
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        isActive
                          ? 'bg-elevated border-[#B8A1E3]'
                          : 'bg-elevated/50 hover:bg-hover/70 border-edge'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={e => setEditTitle(e.target.value)}
                              autoFocus
                              onKeyDown={e => {
                                if (e.key === 'Enter' && editTitle.trim()) {
                                  onRenameConversation(conv.id, editTitle.trim());
                                  setEditingConvId(null);
                                }
                                if (e.key === 'Escape') setEditingConvId(null);
                              }}
                              className="flex-1 bg-surface border border-cta rounded-lg px-2.5 py-1 text-xs font-bold text-ink focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (editTitle.trim()) onRenameConversation(conv.id, editTitle.trim());
                                setEditingConvId(null);
                              }}
                              aria-label="Save title"
                              className="p-1.5 rounded-lg bg-cta text-white cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingConvId(null)}
                              aria-label="Cancel rename"
                              className="p-1.5 rounded-lg bg-surface border border-edge text-ink-muted cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm font-extrabold text-ink truncate">{conv.title}</p>
                            <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                              Updated {new Date(conv.updatedAt).toLocaleDateString()}
                              <span aria-hidden="true"> · </span>
                              {new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectConversation(conv.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          <MessageCircleHeart className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingConvId(conv.id);
                            setEditTitle(conv.title);
                          }}
                          title="Rename conversation"
                          aria-label="Rename conversation"
                          className="p-2 rounded-xl bg-surface hover:bg-hover border border-edge text-ink-muted hover:text-ink cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onExportConversation(conv, 'markdown')}
                          title="Export as Markdown"
                          aria-label="Export conversation"
                          className="p-2 rounded-xl bg-surface hover:bg-hover border border-edge text-ink-muted hover:text-ink cursor-pointer transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteConversation(conv.id)}
                          title="Delete conversation"
                          aria-label="Delete conversation"
                          className="p-2 rounded-xl bg-surface hover:bg-hover border border-edge text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* SECTION 2: AI MEMORY MANAGEMENT */}
        {section === 'memory' && (
          <section className="space-y-5">
            {memoryError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-200 font-semibold">
                {memoryError}
              </div>
            )}

            <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-ink">Custom Instructions</h2>
                  <p className="text-xs text-ink-muted">
                    Tell ELYA how you prefer her to reply across chats.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveInstructions}
                  disabled={savingInstructions}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {instructionsSaved ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{instructionsSaved ? 'Saved' : 'Save'}</span>
                </button>
              </div>
              <textarea
                value={customInstructions}
                onChange={e => setCustomInstructions(e.target.value)}
                placeholder="e.g., Keep answers friendly and concise, explain technical concepts step-by-step..."
                rows={3}
                className="w-full bg-elevated border border-edge focus:border-cta rounded-2xl p-3 text-xs sm:text-sm text-ink placeholder-ink-muted focus:outline-none resize-none leading-relaxed"
              />
            </div>

            <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-4">
              <div>
                <h2 className="text-sm font-extrabold text-ink">
                  Saved Memories ({memories.length})
                </h2>
                <p className="text-xs text-ink-muted">
                  Facts and preferences ELYA keeps in mind for you.
                </p>
              </div>

              <form onSubmit={handleAddMemory} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newFact}
                  onChange={e => setNewFact(e.target.value)}
                  placeholder="Add something for ELYA to remember..."
                  className="flex-1 bg-elevated border border-edge rounded-xl px-3.5 py-2 text-xs text-ink placeholder-ink-muted focus:outline-none focus:border-cta"
                />
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value as any)}
                  className="bg-elevated border border-edge rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-cta"
                >
                  <option value="preference">Preference</option>
                  <option value="personal">Personal</option>
                  <option value="work">Work</option>
                  <option value="technical">Interests</option>
                </select>
                <button
                  type="submit"
                  disabled={!newFact.trim() || addingMemory}
                  className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#B8A1E3] to-[#F6C6D8] text-[#40334F] text-xs font-extrabold cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Remember</span>
                </button>
              </form>

              {memories.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-elevated/60 border border-edge text-xs text-ink-muted">
                  No memories saved yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {memories.map(mem => (
                    <div
                      key={mem.id}
                      className="p-3.5 rounded-2xl bg-elevated/60 border border-edge flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-ink">{mem.fact}</p>
                        <p className="text-[11px] text-ink-muted mt-0.5 capitalize">
                          {mem.category}
                          <span aria-hidden="true"> · </span>
                          {new Date(mem.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onMemoryDeleted(mem.id)}
                        aria-label="Delete memory"
                        className="p-1.5 rounded-xl text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-surface cursor-pointer transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION 3: DOCUMENTS */}
        {section === 'documents' && (
          <section className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-ink">
                  Uploaded Documents ({documents.length})
                </h2>
                <p className="text-xs text-ink-muted">
                  Upload text, Markdown, CSV, PDF, or code files for chat &amp; analysis.
                </p>
              </div>

              <div>
                <input
                  ref={docInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.json,.csv,.py,.ts,.js,.html"
                  onChange={e => {
                    if (e.target.files?.[0]) handleUploadDoc(e.target.files[0]);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => docInputRef.current?.click()}
                  disabled={isUploadingDoc}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#B8A1E3] to-[#F6C6D8] text-[#40334F] text-xs font-extrabold cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingDoc ? 'Uploading...' : 'Upload Document'}</span>
                </button>
              </div>
            </div>

            {docError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-200">
                {docError}
              </div>
            )}

            {documents.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-elevated/60 border border-edge text-xs text-ink-muted">
                No documents uploaded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {documents.map(doc => (
                  <div
                    key={doc.id}
                    className="p-4 rounded-2xl bg-elevated/60 border border-edge flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">{doc.name}</p>
                      <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                        {Math.ceil(doc.fileSize / 1024)} KB
                        <span aria-hidden="true"> · </span>
                        {new Date(doc.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUseDocumentInChat(doc)}
                        className="px-3 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        Chat with file
                      </button>
                      <button
                        type="button"
                        onClick={() => onDocumentDeleted(doc.id)}
                        aria-label="Delete document"
                        className="p-2 rounded-xl bg-surface hover:bg-hover border border-edge text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* SECTION 4: PROFILE, SETTINGS & CLOUD AI CONNECTION STATUS */}
        {section === 'settings' && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* User Profile */}
            <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#B8A1E3]/25 text-cta">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-extrabold text-ink">User Profile</h2>
                </div>

                {user ? (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-semibold text-ink-muted hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                )}
              </div>

              {user ? (
                <form onSubmit={handleSaveProfile} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-ink">Display Name</label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={e => setProfileName(e.target.value)}
                      className="w-full bg-elevated border border-edge rounded-xl px-3.5 py-2 text-xs text-ink focus:outline-none focus:border-cta"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-ink">Email</label>
                    <input
                      type="text"
                      value={user.email}
                      readOnly
                      className="w-full bg-elevated/60 border border-edge rounded-xl px-3.5 py-2 text-xs text-ink-muted"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="text-xs font-semibold text-cta hover:underline cursor-pointer"
                    >
                      Switch account
                    </button>
                    <button
                      type="submit"
                      disabled={savingProfile || !profileName.trim()}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {profileSaved ? <Check className="w-3.5 h-3.5" /> : null}
                      <span>{profileSaved ? 'Saved' : 'Save Profile'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-ink-muted leading-relaxed">
                    You&apos;re using the shared guest workspace. Sign in or create an account to keep your own private history and memories.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#B8A1E3] to-[#F6C6D8] text-[#40334F] text-xs font-extrabold cursor-pointer"
                  >
                    Sign In or Create Account
                  </button>
                </div>
              )}
            </div>

            {/* Application Settings & Cloud Status */}
            <div className="space-y-5">
              {/* Theme Mode */}
              <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-3">
                <h2 className="text-sm font-extrabold text-ink">Appearance</h2>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTheme('light')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      theme === 'light'
                        ? 'bg-elevated border-[#B8A1E3] shadow-xs'
                        : 'bg-elevated/40 hover:bg-hover border-edge'
                    }`}
                  >
                    <Sun className="w-4 h-4 text-cta shrink-0" />
                    <div>
                      <p className="text-xs font-extrabold text-ink">Light Mode</p>
                      <p className="text-[11px] text-ink-muted">Lavender Dream</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleTheme('dark')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      theme === 'dark'
                        ? 'bg-elevated border-[#B8A1E3] shadow-xs'
                        : 'bg-elevated/40 hover:bg-hover border-edge'
                    }`}
                  >
                    <Moon className="w-4 h-4 text-[#F6C6D8] shrink-0" />
                    <div>
                      <p className="text-xs font-extrabold text-ink">Dark Mode</p>
                      <p className="text-[11px] text-ink-muted">Night Lavender</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Cloud AI Status */}
              <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-ink">Cloud AI Connection</h2>
                  <button
                    type="button"
                    onClick={async () => {
                      setCheckingStatus(true);
                      try {
                        await onCheckAiStatus();
                      } finally {
                        setCheckingStatus(false);
                      }
                    }}
                    disabled={checkingStatus}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-bold text-ink cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-cta ${checkingStatus ? 'animate-spin' : ''}`} />
                    <span>{checkingStatus ? 'Checking...' : 'Check'}</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-2xl bg-elevated border border-edge flex items-center gap-3">
                  <ElyaMascot
                    expression={aiStatus.online ? 'happy' : 'crying'}
                    size={44}
                    animated={false}
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-extrabold ${
                        aiStatus.online ? 'text-cta' : 'text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {aiStatus.online
                        ? 'ELYA is online 💜'
                        : 'ELYA is temporarily unavailable. Please try again.'}
                    </p>
                    {aiStatus.message && (
                      <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                        {aiStatus.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
