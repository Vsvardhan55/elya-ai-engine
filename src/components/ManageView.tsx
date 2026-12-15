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
  Eye,
  ShieldCheck,
  Cloud,
  ChevronDown,
  ChevronUp,
  Volume2,
} from 'lucide-react';
import {
  AiStatus,
  Conversation,
  DocumentItem,
  MemoryItem,
  ResponseStyle,
  ThemeMode,
  User,
} from '../types';
import { api } from '../services/api';
import { extractDocumentText, validateDocumentFile } from './DocumentModal';
import { ElyaMascot } from './ElyaMascot';

type ManageSection = 'history' | 'memory' | 'documents' | 'settings';

const PRESET_AVATARS = [
  { label: 'Waving ELYA', src: '/assets/mascot/waving.png' },
  { label: 'Happy ELYA', src: '/assets/mascot/happy.png' },
  { label: 'Excited ELYA', src: '/assets/mascot/excited.png' },
  { label: 'Thinking ELYA', src: '/assets/mascot/thinking.png' },
  { label: 'Laughing ELYA', src: '/assets/mascot/laughing.png' },
  { label: 'Sleepy ELYA', src: '/assets/mascot/sleepy.png' },
];

const LANGUAGE_OPTIONS = [
  'English',
  'Spanish',
  'French',
  'German',
  'Hindi',
  'Japanese',
  'Portuguese',
  'Arabic',
  'Korean',
];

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
  onMemoryUpdated: (mem: MemoryItem) => void;
  onMemoryDeleted: (id: string) => void;
  onClearAllMemories: () => Promise<void>;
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
  onMemoryUpdated,
  onMemoryDeleted,
  onClearAllMemories,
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
  const [editingMemId, setEditingMemId] = useState<string | null>(null);
  const [editMemFact, setEditMemFact] = useState('');
  const [editMemCategory, setEditMemCategory] = useState<'preference' | 'personal' | 'technical' | 'work'>('preference');
  const [confirmClearMemories, setConfirmClearMemories] = useState(false);
  const [customInstructions, setCustomInstructions] = useState(user?.customInstructions || '');
  const [savingInstructions, setSavingInstructions] = useState(false);
  const [instructionsSaved, setInstructionsSaved] = useState(false);
  const [addingMemory, setAddingMemory] = useState(false);
  const [memoryError, setMemoryError] = useState('');

  // Profile & Settings state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileAvatar, setProfileAvatar] = useState(user?.avatar || '/assets/mascot/happy.png');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState('');
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Preferences state
  const [language, setLanguage] = useState(user?.settings?.language || 'English');
  const [responseStyle, setResponseStyle] = useState<ResponseStyle>(
    user?.settings?.responseStyle || 'balanced'
  );
  const [voiceSpeed, setVoiceSpeed] = useState(user?.settings?.voiceSpeed ?? 1.0);
  const [autoSpeak, setAutoSpeak] = useState(user?.settings?.autoSpeak ?? false);
  const [useMemory, setUseMemory] = useState(user?.settings?.useMemory ?? true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [showAdminGuide, setShowAdminGuide] = useState(false);

  // Documents state
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docError, setDocError] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProfileName(user?.name || '');
    setProfileAvatar(user?.avatar || '/assets/mascot/happy.png');
    setCustomInstructions(user?.customInstructions || '');
    setLanguage(user?.settings?.language || 'English');
    setResponseStyle(user?.settings?.responseStyle || 'balanced');
    setVoiceSpeed(user?.settings?.voiceSpeed ?? 1.0);
    setAutoSpeak(user?.settings?.autoSpeak ?? false);
    setUseMemory(user?.settings?.useMemory ?? true);
  }, [user]);

  const filteredConversations = conversations.filter(c =>
    c.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const sectionTabs: Array<{ id: ManageSection; label: string; icon: React.ReactNode }> = [
    { id: 'history', label: 'History', icon: <History className="w-4 h-4" /> },
    { id: 'memory', label: 'Memory', icon: <Brain className="w-4 h-4" /> },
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

  const handleSaveMemoryEdit = async (id: string) => {
    if (!editMemFact.trim()) return;
    setMemoryError('');
    try {
      const updated = await api.updateMemory(id, {
        fact: editMemFact.trim(),
        category: editMemCategory,
      });
      onMemoryUpdated(updated);
      setEditingMemId(null);
    } catch (err: any) {
      setMemoryError(err?.message || 'Unable to update memory.');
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
      setMemoryError(err?.message || 'Unable to save personal instructions.');
    } finally {
      setSavingInstructions(false);
    }
  };

  const handleAvatarFileUpload = (file: File) => {
    setProfileError('');
    if (!file.type.startsWith('image/')) {
      setProfileError('Please choose a PNG, JPG, GIF, or WebP image file.');
      return;
    }
    if (file.size > 200 * 1024) {
      setProfileError('Profile images must be smaller than 200 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfileAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim() || savingProfile) return;
    setSavingProfile(true);
    setProfileError('');
    try {
      await onUpdateProfile({
        name: profileName.trim(),
        avatar: profileAvatar,
      });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2000);
    } catch (err: any) {
      setProfileError(err?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    try {
      await onUpdateProfile({
        settings: {
          language,
          responseStyle,
          voiceSpeed,
          autoSpeak,
          useMemory,
        },
      });
      setPrefsSaved(true);
      setTimeout(() => setPrefsSaved(false), 2000);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleUploadDoc = async (file: File) => {
    setDocError('');
    const validationErr = validateDocumentFile(file);
    if (validationErr) {
      setDocError(validationErr);
      return;
    }
    setIsUploadingDoc(true);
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
      if (docInputRef.current) docInputRef.current.value = '';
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
                History, personal memory, documents, preferences, and Cloud AI connection.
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
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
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

        {/* SECTION 1: CHAT HISTORY */}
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
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#B8A1E3] to-[#F6C6D8] text-[#40334F] text-xs font-extrabold cursor-pointer shadow-xs whitespace-nowrap"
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
                        className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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
                      className="px-3 py-2 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-semibold text-ink-muted hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      Clear History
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
                          aria-label="Export conversation as Markdown"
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

        {/* SECTION 2: AI MEMORY & PERSONAL INSTRUCTIONS */}
        {section === 'memory' && (
          <section className="space-y-5">
            {memoryError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-200 font-semibold">
                {memoryError}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-mint/20 border border-mint/60 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
              <div className="text-xs text-ink leading-relaxed">
                <span className="font-extrabold">Transparent Memory: </span>
                Chat History stores your past threads, while Personal Memory only keeps preferences you explicitly add here. You can edit, turn off, or clear memories anytime.
              </div>
            </div>

            <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-ink">Personal Instructions</h2>
                  <p className="text-xs text-ink-muted">
                    Tell ELYA how you prefer her to write and explain across chats.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveInstructions}
                  disabled={savingInstructions}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50 transition-colors whitespace-nowrap"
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-ink">
                    Saved Memories ({memories.length})
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Preferences and facts ELYA keeps in mind for you.
                  </p>
                </div>

                {memories.length > 0 && (
                  confirmClearMemories ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await onClearAllMemories();
                          setConfirmClearMemories(false);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm Clear Memory
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearMemories(false)}
                        className="px-3 py-1.5 rounded-xl bg-elevated border border-edge text-xs font-semibold text-ink cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearMemories(true)}
                      className="px-3 py-1.5 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-semibold text-ink-muted hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer transition-colors"
                    >
                      Clear Memory
                    </button>
                  )
                )}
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
                  className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#B8A1E3] to-[#F6C6D8] text-[#40334F] text-xs font-extrabold cursor-pointer disabled:opacity-40 whitespace-nowrap"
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
                  {memories.map(mem => {
                    const isEditing = editingMemId === mem.id;
                    return (
                      <div
                        key={mem.id}
                        className="p-3.5 rounded-2xl bg-elevated/60 border border-edge flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        {isEditing ? (
                          <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <input
                              type="text"
                              value={editMemFact}
                              onChange={e => setEditMemFact(e.target.value)}
                              autoFocus
                              className="flex-1 bg-surface border border-cta rounded-xl px-3 py-1.5 text-xs text-ink focus:outline-none"
                            />
                            <select
                              value={editMemCategory}
                              onChange={e => setEditMemCategory(e.target.value as any)}
                              className="bg-surface border border-edge rounded-xl px-2.5 py-1.5 text-xs font-semibold text-ink"
                            >
                              <option value="preference">Preference</option>
                              <option value="personal">Personal</option>
                              <option value="work">Work</option>
                              <option value="technical">Interests</option>
                            </select>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSaveMemoryEdit(mem.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-cta text-white text-xs font-bold cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingMemId(null)}
                                className="px-2.5 py-1.5 rounded-lg bg-surface border border-edge text-xs font-semibold text-ink-muted cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-medium text-ink">{mem.fact}</p>
                              <p className="text-[11px] text-ink-muted mt-0.5 capitalize">
                                {mem.category}
                                <span aria-hidden="true"> · </span>
                                {new Date(mem.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMemId(mem.id);
                                  setEditMemFact(mem.fact);
                                  setEditMemCategory(mem.category);
                                }}
                                title="Edit memory"
                                aria-label="Edit memory"
                                className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-surface cursor-pointer transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMemoryDeleted(mem.id)}
                                title="Delete memory"
                                aria-label="Delete memory"
                                className="p-1.5 rounded-xl text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-surface cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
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
                  PDF, TXT, Markdown, CSV, JSON, or code files up to 5 MB.
                </p>
              </div>

              <div>
                <input
                  ref={docInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.markdown,.json,.csv,.py,.ts,.js,.html"
                  onChange={e => {
                    if (e.target.files?.[0]) handleUploadDoc(e.target.files[0]);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => docInputRef.current?.click()}
                  disabled={isUploadingDoc}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#B8A1E3] to-[#F6C6D8] text-[#40334F] text-xs font-extrabold cursor-pointer shadow-xs whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingDoc ? 'Uploading...' : 'Upload Document'}</span>
                </button>
              </div>
            </div>

            {docError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-200 font-semibold">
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
                        {Math.max(1, Math.ceil(doc.fileSize / 1024))} KB
                        <span aria-hidden="true"> · </span>
                        {doc.textContent.length.toLocaleString()} chars
                        <span aria-hidden="true"> · </span>
                        {new Date(doc.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(doc)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-hover border border-edge text-ink text-xs font-bold cursor-pointer transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-cta" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUseDocumentInChat(doc)}
                        className="px-3 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                      >
                        Chat with file
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedDoc?.id === doc.id) setSelectedDoc(null);
                          onDocumentDeleted(doc.id);
                        }}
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

            {/* Document Detail Preview Drawer */}
            {selectedDoc && (
              <div className="p-5 rounded-2xl bg-elevated border border-[#B8A1E3]/60 space-y-3 animate-fadeIn">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-ink truncate">{selectedDoc.name}</h3>
                    <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                      {Math.max(1, Math.ceil(selectedDoc.fileSize / 1024))} KB
                      <span aria-hidden="true"> · </span>
                      {selectedDoc.mimeType || 'text/plain'}
                      <span aria-hidden="true"> · </span>
                      Uploaded {new Date(selectedDoc.uploadedAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDoc(null)}
                    aria-label="Close details"
                    className="p-1.5 rounded-xl bg-surface border border-edge text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto p-3.5 rounded-xl bg-surface border border-edge text-xs text-ink font-mono whitespace-pre-wrap leading-relaxed">
                  {selectedDoc.textContent.slice(0, 6000)}
                  {selectedDoc.textContent.length > 6000 ? '\n\n... (preview truncated)' : ''}
                </div>
              </div>
            )}
          </section>
        )}

        {/* SECTION 4: PROFILE, SETTINGS & CLOUD AI CONNECTION */}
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
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  {/* Avatar Picker */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <img
                        src={profileAvatar || '/assets/mascot/happy.png'}
                        alt="Profile avatar"
                        className="w-12 h-12 rounded-2xl object-cover border border-edge bg-elevated"
                      />
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-ink">Profile Image</p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            ref={avatarInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={e => {
                              if (e.target.files?.[0]) handleAvatarFileUpload(e.target.files[0]);
                            }}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => avatarInputRef.current?.click()}
                            className="px-2.5 py-1 rounded-lg bg-elevated hover:bg-hover border border-edge text-[11px] font-bold text-ink cursor-pointer"
                          >
                            Upload Photo
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {PRESET_AVATARS.map(preset => (
                        <button
                          key={preset.src}
                          type="button"
                          onClick={() => setProfileAvatar(preset.src)}
                          title={preset.label}
                          className={`p-1 rounded-xl border transition-all cursor-pointer ${
                            profileAvatar === preset.src
                              ? 'border-cta bg-elevated shadow-xs'
                              : 'border-edge bg-surface hover:bg-hover'
                          }`}
                        >
                          <img
                            src={preset.src}
                            alt={preset.label}
                            className="w-8 h-8 rounded-lg object-contain"
                          />
                        </button>
                      ))}
                    </div>

                    {profileError && (
                      <p className="text-xs text-rose-600 dark:text-rose-300 font-semibold">
                        {profileError}
                      </p>
                    )}
                  </div>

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
                    You&apos;re using the shared guest workspace. Sign in or create an account to keep your own private history, avatar, and memories.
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

            {/* Right Column: Appearance, Preferences & Cloud AI */}
            <div className="space-y-5">
              {/* Theme Mode */}
              <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-3">
                <h2 className="text-sm font-extrabold text-ink">Theme</h2>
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
                      <p className="text-xs font-extrabold text-ink">Lavender Dream 💜</p>
                      <p className="text-[11px] text-ink-muted">Soft pastel light mode</p>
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
                      <p className="text-xs font-extrabold text-ink">Midnight Galaxy 🌙</p>
                      <p className="text-[11px] text-ink-muted">Deep purple dark mode</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Assistant, Voice & Privacy Preferences */}
              <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-ink">Preferences &amp; Privacy</h2>
                  <button
                    type="button"
                    onClick={handleSavePreferences}
                    disabled={savingPrefs}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {prefsSaved ? <Check className="w-3.5 h-3.5" /> : null}
                    <span>{prefsSaved ? 'Saved' : 'Save Preferences'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-ink">Preferred Language</label>
                    <select
                      value={language}
                      onChange={e => setLanguage(e.target.value)}
                      className="w-full bg-elevated border border-edge rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-cta"
                    >
                      {LANGUAGE_OPTIONS.map(lang => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-ink">Response Style</label>
                    <select
                      value={responseStyle}
                      onChange={e => setResponseStyle(e.target.value as ResponseStyle)}
                      className="w-full bg-elevated border border-edge rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-cta"
                    >
                      <option value="balanced">Balanced</option>
                      <option value="concise">Concise</option>
                      <option value="detailed">Detailed</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-ink flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-cta" />
                      <span>Voice Speed</span>
                    </span>
                    <span className="font-mono text-ink-muted tabular-nums">{voiceSpeed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.85"
                    max="1.25"
                    step="0.05"
                    value={voiceSpeed}
                    onChange={e => setVoiceSpeed(parseFloat(e.target.value))}
                    className="w-full accent-cta cursor-pointer"
                  />
                </div>

                <div className="space-y-2.5 pt-1 text-xs">
                  <label className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-elevated/60 border border-edge cursor-pointer">
                    <span className="font-semibold text-ink">Auto-speak ELYA replies aloud</span>
                    <input
                      type="checkbox"
                      checked={autoSpeak}
                      onChange={e => setAutoSpeak(e.target.checked)}
                      className="accent-cta w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-elevated/60 border border-edge cursor-pointer">
                    <span className="font-semibold text-ink">Use Personal Memory in chats</span>
                    <input
                      type="checkbox"
                      checked={useMemory}
                      onChange={e => setUseMemory(e.target.checked)}
                      className="accent-cta w-4 h-4"
                    />
                  </label>
                </div>
              </div>

              {/* Cloud AI Status */}
              <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-edge shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-cta" />
                    <span>Cloud AI Connection</span>
                  </h2>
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

                <button
                  type="button"
                  onClick={() => setShowAdminGuide(prev => !prev)}
                  className="flex items-center justify-between w-full px-3 py-2 rounded-xl bg-elevated/60 hover:bg-hover border border-edge text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer transition-colors"
                >
                  <span>Administrator API Setup Notes</span>
                  {showAdminGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {showAdminGuide && (
                  <div className="p-3.5 rounded-2xl bg-elevated/80 border border-edge text-xs text-ink-muted space-y-1.5 leading-relaxed">
                    <p className="font-bold text-ink">Server-Side Google Gemini Setup</p>
                    <p>
                      Set <code className="px-1 py-0.5 rounded bg-surface border border-edge font-mono text-cta">GEMINI_API_KEY</code> in your server environment or <code className="px-1 py-0.5 rounded bg-surface border border-edge font-mono text-cta">.env</code> file and restart the server.
                    </p>
                    <p>
                      API keys stay strictly on the Express backend and are never exposed to the browser.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
