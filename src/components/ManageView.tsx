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
  Bell,
  Cpu,
  Sliders,
  Lock,
  Globe,
  Palette,
  Users,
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
import { useToast } from './ui';

export type ManageViewSection = ManageSection | 'profile';

type SettingsGroup =
  | 'general'
  | 'appearance'
  | 'account'
  | 'ai-preferences'
  | 'ai-models'
  | 'voice'
  | 'notifications'
  | 'privacy';

const SETTINGS_GROUPS: Array<{
  id: SettingsGroup;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'general', label: 'General', icon: Globe },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'account', label: 'Account', icon: UserIcon },
  { id: 'ai-preferences', label: 'AI Preferences', icon: Sliders },
  { id: 'ai-models', label: 'AI Models', icon: Cpu },
  { id: 'voice', label: 'Voice & Speech', icon: Volume2 },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'privacy', label: 'Privacy & Security', icon: Lock },
];

type DocFilter = 'all' | 'pdf' | 'text' | 'code' | 'data';

function getDocTypeBucket(name: string): DocFilter {
  const lower = name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.json') || lower.endsWith('.csv')) return 'data';
  if (
    lower.endsWith('.py') ||
    lower.endsWith('.ts') ||
    lower.endsWith('.tsx') ||
    lower.endsWith('.js') ||
    lower.endsWith('.jsx') ||
    lower.endsWith('.html')
  ) {
    return 'code';
  }
  return 'text';
}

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
  activeSection?: ManageViewSection;
  onSectionChange?: (section: ManageViewSection) => void;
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
  onOpenCompanions?: () => void;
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
  onOpenCompanions,
  onLogout,
  onToggleTheme,
  onCheckAiStatus,
}) => {
  const { notify } = useToast();
  const [internalSection, setInternalSection] = useState<ManageViewSection>('history');
  const section = activeSection ?? internalSection;
  const setSection = (next: ManageViewSection) => {
    setInternalSection(next);
    onSectionChange?.(next);
  };
  const [settingsGroup, setSettingsGroup] = useState<SettingsGroup>('general');
  const [notifyReplies, setNotifyReplies] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('elya_notify_replies') !== 'false';
    } catch {
      return true;
    }
  });
  const [notifyStatus, setNotifyStatus] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('elya_notify_status') !== 'false';
    } catch {
      return true;
    }
  });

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
  const [docSearch, setDocSearch] = useState('');
  const [docFilter, setDocFilter] = useState<DocFilter>('all');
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

  const filteredDocuments = documents.filter(doc => {
    if (docFilter !== 'all' && getDocTypeBucket(doc.name) !== docFilter) return false;
    if (!docSearch.trim()) return true;
    return doc.name.toLowerCase().includes(docSearch.trim().toLowerCase());
  });

  const sectionTabs: Array<{ id: ManageViewSection; label: string; icon: React.ReactNode }> = [
    { id: 'history', label: 'History', icon: <History className="w-3.5 h-3.5" /> },
    { id: 'documents', label: 'Documents', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'profile', label: 'Profile', icon: <UserIcon className="w-3.5 h-3.5" /> },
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
              <h1 className="text-2xl font-bold tracking-tight text-[#FFFFFF]">
                {section === 'history'
                  ? 'Chat History'
                  : section === 'documents'
                    ? 'Documents'
                    : section === 'profile'
                      ? 'Profile & Account'
                      : section === 'memory'
                        ? 'Memory & Context'
                        : 'Settings'}
              </h1>
              <p className="text-xs sm:text-sm text-[#B8C6D9]">
                Manage your workspace history, uploaded files, companion profile, and preferences.
              </p>
            </div>
          </div>

          <CosmicTabs
            tabs={sectionTabs}
            activeTab={section === 'memory' ? 'settings' : section}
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
                  leftIcon={<Search className="w-4 h-4 text-[#7F93B0]" />}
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
              <div className="p-8 text-center rounded-2xl bg-[#0A1233]/80 border border-[rgba(8,199,214,0.2)] text-xs text-[#B8C6D9]">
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
                          ? 'bg-[#101B3D]/90 border-[#08C7D6]/55 shadow-[0_0_20px_rgba(8,199,214,0.16)]'
                          : 'bg-[#0A1233]/75 hover:bg-[#101B3D]/90 border-[rgba(8,199,214,0.2)]'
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
                              className="p-2 rounded-xl bg-gradient-to-r from-[#08C7D6] to-[#0696C8] text-[#02023E] cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingConvId(null)}
                              aria-label="Cancel rename"
                              className="p-2 rounded-xl bg-[#101B3D] border border-[rgba(8,199,214,0.3)] text-[#B8C6D9] hover:text-[#FFFFFF] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-extrabold text-[#FFFFFF] truncate">
                                {conv.title}
                              </p>
                              {isActive && <CosmicBadge variant="cyan">Active</CosmicBadge>}
                            </div>
                            <p className="text-xs text-[#B8C6D9] mt-0.5 tabular-nums">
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
                          className="p-2 rounded-xl bg-[#101B3D] hover:bg-[#17264D] border border-[rgba(8,199,214,0.26)] text-[#B8C6D9] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onExportConversation(conv, 'markdown')}
                          title="Export as Markdown"
                          aria-label="Export conversation as Markdown"
                          className="p-2 rounded-xl bg-[#101B3D] hover:bg-[#17264D] border border-[rgba(8,199,214,0.26)] text-[#B8C6D9] hover:text-cyan-300 cursor-pointer transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteConversation(conv.id)}
                          title="Delete conversation"
                          aria-label="Delete conversation"
                          className="p-2 rounded-xl bg-[#101B3D] hover:bg-rose-950/60 border border-[rgba(8,199,214,0.26)] hover:border-rose-400/50 text-[#B8C6D9] hover:text-rose-300 cursor-pointer transition-colors"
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
              <ShieldCheck className="w-4 h-4 text-[#08C7D6] shrink-0 mt-0.5" />
              <div className="text-xs text-[#FFFFFF] leading-relaxed">
                <span className="font-extrabold text-[#08C7D6]">Transparent Memory: </span>
                Chat History stores your past threads, while Personal Memory only keeps preferences you explicitly add here. You can edit, turn off, or clear memories anytime.
              </div>
            </CosmicCard>

            <CosmicCard glow="violet" className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#FFFFFF]">Personal Instructions</h2>
                  <p className="text-xs text-[#B8C6D9]">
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
                  <h2 className="text-sm font-extrabold text-[#FFFFFF]">
                    Saved Memories ({memories.length})
                  </h2>
                  <p className="text-xs text-[#B8C6D9]">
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
                <div className="p-6 text-center rounded-2xl bg-[#0A1233]/80 border border-[rgba(8,199,214,0.2)] text-xs text-[#B8C6D9]">
                  No memories saved yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {memories.map(mem => {
                    const isEditing = editingMemId === mem.id;
                    return (
                      <div
                        key={mem.id}
                        className="p-3.5 rounded-2xl bg-[#0A1233]/80 border border-[rgba(8,199,214,0.22)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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
                              <p className="text-xs sm:text-sm font-medium text-[#FFFFFF]">{mem.fact}</p>
                              <div className="flex items-center gap-2">
                                <CosmicBadge variant="violet" className="capitalize">
                                  {mem.category}
                                </CosmicBadge>
                                <span className="text-[11px] text-[#7F93B0] tabular-nums">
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
                                className="p-2 rounded-xl text-[#B8C6D9] hover:text-[#FFFFFF] hover:bg-[#17264D] cursor-pointer transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMemoryDeleted(mem.id)}
                                title="Delete memory"
                                aria-label="Delete memory"
                                className="p-2 rounded-xl text-[#B8C6D9] hover:text-rose-300 hover:bg-rose-950/40 cursor-pointer transition-colors"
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
          <CosmicCard className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#FFFFFF]">
                  Uploaded Documents ({documents.length})
                </h2>
                <p className="text-xs text-[#B8C6D9]">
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

            {/* Search & File-Type Filter */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <CosmicInput
                  type="text"
                  value={docSearch}
                  onChange={e => setDocSearch(e.target.value)}
                  placeholder="Search uploaded files..."
                  leftIcon={<Search className="w-3.5 h-3.5 text-[#7F93B0]" />}
                  className="text-xs py-2"
                />
              </div>
              <CosmicTabs
                tabs={[
                  { id: 'all' as DocFilter, label: 'All' },
                  { id: 'pdf' as DocFilter, label: 'PDF' },
                  { id: 'text' as DocFilter, label: 'Text/MD' },
                  { id: 'code' as DocFilter, label: 'Code' },
                  { id: 'data' as DocFilter, label: 'Data' },
                ]}
                activeTab={docFilter}
                onChange={setDocFilter}
                variant="segmented"
                ariaLabel="Filter documents by file type"
              />
            </div>

            {docError && (
              <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 font-medium">
                {docError}
              </div>
            )}

            {filteredDocuments.length === 0 ? (
              <div className="p-10 text-center rounded-xl bg-[#0A1233]/75 border border-dashed border-[rgba(8,199,214,0.22)] space-y-2">
                <FileText className="w-6 h-6 text-[#7F93B0] mx-auto" />
                <p className="text-sm font-medium text-[#FFFFFF]">
                  {documents.length === 0 ? 'No documents uploaded yet' : 'No matching documents'}
                </p>
                <p className="text-xs text-[#B8C6D9]">
                  {documents.length === 0
                    ? 'Upload a file to reference or summarize it directly in chat.'
                    : 'Try clearing your search or choosing another file type.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredDocuments.map(doc => {
                  const bucket = getDocTypeBucket(doc.name);
                  return (
                    <div
                      key={doc.id}
                      className="p-4 rounded-xl bg-[#0A1233]/75 border border-[rgba(8,199,214,0.18)] hover:border-[rgba(8,199,214,0.34)] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[#101B3D] border border-[rgba(8,199,214,0.2)] flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4 text-[#08C7D6]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#FFFFFF] truncate">{doc.name}</p>
                          <p className="text-xs text-[#B8C6D9] mt-0.5 tabular-nums">
                            {bucket.toUpperCase()} · {Math.max(1, Math.ceil(doc.fileSize / 1024))} KB ·{' '}
                            {doc.textContent.length.toLocaleString()} chars ·{' '}
                            {new Date(doc.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <CosmicButton
                          type="button"
                          variant="secondary"
                          size="xs"
                          onClick={() => setSelectedDoc(doc)}
                        >
                          <Eye className="w-3.5 h-3.5 text-[#08C7D6]" />
                          <span>Preview</span>
                        </CosmicButton>
                        <CosmicButton
                          type="button"
                          variant="primary"
                          size="xs"
                          onClick={() => onUseDocumentInChat(doc)}
                        >
                          Ask ELYA
                        </CosmicButton>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedDoc?.id === doc.id) setSelectedDoc(null);
                            onDocumentDeleted(doc.id);
                            notify(`Deleted ${doc.name}.`, 'info');
                          }}
                          aria-label="Delete document"
                          className="p-2 rounded-lg bg-[#101B3D] hover:bg-rose-950/60 border border-[rgba(8,199,214,0.2)] hover:border-rose-400/50 text-[#B8C6D9] hover:text-rose-300 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Document Detail Preview Drawer */}
            {selectedDoc && (
              <div className="p-5 rounded-xl bg-[#0A1233]/95 border border-[rgba(8,199,214,0.38)] space-y-3 animate-fadeIn">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#FFFFFF] truncate">{selectedDoc.name}</h3>
                    <p className="text-xs text-[#B8C6D9] mt-0.5 tabular-nums">
                      {Math.max(1, Math.ceil(selectedDoc.fileSize / 1024))} KB ·{' '}
                      {selectedDoc.mimeType || 'text/plain'} · Uploaded{' '}
                      {new Date(selectedDoc.uploadedAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDoc(null)}
                    aria-label="Close preview"
                    className="p-1.5 rounded-lg bg-[#101B3D] border border-[rgba(8,199,214,0.24)] text-[#B8C6D9] hover:text-[#FFFFFF] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-60 overflow-y-auto p-3.5 rounded-lg bg-[#050A24] border border-[rgba(8,199,214,0.2)] text-xs text-[#FFFFFF] font-mono whitespace-pre-wrap leading-relaxed">
                  {selectedDoc.textContent.slice(0, 6000)}
                  {selectedDoc.textContent.length > 6000 ? '\n\n... (preview truncated)' : ''}
                </div>
              </div>
            )}
          </CosmicCard>
        )}

        {/* SECTION 4: PROFILE (DEDICATED VIEW) */}
        {section === 'profile' && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <CosmicCard className="p-5 sm:p-6 space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#FFFFFF]">Account Profile</h2>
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
                  <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#0A1233]/80 border border-[rgba(8,199,214,0.18)]">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={profileAvatar || '/assets/mascot/waving.png'}
                        alt="Profile companion avatar"
                        className="w-14 h-14 rounded-xl object-contain bg-[#101B3D] border border-[rgba(8,199,214,0.28)] p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-[#FFFFFF] truncate">{user.name}</p>
                        <p className="text-xs text-[#B8C6D9] truncate">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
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

                  {profileError && (
                    <p className="text-xs text-rose-300 font-medium">{profileError}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="profile-display-name" className="text-xs font-medium text-[#FFFFFF]">
                        Display Name
                      </label>
                      <CosmicInput
                        id="profile-display-name"
                        type="text"
                        value={profileName}
                        onChange={e => setProfileName(e.target.value)}
                        className="text-sm py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="profile-email" className="text-xs font-medium text-[#FFFFFF]">
                        Email Address
                      </label>
                      <CosmicInput
                        id="profile-email"
                        type="text"
                        value={user.email}
                        readOnly
                        className="text-sm py-2 text-[#B8C6D9]"
                      />
                    </div>
                  </div>

                  {user.accessId && (
                    <div className="p-4 rounded-xl bg-[#0A1233]/80 border border-[rgba(8,199,214,0.22)] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#B8C6D9] flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-[#08C7D6]" />
                          8-Character Access ID
                        </p>
                        <p className="font-mono text-base font-bold tracking-[0.22em] text-[#08C7D6] mt-1 tabular-nums">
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
                          notify('Access ID copied to clipboard.', 'success');
                          setTimeout(() => setCopiedAccessId(false), 1800);
                        }}
                      >
                        {copiedAccessId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#08C7D6]" />
                        )}
                        <span>{copiedAccessId ? 'Copied' : 'Copy'}</span>
                      </CosmicButton>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="text-xs font-medium text-[#08C7D6] hover:underline cursor-pointer"
                      >
                        Switch account
                      </button>
                      <button
                        type="button"
                        onClick={onOpenRegister}
                        className="text-xs font-medium text-[#B8C6D9] hover:text-[#FFFFFF] hover:underline cursor-pointer"
                      >
                        Create account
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
                <div className="space-y-4">
                  <p className="text-sm text-[#B8C6D9] leading-relaxed">
                    You are currently using the guest workspace. Sign in with your 8-character Access ID or create an account to save your companion, preferences, and private chat history.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <CosmicButton type="button" variant="primary" size="sm" onClick={onOpenAuth}>
                      Sign In
                    </CosmicButton>
                    <CosmicButton type="button" variant="secondary" size="sm" onClick={onOpenRegister}>
                      Create Account
                    </CosmicButton>
                  </div>
                </div>
              )}
            </CosmicCard>

            <CosmicCard className="p-5 sm:p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[#FFFFFF]">Active Companion</h2>
              <div className="flex flex-col items-center text-center space-y-3 py-2">
                <img
                  src={resolvedCompanion.image}
                  alt={resolvedCompanion.name}
                  className="w-24 h-24 rounded-2xl object-contain bg-[#0A1233] border border-[rgba(8,199,214,0.22)] p-2"
                />
                <div>
                  <p className="text-base font-semibold text-[#FFFFFF]">{resolvedCompanion.name}</p>
                  <p className="text-xs text-[#B8C6D9]">{resolvedCompanion.category}</p>
                </div>
                <p className="text-xs text-[#B8C6D9] leading-relaxed">
                  {resolvedCompanion.welcomeMessage}
                </p>
                {onOpenCompanions && (
                  <CosmicButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={onOpenCompanions}
                    className="w-full"
                  >
                    <Users className="w-3.5 h-3.5 text-[#08C7D6]" />
                    Browse 24 Companions
                  </CosmicButton>
                )}
              </div>
            </CosmicCard>
          </section>
        )}

        {/* SECTION 5: SETTINGS (8 ORGANIZED SECTIONS) */}
        {section === 'settings' && (
          <section className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-5 items-start">
            {/* Left Settings Navigation */}
            <nav
              aria-label="Settings categories"
              className="rounded-xl bg-[#101B3D]/90 border border-[rgba(8,199,214,0.18)] p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible"
            >
              {SETTINGS_GROUPS.map(group => {
                const Icon = group.icon;
                const active = settingsGroup === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setSettingsGroup(group.id)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#08C7D6]/14 text-[#08C7D6]'
                        : 'text-[#B8C6D9] hover:bg-[#17264D] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{group.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Active Settings Panel */}
            <div className="space-y-5 min-w-0">
              {settingsGroup === 'general' && (
                <CosmicCard className="p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-[#FFFFFF]">General</h2>
                      <p className="text-xs text-[#B8C6D9]">Language and workspace defaults.</p>
                    </div>
                    <CosmicButton
                      type="button"
                      variant="primary"
                      size="xs"
                      onClick={async () => {
                        await handleSavePreferences();
                        notify('General settings saved.', 'success');
                      }}
                      disabled={savingPrefs}
                    >
                      {prefsSaved ? <Check className="w-3.5 h-3.5" /> : null}
                      <span>{prefsSaved ? 'Saved' : 'Save'}</span>
                    </CosmicButton>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="pref-language" className="text-xs font-medium text-[#FFFFFF]">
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
                    <div className="space-y-1.5">
                      <label htmlFor="pref-style-general" className="text-xs font-medium text-[#FFFFFF]">
                        Default Response Style
                      </label>
                      <CosmicSelect
                        id="pref-style-general"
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
                </CosmicCard>
              )}

              {settingsGroup === 'appearance' && (
                <CosmicCard className="p-5 sm:p-6 space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold text-[#FFFFFF]">Appearance</h2>
                    <p className="text-xs text-[#B8C6D9]">
                      Choose the ELYA AI visual palette contrast.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleTheme('light')}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                        theme === 'light'
                          ? 'bg-[#17264D] border-[#08C7D6]'
                          : 'bg-[#0A1233]/75 hover:bg-[#17264D] border-[rgba(8,199,214,0.18)]'
                      }`}
                    >
                      <Sun className="w-4 h-4 text-[#08C7D6] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-[#FFFFFF]">Ocean Cyan</p>
                        <p className="text-xs text-[#B8C6D9]">Balanced cyan &amp; navy accents</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleTheme('dark')}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                        theme === 'dark'
                          ? 'bg-[#17264D] border-[#08C7D6]'
                          : 'bg-[#0A1233]/75 hover:bg-[#17264D] border-[rgba(8,199,214,0.18)]'
                      }`}
                    >
                      <Moon className="w-4 h-4 text-[#0696C8] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-[#FFFFFF]">Deep Navy</p>
                        <p className="text-xs text-[#B8C6D9]">High-contrast midnight surface</p>
                      </div>
                    </button>
                  </div>
                </CosmicCard>
              )}

              {settingsGroup === 'account' && (
                <CosmicCard className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-[#FFFFFF]">Account &amp; Companion</h2>
                      <p className="text-xs text-[#B8C6D9]">
                        Update your display name, Access ID, and companion character.
                      </p>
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
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={profileAvatar || '/assets/mascot/waving.png'}
                            alt="Profile companion avatar"
                            className="w-11 h-11 rounded-xl object-contain bg-[#0A1233] border border-[rgba(8,199,214,0.24)] p-1 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#FFFFFF] truncate">
                              {COMPANION_CHARACTERS.find(c => c.id === profileCompanionId)?.name ||
                                resolvedCompanion.name}
                            </p>
                            <p className="text-[11px] text-[#B8C6D9] truncate">{user.email}</p>
                          </div>
                        </div>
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

                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-48 overflow-y-auto pr-0.5 pt-0.5">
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
                              className={`relative p-1.5 rounded-lg border flex flex-col items-center gap-0.5 transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#08C7D6] bg-[#17264D]'
                                  : 'border-[rgba(8,199,214,0.16)] bg-[#0A1233]/75 hover:bg-[#101B3D]'
                              }`}
                            >
                              {active && (
                                <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#08C7D6] text-[#02023E] flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </span>
                              )}
                              <img
                                src={preset.image}
                                alt={preset.name}
                                loading="lazy"
                                className="w-8 h-8 rounded object-contain"
                              />
                              <span className="text-[10px] font-medium text-[#FFFFFF] truncate w-full text-center">
                                {preset.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {profileError && (
                        <p className="text-xs text-rose-300 font-medium">{profileError}</p>
                      )}

                      <div className="space-y-1.5">
                        <label htmlFor="manage-display-name" className="text-xs font-medium text-[#FFFFFF]">
                          Display Name
                        </label>
                        <CosmicInput
                          id="manage-display-name"
                          type="text"
                          value={profileName}
                          onChange={e => setProfileName(e.target.value)}
                          className="text-sm py-2"
                        />
                      </div>

                      {user.accessId && (
                        <div className="p-3.5 rounded-xl bg-[#0A1233]/85 border border-[rgba(8,199,214,0.2)] flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[#B8C6D9] flex items-center gap-1">
                              <KeyRound className="w-3 h-3 text-[#08C7D6]" />
                              <span>8-Character Access ID</span>
                            </p>
                            <p className="font-mono text-sm font-bold tracking-[0.22em] text-[#08C7D6] mt-0.5 tabular-nums">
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
                              notify('Access ID copied.', 'success');
                              setTimeout(() => setCopiedAccessId(false), 1800);
                            }}
                          >
                            {copiedAccessId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#08C7D6]" />
                            )}
                            <span>{copiedAccessId ? 'Copied' : 'Copy'}</span>
                          </CosmicButton>
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-2">
                        <CosmicButton
                          type="submit"
                          variant="primary"
                          size="sm"
                          disabled={savingProfile || !profileName.trim()}
                        >
                          {profileSaved ? <Check className="w-3.5 h-3.5" /> : null}
                          <span>{profileSaved ? 'Saved' : 'Save Account'}</span>
                        </CosmicButton>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs text-[#B8C6D9] leading-relaxed">
                        Sign in with your 8-character Access ID or create a new account to personalize your companion and keep private history.
                      </p>
                      <div className="flex gap-2">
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
              )}

              {settingsGroup === 'ai-preferences' && (
                <div className="space-y-5">
                  <CosmicCard className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-[#FFFFFF]">AI Preferences &amp; Instructions</h2>
                        <p className="text-xs text-[#B8C6D9]">
                          Tune how ELYA responds and what personal context it uses.
                        </p>
                      </div>
                      <CosmicButton
                        type="button"
                        variant="primary"
                        size="xs"
                        onClick={async () => {
                          await handleSaveInstructions();
                          await handleSavePreferences();
                          notify('AI preferences saved.', 'success');
                        }}
                        disabled={savingInstructions || savingPrefs}
                      >
                        {instructionsSaved || prefsSaved ? <Check className="w-3.5 h-3.5" /> : null}
                        <span>Save</span>
                      </CosmicButton>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="pref-custom-instructions" className="text-xs font-medium text-[#FFFFFF]">
                        Custom Instructions
                      </label>
                      <CosmicTextarea
                        id="pref-custom-instructions"
                        value={customInstructions}
                        onChange={e => setCustomInstructions(e.target.value)}
                        rows={4}
                        placeholder="E.g. Keep explanations concise, prefer TypeScript examples, and summarize action items in bullet points."
                        className="text-sm p-3"
                      />
                    </div>

                    <CosmicToggle
                      checked={useMemory}
                      onChange={setUseMemory}
                      label="Use Personal Memory during conversations"
                    />
                  </CosmicCard>

                  <CosmicCard className="p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-[#FFFFFF]">
                          Saved Memories ({memories.length})
                        </h3>
                        <p className="text-xs text-[#B8C6D9]">
                          Facts ELYA remembers across conversations.
                        </p>
                      </div>
                      <CosmicButton
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={() => setSection('memory')}
                      >
                        Manage Memories
                      </CosmicButton>
                    </div>
                  </CosmicCard>
                </div>
              )}

              {settingsGroup === 'ai-models' && (
                <CosmicCard className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-[#FFFFFF] flex items-center gap-2">
                        <Cloud className="w-4 h-4 text-[#08C7D6]" />
                        <span>Cloud AI Engine</span>
                      </h2>
                      <p className="text-xs text-[#B8C6D9]">
                        Managed server-side Google Gemini integration.
                      </p>
                    </div>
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
                        className={`w-3.5 h-3.5 text-[#08C7D6] ${checkingStatus ? 'animate-spin' : ''}`}
                      />
                      <span>{checkingStatus ? 'Checking...' : 'Check Connection'}</span>
                    </CosmicButton>
                  </div>

                  <div className="p-4 rounded-xl bg-[#0A1233]/85 border border-[rgba(8,199,214,0.2)] flex items-center gap-3.5">
                    <ElyaMascot
                      expression={aiStatus.online ? 'happy' : 'crying'}
                      size={44}
                      animated={false}
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p
                        className={`text-sm font-semibold ${
                          aiStatus.online ? 'text-[#08C7D6]' : 'text-rose-300'
                        }`}
                      >
                        {aiStatus.online ? 'Cloud AI is ready.' : 'Connection unavailable.'}
                      </p>
                      <p className="text-xs text-[#B8C6D9] leading-relaxed">
                        {aiStatus.message || aiStatus.statusText}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAdminGuide(prev => !prev)}
                    className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-lg bg-[#0A1233]/80 hover:bg-[#17264D] border border-[rgba(8,199,214,0.18)] text-xs font-medium text-[#B8C6D9] hover:text-[#FFFFFF] cursor-pointer transition-colors"
                  >
                    <span>Administrator API Setup Notes</span>
                    {showAdminGuide ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {showAdminGuide && (
                    <div className="p-4 rounded-xl bg-[#0A1233]/90 border border-[rgba(8,199,214,0.22)] text-xs text-[#B8C6D9] space-y-1.5 leading-relaxed">
                      <p className="font-semibold text-[#FFFFFF]">Server-Side Configuration</p>
                      <p>
                        Set{' '}
                        <code className="px-1.5 py-0.5 rounded bg-[#101B3D] border border-[rgba(8,199,214,0.24)] font-mono text-[#08C7D6]">
                          GEMINI_API_KEY
                        </code>{' '}
                        in your server environment or <code className="font-mono text-[#08C7D6]">.env</code> file and restart the server. Keys remain strictly server-side.
                      </p>
                    </div>
                  )}
                </CosmicCard>
              )}

              {settingsGroup === 'voice' && (
                <CosmicCard className="p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-[#FFFFFF]">Voice &amp; Speech</h2>
                      <p className="text-xs text-[#B8C6D9]">
                        Control speech playback speed and automatic voice replies.
                      </p>
                    </div>
                    <CosmicButton
                      type="button"
                      variant="primary"
                      size="xs"
                      onClick={async () => {
                        await handleSavePreferences();
                        notify('Voice settings saved.', 'success');
                      }}
                      disabled={savingPrefs}
                    >
                      {prefsSaved ? <Check className="w-3.5 h-3.5" /> : null}
                      <span>Save</span>
                    </CosmicButton>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#FFFFFF]">Playback Speed</span>
                      <span className="font-mono text-[#08C7D6] tabular-nums">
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
                      className="w-full accent-[#08C7D6] cursor-pointer"
                    />
                  </div>

                  <CosmicToggle
                    checked={autoSpeak}
                    onChange={setAutoSpeak}
                    label="Automatically read ELYA replies aloud"
                  />
                </CosmicCard>
              )}

              {settingsGroup === 'notifications' && (
                <CosmicCard className="p-5 sm:p-6 space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold text-[#FFFFFF]">Notifications</h2>
                    <p className="text-xs text-[#B8C6D9]">
                      Choose which in-app updates appear in your workspace.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <CosmicToggle
                      checked={notifyReplies}
                      onChange={val => {
                        setNotifyReplies(val);
                        try {
                          window.localStorage.setItem('elya_notify_replies', String(val));
                        } catch {}
                      }}
                      label="Show confirmation toasts for saved changes"
                    />
                    <CosmicToggle
                      checked={notifyStatus}
                      onChange={val => {
                        setNotifyStatus(val);
                        try {
                          window.localStorage.setItem('elya_notify_status', String(val));
                        } catch {}
                      }}
                      label="Show Cloud AI connection alerts in the header"
                    />
                  </div>
                </CosmicCard>
              )}

              {settingsGroup === 'privacy' && (
                <CosmicCard className="p-5 sm:p-6 space-y-5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#FFFFFF] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#08C7D6]" />
                      <span>Privacy &amp; Security</span>
                    </h2>
                    <p className="text-xs text-[#B8C6D9]">
                      Accounts, conversations, documents, and memories are stored locally in your server&apos;s workspace database.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#0A1233]/80 border border-[rgba(8,199,214,0.18)] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#FFFFFF]">Chat History</p>
                        <p className="text-xs text-[#B8C6D9] tabular-nums">
                          {conversations.length} saved conversations
                        </p>
                      </div>
                      {confirmClearAll ? (
                        <div className="flex items-center gap-2">
                          <CosmicButton
                            type="button"
                            variant="danger"
                            size="xs"
                            onClick={() => {
                              onClearAllConversations();
                              setConfirmClearAll(false);
                              notify('All conversations cleared.', 'info');
                            }}
                          >
                            Confirm Delete
                          </CosmicButton>
                          <CosmicButton
                            type="button"
                            variant="secondary"
                            size="xs"
                            onClick={() => setConfirmClearAll(false)}
                          >
                            Cancel
                          </CosmicButton>
                        </div>
                      ) : (
                        <CosmicButton
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => setConfirmClearAll(true)}
                          disabled={conversations.length === 0}
                        >
                          Clear All History
                        </CosmicButton>
                      )}
                    </div>

                    <div className="border-t border-[rgba(8,199,214,0.14)] pt-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#FFFFFF]">Personal Memory</p>
                        <p className="text-xs text-[#B8C6D9] tabular-nums">
                          {memories.length} stored memory items
                        </p>
                      </div>
                      {confirmClearMemories ? (
                        <div className="flex items-center gap-2">
                          <CosmicButton
                            type="button"
                            variant="danger"
                            size="xs"
                            onClick={async () => {
                              await onClearAllMemories();
                              setConfirmClearMemories(false);
                              notify('All memories cleared.', 'info');
                            }}
                          >
                            Confirm Clear
                          </CosmicButton>
                          <CosmicButton
                            type="button"
                            variant="secondary"
                            size="xs"
                            onClick={() => setConfirmClearMemories(false)}
                          >
                            Cancel
                          </CosmicButton>
                        </div>
                      ) : (
                        <CosmicButton
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => setConfirmClearMemories(true)}
                          disabled={memories.length === 0}
                        >
                          Clear Memories
                        </CosmicButton>
                      )}
                    </div>
                  </div>
                </CosmicCard>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
