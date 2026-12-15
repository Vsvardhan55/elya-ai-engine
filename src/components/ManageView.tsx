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
  KeyRound,
  Copy,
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
import {
  COMPANION_CATEGORIES,
  COMPANION_CHARACTERS,
  CompanionCategory,
  resolveUserCompanion,
} from '../data/companions';
import {
  CosmicBadge,
  CosmicButton,
  CosmicCard,
  CosmicInput,
  CosmicSelect,
  CosmicTabs,
  CosmicTextarea,
  CosmicToggle,
  ManageSection,
} from './cosmic';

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
  activeSection?: ManageSection;
  onSectionChange?: (section: ManageSection) => void;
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
  onOpenRegister: () => void;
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
  activeSection,
  onSectionChange,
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
  onOpenRegister,
  onLogout,
  onToggleTheme,
  onCheckAiStatus,
}) => {
  const [internalSection, setInternalSection] = useState<ManageSection>('history');
  const section = activeSection ?? internalSection;
  const setSection = (next: ManageSection) => {
    setInternalSection(next);
    onSectionChange?.(next);
  };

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

  // Profile & Settings -> Personalization state
  const resolvedCompanion = resolveUserCompanion(user);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileAvatar, setProfileAvatar] = useState(user?.avatar || resolvedCompanion.image);
  const [profileCompanionId, setProfileCompanionId] = useState(resolvedCompanion.id);
  const [companionFilter, setCompanionFilter] = useState<'All' | CompanionCategory>('All');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [copiedAccessId, setCopiedAccessId] = useState(false);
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
    const nextComp = resolveUserCompanion(user);
    setProfileName(user?.name || '');
    setProfileAvatar(user?.avatar || nextComp.image);
    setProfileCompanionId(nextComp.id);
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
    { id: 'history', label: 'History', icon: <History className="w-3.5 h-3.5" /> },
    { id: 'memory', label: 'Memory', icon: <Brain className="w-3.5 h-3.5" /> },
    { id: 'documents', label: 'Documents', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-3.5 h-3.5" /> },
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
    const chosenCompanion = COMPANION_CHARACTERS.find(c => c.id === profileCompanionId);
    try {
      await onUpdateProfile({
        name: profileName.trim(),
        avatar: profileAvatar,
        companionId: chosenCompanion?.id || profileCompanionId,
        companionName: chosenCompanion?.name || resolvedCompanion.name,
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
    <main className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-7">
      <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn">
        {/* Header & Sub-Navigation */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ElyaMascot
              expression="happy"
              customSrc={user ? user.avatar || resolvedCompanion.image : undefined}
              customAlt={`${resolvedCompanion.name} companion`}
              size={54}
              animated
              priority
            />
            <div>
              <h1 className="text-2xl font-black tracking-tight cosmic-text-gradient">
                Manage My Space
              </h1>
              <p className="text-xs sm:text-sm text-[#A5B4CC]">
                History, personal memory, documents, preferences, and Cloud AI connection.
              </p>
            </div>
          </div>

          <CosmicTabs
            tabs={sectionTabs}
            activeTab={section}
            onChange={setSection}
            variant="segmented"
            ariaLabel="Manage workspace sections"
          />
        </div>

        {/* SECTION 1: CHAT HISTORY */}
        {section === 'history' && (
          <CosmicCard glow="violet" className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 max-w-sm">
                <CosmicInput
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search conversations..."
                  leftIcon={<Search className="w-4 h-4 text-[#718096]" />}
                />
              </div>

              <div className="flex items-center gap-2">
                <CosmicButton type="button" variant="primary" size="sm" onClick={onNewChat}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Conversation</span>
                </CosmicButton>

                {conversations.length > 0 && (
                  confirmClearAll ? (
                    <div className="flex items-center gap-1.5">
                      <CosmicButton
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          onClearAllConversations();
                          setConfirmClearAll(false);
                        }}
                      >
                        Confirm Clear All
                      </CosmicButton>
                      <CosmicButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setConfirmClearAll(false)}
                      >
                        Cancel
                      </CosmicButton>
                    </div>
                  ) : (
                    <CosmicButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfirmClearAll(true)}
                    >
                      Clear History
                    </CosmicButton>
                  )
                )}
              </div>
            </div>

            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-[#0B1026]/80 border border-[rgba(139,92,246,0.2)] text-xs text-[#A5B4CC]">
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
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                        isActive
                          ? 'bg-[#1D1845]/90 border-[#22D3EE]/55 shadow-[0_0_20px_rgba(34,211,238,0.16)]'
                          : 'bg-[#0B1026]/75 hover:bg-[#17142D]/90 border-[rgba(139,92,246,0.2)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <CosmicInput
                              type="text"
                              value={editTitle}
                              onChange={e => setEditTitle(e.target.value)}
                              autoFocus
                              wrapperClassName="flex-1"
                              className="py-1.5 text-xs font-bold"
                              onKeyDown={e => {
                                if (e.key === 'Enter' && editTitle.trim()) {
                                  onRenameConversation(conv.id, editTitle.trim());
                                  setEditingConvId(null);
                                }
                                if (e.key === 'Escape') setEditingConvId(null);
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (editTitle.trim()) onRenameConversation(conv.id, editTitle.trim());
                                setEditingConvId(null);
                              }}
                              aria-label="Save title"
                              className="p-2 rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] text-[#070716] cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingConvId(null)}
                              aria-label="Cancel rename"
                              className="p-2 rounded-xl bg-[#17142D] border border-[rgba(139,92,246,0.3)] text-[#A5B4CC] hover:text-[#F8FAFC] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-extrabold text-[#F8FAFC] truncate">
                                {conv.title}
                              </p>
                              {isActive && <CosmicBadge variant="cyan">Active</CosmicBadge>}
                            </div>
                            <p className="text-xs text-[#A5B4CC] mt-0.5 tabular-nums">
                              Updated {new Date(conv.updatedAt).toLocaleDateString()}
                              <span aria-hidden="true"> · </span>
                              {new Date(conv.updatedAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <CosmicButton
                          type="button"
                          variant="primary"
                          size="xs"
                          onClick={() => onSelectConversation(conv.id)}
                        >
                          <MessageCircleHeart className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </CosmicButton>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingConvId(conv.id);
                            setEditTitle(conv.title);
                          }}
                          title="Rename conversation"
                          aria-label="Rename conversation"
                          className="p-2 rounded-xl bg-[#17142D] hover:bg-[#231E46] border border-[rgba(139,92,246,0.26)] text-[#A5B4CC] hover:text-[#F8FAFC] cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onExportConversation(conv, 'markdown')}
                          title="Export as Markdown"
                          aria-label="Export conversation as Markdown"
                          className="p-2 rounded-xl bg-[#17142D] hover:bg-[#231E46] border border-[rgba(139,92,246,0.26)] text-[#A5B4CC] hover:text-cyan-300 cursor-pointer transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteConversation(conv.id)}
                          title="Delete conversation"
                          aria-label="Delete conversation"
                          className="p-2 rounded-xl bg-[#17142D] hover:bg-rose-950/60 border border-[rgba(139,92,246,0.26)] hover:border-rose-400/50 text-[#A5B4CC] hover:text-rose-300 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CosmicCard>
        )}

        {/* SECTION 2: AI MEMORY & PERSONAL INSTRUCTIONS */}
        {section === 'memory' && (
          <section className="space-y-5">
            {memoryError && (
              <div className="p-3.5 rounded-2xl bg-rose-950/75 border border-rose-500/45 text-xs text-rose-200 font-semibold">
                {memoryError}
              </div>
            )}

            <CosmicCard className="p-4 border-cyan-400/35 bg-[#0D1A2D]/75 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
              <div className="text-xs text-[#F8FAFC] leading-relaxed">
                <span className="font-extrabold text-[#22D3EE]">Transparent Memory: </span>
                Chat History stores your past threads, while Personal Memory only keeps preferences you explicitly add here. You can edit, turn off, or clear memories anytime.
              </div>
            </CosmicCard>

            <CosmicCard glow="violet" className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#F8FAFC]">Personal Instructions</h2>
                  <p className="text-xs text-[#A5B4CC]">
                    Tell ELYA how you prefer her to write and explain across chats.
                  </p>
                </div>
                <CosmicButton
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleSaveInstructions}
                  disabled={savingInstructions}
                >
                  {instructionsSaved ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{instructionsSaved ? 'Saved' : 'Save'}</span>
                </CosmicButton>
              </div>
              <CosmicTextarea
                value={customInstructions}
                onChange={e => setCustomInstructions(e.target.value)}
                placeholder="e.g., Keep answers friendly and concise, explain technical concepts step-by-step..."
                rows={3}
                className="text-xs sm:text-sm resize-none leading-relaxed"
              />
            </CosmicCard>

            <CosmicCard glow="cyan" className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#F8FAFC]">
                    Saved Memories ({memories.length})
                  </h2>
                  <p className="text-xs text-[#A5B4CC]">
                    Preferences and facts ELYA keeps in mind for you.
                  </p>
                </div>

                {memories.length > 0 && (
                  confirmClearMemories ? (
                    <div className="flex items-center gap-1.5">
                      <CosmicButton
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={async () => {
                          await onClearAllMemories();
                          setConfirmClearMemories(false);
                        }}
                      >
                        Confirm Clear Memory
                      </CosmicButton>
                      <CosmicButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setConfirmClearMemories(false)}
                      >
                        Cancel
                      </CosmicButton>
                    </div>
                  ) : (
                    <CosmicButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfirmClearMemories(true)}
                    >
                      Clear Memory
                    </CosmicButton>
                  )
                )}
              </div>

              <form onSubmit={handleAddMemory} className="flex flex-col sm:flex-row gap-2">
                <CosmicInput
                  type="text"
                  value={newFact}
                  onChange={e => setNewFact(e.target.value)}
                  placeholder="Add something for ELYA to remember..."
                  wrapperClassName="flex-1"
                  className="text-xs py-2"
                />
                <CosmicSelect
                  value={category}
                  onChange={e => setCategory(e.target.value as any)}
                >
                  <option value="preference">Preference</option>
                  <option value="personal">Personal</option>
                  <option value="work">Work</option>
                  <option value="technical">Interests</option>
                </CosmicSelect>
                <CosmicButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!newFact.trim() || addingMemory}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Remember</span>
                </CosmicButton>
              </form>

              {memories.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-[#0B1026]/80 border border-[rgba(139,92,246,0.2)] text-xs text-[#A5B4CC]">
                  No memories saved yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {memories.map(mem => {
                    const isEditing = editingMemId === mem.id;
                    return (
                      <div
                        key={mem.id}
                        className="p-3.5 rounded-2xl bg-[#0B1026]/80 border border-[rgba(139,92,246,0.22)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        {isEditing ? (
                          <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <CosmicInput
                              type="text"
                              value={editMemFact}
                              onChange={e => setEditMemFact(e.target.value)}
                              autoFocus
                              wrapperClassName="flex-1"
                              className="py-1.5 text-xs"
                            />
                            <CosmicSelect
                              value={editMemCategory}
                              onChange={e => setEditMemCategory(e.target.value as any)}
                            >
                              <option value="preference">Preference</option>
                              <option value="personal">Personal</option>
                              <option value="work">Work</option>
                              <option value="technical">Interests</option>
                            </CosmicSelect>
                            <div className="flex items-center gap-1.5">
                              <CosmicButton
                                type="button"
                                variant="primary"
                                size="xs"
                                onClick={() => handleSaveMemoryEdit(mem.id)}
                              >
                                Save
                              </CosmicButton>
                              <CosmicButton
                                type="button"
                                variant="secondary"
                                size="xs"
                                onClick={() => setEditingMemId(null)}
                              >
                                Cancel
                              </CosmicButton>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0 space-y-1">
                              <p className="text-xs sm:text-sm font-medium text-[#F8FAFC]">{mem.fact}</p>
                              <div className="flex items-center gap-2">
                                <CosmicBadge variant="violet" className="capitalize">
                                  {mem.category}
                                </CosmicBadge>
                                <span className="text-[11px] text-[#718096] tabular-nums">
                                  {new Date(mem.createdAt).toLocaleDateString()}
                                </span>
                              </div>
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
                                className="p-2 rounded-xl text-[#A5B4CC] hover:text-[#F8FAFC] hover:bg-[#1E1A3E] cursor-pointer transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMemoryDeleted(mem.id)}
                                title="Delete memory"
                                aria-label="Delete memory"
                                className="p-2 rounded-xl text-[#A5B4CC] hover:text-rose-300 hover:bg-rose-950/40 cursor-pointer transition-colors"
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
            </CosmicCard>
          </section>
        )}

        {/* SECTION 3: DOCUMENTS */}
        {section === 'documents' && (
          <CosmicCard glow="violet" className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#F8FAFC]">
                  Uploaded Documents ({documents.length})
                </h2>
                <p className="text-xs text-[#A5B4CC]">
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
                <CosmicButton
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => docInputRef.current?.click()}
                  disabled={isUploadingDoc}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingDoc ? 'Uploading...' : 'Upload Document'}</span>
                </CosmicButton>
              </div>
            </div>

            {docError && (
              <div className="p-3.5 rounded-2xl bg-rose-950/75 border border-rose-500/45 text-xs text-rose-200 font-semibold">
                {docError}
              </div>
            )}

            {documents.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-[#0B1026]/80 border border-[rgba(139,92,246,0.2)] text-xs text-[#A5B4CC]">
                No documents uploaded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {documents.map(doc => (
                  <div
                    key={doc.id}
                    className="p-4 rounded-2xl bg-[#0B1026]/80 border border-[rgba(139,92,246,0.22)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#F8FAFC] truncate">{doc.name}</p>
                      <p className="text-xs text-[#A5B4CC] mt-0.5 tabular-nums">
                        {Math.max(1, Math.ceil(doc.fileSize / 1024))} KB
                        <span aria-hidden="true"> · </span>
                        {doc.textContent.length.toLocaleString()} chars
                        <span aria-hidden="true"> · </span>
                        {new Date(doc.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <CosmicButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={() => setSelectedDoc(doc)}
                      >
                        <Eye className="w-3.5 h-3.5 text-[#22D3EE]" />
                        <span>Details</span>
                      </CosmicButton>
                      <CosmicButton
                        type="button"
                        variant="primary"
                        size="xs"
                        onClick={() => onUseDocumentInChat(doc)}
                      >
                        Chat with file
                      </CosmicButton>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedDoc?.id === doc.id) setSelectedDoc(null);
                          onDocumentDeleted(doc.id);
                        }}
                        aria-label="Delete document"
                        className="p-2 rounded-xl bg-[#17142D] hover:bg-rose-950/60 border border-[rgba(139,92,246,0.26)] hover:border-rose-400/50 text-[#A5B4CC] hover:text-rose-300 cursor-pointer transition-colors"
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
              <div className="p-5 rounded-2xl bg-[#0B1026]/95 border border-[#22D3EE]/45 space-y-3 animate-fadeIn">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-[#F8FAFC] truncate">{selectedDoc.name}</h3>
                    <p className="text-xs text-[#A5B4CC] mt-0.5 tabular-nums">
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
                    className="p-1.5 rounded-xl bg-[#17142D] border border-[rgba(139,92,246,0.3)] text-[#A5B4CC] hover:text-[#F8FAFC] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto p-3.5 rounded-xl bg-[#070818] border border-[rgba(139,92,246,0.25)] text-xs text-[#F8FAFC] font-mono whitespace-pre-wrap leading-relaxed">
                  {selectedDoc.textContent.slice(0, 6000)}
                  {selectedDoc.textContent.length > 6000 ? '\n\n... (preview truncated)' : ''}
                </div>
              </div>
            )}
          </CosmicCard>
        )}

        {/* SECTION 4: PROFILE, SETTINGS & CLOUD AI CONNECTION */}
        {section === 'settings' && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* User Profile & Personalization */}
            <CosmicCard glow="violet" className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-cyan-300">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-extrabold text-[#F8FAFC]">
                    Personalization · Change Companion
                  </h2>
                </div>

                {user ? (
                  <CosmicButton type="button" variant="secondary" size="xs" onClick={onLogout}>
                    <LogOut className="w-3.5 h-3.5 text-rose-300" />
                    <span>Sign Out</span>
                  </CosmicButton>
                ) : (
                  <CosmicButton type="button" variant="primary" size="xs" onClick={onOpenAuth}>
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </CosmicButton>
                )}
              </div>

              {user ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  {/* Personalization: 24 Companions & Avatar Picker */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl border border-[#22D3EE]/45 bg-[#0B1026] flex items-center justify-center shrink-0 p-1 shadow-[0_0_16px_rgba(34,211,238,0.2)]">
                          <img
                            src={profileAvatar || '/assets/mascot/waving.png'}
                            alt="Profile companion avatar"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#F8FAFC] truncate">
                            Active Companion:{' '}
                            {COMPANION_CHARACTERS.find(c => c.id === profileCompanionId)?.name ||
                              resolvedCompanion.name}
                          </p>
                          <p className="text-[11px] text-[#A5B4CC] truncate">
                            {COMPANION_CHARACTERS.find(c => c.id === profileCompanionId)
                              ?.welcomeMessage || resolvedCompanion.welcomeMessage}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={e => {
                            if (e.target.files?.[0]) handleAvatarFileUpload(e.target.files[0]);
                          }}
                          className="hidden"
                        />
                        <CosmicButton
                          type="button"
                          variant="secondary"
                          size="xs"
                          onClick={() => avatarInputRef.current?.click()}
                        >
                          Upload Photo
                        </CosmicButton>
                      </div>
                    </div>

                    {/* Category Filter Tabs */}
                    <CosmicTabs
                      tabs={(['All', ...COMPANION_CATEGORIES] as const).map(cat => ({
                        id: cat,
                        label: cat,
                      }))}
                      activeTab={companionFilter}
                      onChange={setCompanionFilter}
                      variant="segmented"
                      ariaLabel="Filter companion characters"
                      className="w-full"
                    />

                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-52 overflow-y-auto pr-0.5 pt-0.5">
                      {(companionFilter === 'All'
                        ? COMPANION_CHARACTERS
                        : COMPANION_CHARACTERS.filter(c => c.category === companionFilter)
                      ).map(preset => {
                        const active =
                          profileCompanionId === preset.id && profileAvatar === preset.image;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setProfileCompanionId(preset.id);
                              setProfileAvatar(preset.image);
                            }}
                            title={`${preset.name} — ${preset.description}`}
                            className={`relative p-1.5 rounded-xl border flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                              active
                                ? 'border-[#22D3EE] bg-[#1E1A46] ring-1 ring-[#8B5CF6]/70 shadow-[0_0_14px_rgba(34,211,238,0.28)]'
                                : 'border-[rgba(139,92,246,0.22)] bg-[#0B1026]/75 hover:bg-[#17142D]'
                            }`}
                          >
                            {active && (
                              <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#22D3EE] to-[#8B5CF6] text-[#070716] flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                            )}
                            <img
                              src={preset.image}
                              alt={preset.name}
                              loading="lazy"
                              className="w-8 h-8 rounded-lg object-contain"
                            />
                            <span className="text-[10px] font-bold text-[#F8FAFC] truncate w-full text-center">
                              {preset.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {profileError && (
                      <p className="text-xs text-rose-300 font-semibold">{profileError}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="manage-display-name" className="text-xs font-bold text-[#F8FAFC]">
                      Display Name
                    </label>
                    <CosmicInput
                      id="manage-display-name"
                      type="text"
                      value={profileName}
                      onChange={e => setProfileName(e.target.value)}
                      className="text-xs py-2"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="manage-email" className="text-xs font-bold text-[#F8FAFC]">
                      Email
                    </label>
                    <CosmicInput
                      id="manage-email"
                      type="text"
                      value={user.email}
                      readOnly
                      className="text-xs py-2 text-[#A5B4CC]"
                    />
                  </div>

                  {user.accessId && (
                    <div className="p-3.5 rounded-2xl bg-[#0B1026]/85 border border-[rgba(139,92,246,0.28)] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#A5B4CC] flex items-center gap-1">
                          <KeyRound className="w-3 h-3 text-[#22D3EE]" />
                          <span>8-Character Access ID</span>
                        </p>
                        <p className="font-mono text-sm font-black tracking-[0.22em] text-[#22D3EE] mt-0.5 tabular-nums">
                          {user.accessId}
                        </p>
                      </div>
                      <CosmicButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={() => {
                          navigator.clipboard?.writeText(user.accessId || '').catch(() => {});
                          setCopiedAccessId(true);
                          setTimeout(() => setCopiedAccessId(false), 1800);
                        }}
                      >
                        {copiedAccessId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#22D3EE]" />
                        )}
                        <span>{copiedAccessId ? 'Copied' : 'Copy'}</span>
                      </CosmicButton>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="text-xs font-semibold text-[#22D3EE] hover:underline cursor-pointer"
                      >
                        Switch account
                      </button>
                      <button
                        type="button"
                        onClick={onOpenRegister}
                        className="text-xs font-semibold text-[#A5B4CC] hover:text-[#F8FAFC] hover:underline cursor-pointer"
                      >
                        New account
                      </button>
                    </div>
                    <CosmicButton
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={savingProfile || !profileName.trim()}
                    >
                      {profileSaved ? <Check className="w-3.5 h-3.5" /> : null}
                      <span>{profileSaved ? 'Saved' : 'Save Profile'}</span>
                    </CosmicButton>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-[#A5B4CC] leading-relaxed">
                    You&apos;re using the shared guest workspace. Sign in with your 8-character Access ID or create a new account to keep your own private history, avatar, and memories.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <CosmicButton type="button" variant="secondary" size="sm" onClick={onOpenAuth}>
                      Sign In
                    </CosmicButton>
                    <CosmicButton type="button" variant="primary" size="sm" onClick={onOpenRegister}>
                      Create Account
                    </CosmicButton>
                  </div>
                </div>
              )}
            </CosmicCard>

            {/* Right Column: Cosmic Ambiance, Preferences & Cloud AI */}
            <div className="space-y-5">
              {/* Cosmic Galaxy Ambiance */}
              <CosmicCard className="p-5 sm:p-6 space-y-3">
                <h2 className="text-sm font-extrabold text-[#F8FAFC]">Cosmic Ambiance</h2>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTheme('light')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      theme === 'light'
                        ? 'bg-[#1D1845]/95 border-[#22D3EE]/60 shadow-[0_0_18px_rgba(34,211,238,0.18)]'
                        : 'bg-[#0B1026]/75 hover:bg-[#17142D] border-[rgba(139,92,246,0.22)]'
                    }`}
                  >
                    <Sun className="w-4 h-4 text-[#22D3EE] shrink-0" />
                    <div>
                      <p className="text-xs font-extrabold text-[#F8FAFC]">Cosmic Nebula</p>
                      <p className="text-[11px] text-[#A5B4CC]">Luminous violet glow</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleTheme('dark')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      theme === 'dark'
                        ? 'bg-[#1D1845]/95 border-[#8B5CF6]/70 shadow-[0_0_18px_rgba(139,92,246,0.22)]'
                        : 'bg-[#0B1026]/75 hover:bg-[#17142D] border-[rgba(139,92,246,0.22)]'
                    }`}
                  >
                    <Moon className="w-4 h-4 text-[#D946EF] shrink-0" />
                    <div>
                      <p className="text-xs font-extrabold text-[#F8FAFC]">Deep Space</p>
                      <p className="text-[11px] text-[#A5B4CC]">Midnight contrast</p>
                    </div>
                  </button>
                </div>
              </CosmicCard>

              {/* Assistant, Voice & Privacy Preferences */}
              <CosmicCard className="p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#F8FAFC]">Preferences &amp; Privacy</h2>
                  <CosmicButton
                    type="button"
                    variant="primary"
                    size="xs"
                    onClick={handleSavePreferences}
                    disabled={savingPrefs}
                  >
                    {prefsSaved ? <Check className="w-3.5 h-3.5" /> : null}
                    <span>{prefsSaved ? 'Saved' : 'Save Preferences'}</span>
                  </CosmicButton>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="pref-language" className="text-xs font-bold text-[#F8FAFC]">
                      Preferred Language
                    </label>
                    <CosmicSelect
                      id="pref-language"
                      value={language}
                      onChange={e => setLanguage(e.target.value)}
                      className="w-full"
                    >
                      {LANGUAGE_OPTIONS.map(lang => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </CosmicSelect>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="pref-style" className="text-xs font-bold text-[#F8FAFC]">
                      Response Style
                    </label>
                    <CosmicSelect
                      id="pref-style"
                      value={responseStyle}
                      onChange={e => setResponseStyle(e.target.value as ResponseStyle)}
                      className="w-full"
                    >
                      <option value="balanced">Balanced</option>
                      <option value="concise">Concise</option>
                      <option value="detailed">Detailed</option>
                    </CosmicSelect>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#F8FAFC] flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-[#22D3EE]" />
                      <span>Voice Speed</span>
                    </span>
                    <span className="font-mono text-[#A5B4CC] tabular-nums">
                      {voiceSpeed.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.85"
                    max="1.25"
                    step="0.05"
                    value={voiceSpeed}
                    onChange={e => setVoiceSpeed(parseFloat(e.target.value))}
                    aria-label="Voice Speed"
                    className="w-full accent-[#22D3EE] cursor-pointer"
                  />
                </div>

                <div className="space-y-2.5 pt-1">
                  <CosmicToggle
                    checked={autoSpeak}
                    onChange={setAutoSpeak}
                    label="Auto-speak ELYA replies aloud"
                  />
                  <CosmicToggle
                    checked={useMemory}
                    onChange={setUseMemory}
                    label="Use Personal Memory in chats"
                  />
                </div>
              </CosmicCard>

              {/* Cloud AI Status */}
              <CosmicCard glow="cyan" className="p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#F8FAFC] flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-[#22D3EE]" />
                    <span>Cloud AI Connection</span>
                  </h2>
                  <CosmicButton
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={async () => {
                      setCheckingStatus(true);
                      try {
                        await onCheckAiStatus();
                      } finally {
                        setCheckingStatus(false);
                      }
                    }}
                    disabled={checkingStatus}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#22D3EE] ${checkingStatus ? 'animate-spin' : ''}`}
                    />
                    <span>{checkingStatus ? 'Checking...' : 'Check'}</span>
                  </CosmicButton>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#0B1026]/85 border border-[rgba(139,92,246,0.24)] flex items-center gap-3">
                  <ElyaMascot
                    expression={aiStatus.online ? 'happy' : 'crying'}
                    size={44}
                    animated={false}
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <p
                        className={`text-sm font-extrabold ${
                          aiStatus.online ? 'text-[#22D3EE]' : 'text-rose-300'
                        }`}
                      >
                        {aiStatus.online
                          ? 'ELYA is online 💜'
                          : 'Connection unavailable. Please try again.'}
                      </p>
                    </div>
                    {aiStatus.message && (
                      <p className="text-xs text-[#A5B4CC] leading-relaxed">{aiStatus.message}</p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdminGuide(prev => !prev)}
                  className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl bg-[#0B1026]/80 hover:bg-[#17142D] border border-[rgba(139,92,246,0.24)] text-xs font-semibold text-[#A5B4CC] hover:text-[#F8FAFC] cursor-pointer transition-colors"
                >
                  <span>Administrator API Setup Notes</span>
                  {showAdminGuide ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {showAdminGuide && (
                  <div className="p-3.5 rounded-2xl bg-[#090C20]/90 border border-[rgba(139,92,246,0.26)] text-xs text-[#A5B4CC] space-y-1.5 leading-relaxed">
                    <p className="font-bold text-[#F8FAFC]">Server-Side Google Gemini Setup</p>
                    <p>
                      Set{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#17142D] border border-[rgba(139,92,246,0.3)] font-mono text-[#22D3EE]">
                        GEMINI_API_KEY
                      </code>{' '}
                      in your server environment or{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#17142D] border border-[rgba(139,92,246,0.3)] font-mono text-[#22D3EE]">
                        .env
                      </code>{' '}
                      file and restart the server.
                    </p>
                    <p>
                      API keys stay strictly on the Express backend and are never exposed to the browser.
                    </p>
                  </div>
                )}
              </CosmicCard>
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
