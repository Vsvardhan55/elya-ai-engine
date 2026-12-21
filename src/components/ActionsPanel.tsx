import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  PenTool,
  SpellCheck,
  RefreshCw,
  Mail,
  MessageSquareHeart,
  Feather,
  SlidersHorizontal,
  Lightbulb,
  AlignLeft,
  Languages,
  BookOpen,
  HelpCircle,
  Smile,
  Sparkles,
  FileSearch,
  ListChecks,
  FolderKanban,
  ClipboardList,
  Scale,
  Code2,
  Bug,
  Terminal,
  CalendarClock,
  Utensils,
  HeartPulse,
  ArrowLeft,
  Copy,
  Check,
  Upload,
  Send,
  MessageCircleHeart,
  Search,
  X,
  Wand2,
  Star,
} from 'lucide-react';
import { ActionId, DocumentItem } from '../types';
import { api } from '../services/api';
import { extractDocumentText } from './DocumentModal';
import { MarkdownView } from './MarkdownView';
import { ElyaMascot } from './ElyaMascot';
import {
  CosmicBadge,
  CosmicButton,
  CosmicCard,
  CosmicInput,
  CosmicLoader,
  CosmicSelect,
  CosmicTabs,
  CosmicTextarea,
} from './cosmic';

interface ActionsPanelProps {
  initialActionId?: ActionId | null;
  documents: DocumentItem[];
  onDocumentUploaded: (doc: DocumentItem) => void;
  onContinueInChat: (title: string, userPrompt: string, assistantReply: string) => void;
  onToolUsed?: (actionId: ActionId) => void;
}

type ToolGroup = 'Writing' | 'Learning' | 'Productivity' | 'Code & Tech' | 'Daily Life';

interface ActionMeta {
  id: ActionId;
  group: ToolGroup;
  title: string;
  description: string;
  placeholder: string;
  samplePrompt: string;
  ctaLabel: string;
  accentBg: string;
  icon: React.ReactNode;
}

const ACTIONS: ActionMeta[] = [
  // WRITING
  {
    id: 'write',
    group: 'Writing',
    title: 'Write content',
    description: 'Draft articles, stories, announcements, or friendly messages.',
    placeholder: 'Describe what you would like ELYA to write...',
    samplePrompt: 'Write a warm welcome announcement for new members joining our weekend book club.',
    ctaLabel: 'Write Content',
    accentBg: 'bg-[#08C7D6]/20 border border-[#08C7D6]/40 text-cyan-200',
    icon: <PenTool className="w-4 h-4" />,
  },
  {
    id: 'grammar',
    group: 'Writing',
    title: 'Improve grammar',
    description: 'Fix spelling, punctuation, and smooth out phrasing.',
    placeholder: 'Paste your text to polish grammar and clarity...',
    samplePrompt: 'Me and the team was working late yesterday to finishing the presentation, please let me know if its looks good.',
    ctaLabel: 'Improve Grammar',
    accentBg: 'bg-[#08C7D6]/18 border border-[#08C7D6]/40 text-cyan-200',
    icon: <SpellCheck className="w-4 h-4" />,
  },
  {
    id: 'rewrite',
    group: 'Writing',
    title: 'Rewrite text',
    description: 'Make your text clearer, warmer, or more concise.',
    placeholder: 'Paste the text you want ELYA to rewrite...',
    samplePrompt: 'Due to the fact that there are a lot of updates coming soon, we would like to ask everyone to wait a little longer before submitting feedback.',
    ctaLabel: 'Rewrite Text',
    accentBg: 'bg-[#0696C8]/18 border border-[#0696C8]/40 text-sky-200',
    icon: <RefreshCw className="w-4 h-4" />,
  },
  {
    id: 'email',
    group: 'Writing',
    title: 'Generate emails',
    description: 'Create clear, polite emails with a fitting subject line.',
    placeholder: 'Who is the email for, and what should it say?',
    samplePrompt: 'Write a polite follow-up email to a hiring manager after an interview last Tuesday, thanking them and asking about next steps.',
    ctaLabel: 'Draft Email',
    accentBg: 'bg-[#0696C8]/20 border border-[#0696C8]/40 text-sky-200',
    icon: <Mail className="w-4 h-4" />,
  },
  {
    id: 'captions',
    group: 'Writing',
    title: 'Generate captions',
    description: 'Create engaging social captions in a few voice options.',
    placeholder: 'Describe your photo, post, or vibe...',
    samplePrompt: 'A cozy rainy afternoon working from a café with a warm mug of latte and a notebook.',
    ctaLabel: 'Create Captions',
    accentBg: 'bg-[#0696C8]/18 border border-[#0696C8]/40 text-sky-200',
    icon: <MessageSquareHeart className="w-4 h-4" />,
  },
  {
    id: 'story',
    group: 'Writing',
    title: 'Story & creative writer',
    description: 'Write short stories, dialogues, poems, or imaginative scenes.',
    placeholder: 'Share a story idea, characters, or mood...',
    samplePrompt: 'Write a short, uplifting sci-fi story about a quiet observatory keeper who receives a friendly message from a passing comet.',
    ctaLabel: 'Write Story',
    accentBg: 'bg-[#08C7D6]/20 border border-[#08C7D6]/40 text-cyan-200',
    icon: <Feather className="w-4 h-4" />,
  },
  {
    id: 'tone_shift',
    group: 'Writing',
    title: 'Tone shifter',
    description: 'Adjust text tone between Friendly, Professional, Confident, or Playful.',
    placeholder: 'Paste the message whose tone you want to transform...',
    samplePrompt: 'Hey, I still haven’t received the files you promised on Monday and the deadline is tomorrow.',
    ctaLabel: 'Shift Tone',
    accentBg: 'bg-[#08C7D6]/18 border border-[#08C7D6]/40 text-cyan-200',
    icon: <SlidersHorizontal className="w-4 h-4" />,
  },

  // LEARNING
  {
    id: 'explain',
    group: 'Learning',
    title: 'Explain anything',
    description: 'Understand tricky concepts in simple, everyday words.',
    placeholder: 'What topic or question should ELYA explain?',
    samplePrompt: 'How does end-to-end encryption keep private messages safe?',
    ctaLabel: 'Explain Simply',
    accentBg: 'bg-[#08C7D6]/18 border border-[#08C7D6]/40 text-cyan-200',
    icon: <Lightbulb className="w-4 h-4" />,
  },
  {
    id: 'summarize',
    group: 'Learning',
    title: 'Summarize text',
    description: 'Turn long articles or notes into quick key takeaways.',
    placeholder: 'Paste the text you want summarized...',
    samplePrompt: 'Summarize the key habits that help remote teams stay aligned without excessive meetings: async daily updates, clear written docs, focused deep-work blocks, and weekly retros.',
    ctaLabel: 'Summarize',
    accentBg: 'bg-[#08C7D6]/20 border border-[#08C7D6]/40 text-cyan-200',
    icon: <AlignLeft className="w-4 h-4" />,
  },
  {
    id: 'translate',
    group: 'Learning',
    title: 'Translate languages',
    description: 'Translate naturally while keeping original meaning.',
    placeholder: 'Paste the text you want translated...',
    samplePrompt: 'Thank you so much for your hospitality today! Let us stay in touch and plan another trip soon.',
    ctaLabel: 'Translate',
    accentBg: 'bg-[#0696C8]/18 border border-[#0696C8]/40 text-sky-200',
    icon: <Languages className="w-4 h-4" />,
  },
  {
    id: 'study_notes',
    group: 'Learning',
    title: 'Create study notes',
    description: 'Organize any topic into clean, memorable study notes.',
    placeholder: 'Paste lecture notes, text, or enter a study topic...',
    samplePrompt: 'Photosynthesis: light-dependent reactions, Calvin cycle, chlorophyll, inputs and outputs.',
    ctaLabel: 'Create Study Notes',
    accentBg: 'bg-[#0696C8]/20 border border-[#0696C8]/40 text-sky-200',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    id: 'quiz',
    group: 'Learning',
    title: 'Quiz & flashcards',
    description: 'Turn any subject or notes into practice questions and answers.',
    placeholder: 'Enter a topic or paste study notes to generate a quiz...',
    samplePrompt: 'Solar System planets, moons, and gravity basics (5 questions).',
    ctaLabel: 'Generate Quiz',
    accentBg: 'bg-[#08C7D6]/18 border border-[#08C7D6]/40 text-cyan-200',
    icon: <HelpCircle className="w-4 h-4" />,
  },
  {
    id: 'eli5',
    group: 'Learning',
    title: 'Explain like I’m 10',
    description: 'Break down big ideas with fun analogies and zero jargon.',
    placeholder: 'Enter any complex topic you want made super simple...',
    samplePrompt: 'How do black holes work and why can’t light escape them?',
    ctaLabel: 'Make It Simple',
    accentBg: 'bg-[#0696C8]/18 border border-[#0696C8]/40 text-sky-200',
    icon: <Smile className="w-4 h-4" />,
  },

  // PRODUCTIVITY
  {
    id: 'ideas',
    group: 'Productivity',
    title: 'Generate ideas',
    description: 'Brainstorm fresh concepts, plans, names, or topics.',
    placeholder: 'What are you brainstorming ideas for?',
    samplePrompt: '10 creative weekend hobby project ideas that combine design and photography.',
    ctaLabel: 'Generate Ideas',
    accentBg: 'bg-[#08C7D6]/20 border border-[#08C7D6]/40 text-cyan-200',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    id: 'document',
    group: 'Productivity',
    title: 'Analyze documents',
    description: 'Upload or pick a file to ask questions and summarize it.',
    placeholder: 'What would you like to know about this document?',
    samplePrompt: 'Summarize the main takeaways, key dates, and action items from this document.',
    ctaLabel: 'Analyze Document',
    accentBg: 'bg-[#08C7D6]/18 border border-[#08C7D6]/40 text-cyan-200',
    icon: <FileSearch className="w-4 h-4" />,
  },
  {
    id: 'extract',
    group: 'Productivity',
    title: 'Extract key information',
    description: 'Pull out dates, action items, names, and core facts.',
    placeholder: 'Paste text or notes to extract key information from...',
    samplePrompt: 'Maya confirmed the launch event is on Oct 18 at 4 PM at Skyline Hall. Liam will send invites by Tuesday and Priya is finalizing catering.',
    ctaLabel: 'Extract Key Info',
    accentBg: 'bg-[#0696C8]/20 border border-[#0696C8]/40 text-sky-200',
    icon: <ListChecks className="w-4 h-4" />,
  },
  {
    id: 'organize',
    group: 'Productivity',
    title: 'Organize information',
    description: 'Turn messy notes into clear headings, lists, or tables.',
    placeholder: 'Paste messy notes, tasks, or thoughts to organize...',
    samplePrompt: 'buy groceries milk eggs oats, call dentist tomorrow 10am, finish Q3 slide deck, water plants, book train tickets for Friday',
    ctaLabel: 'Organize Info',
    accentBg: 'bg-[#0696C8]/18 border border-[#0696C8]/40 text-sky-200',
    icon: <FolderKanban className="w-4 h-4" />,
  },
  {
    id: 'meeting_notes',
    group: 'Productivity',
    title: 'Meeting recap & actions',
    description: 'Convert rough meeting notes into summary, decisions, and tasks.',
    placeholder: 'Paste your meeting notes or transcript...',
    samplePrompt: 'Product sync: agreed to move onboarding wizard to 3 steps. Sam handles copy by Thu, Nina updates design Friday. Hold off analytics overhaul until next sprint.',
    ctaLabel: 'Create Recap',
    accentBg: 'bg-[#08C7D6]/20 border border-[#08C7D6]/40 text-cyan-200',
    icon: <ClipboardList className="w-4 h-4" />,
  },
  {
    id: 'pros_cons',
    group: 'Productivity',
    title: 'Decision & pros/cons',
    description: 'Compare options objectively with pros, cons, and trade-offs.',
    placeholder: 'Describe the decision or options you are comparing...',
    samplePrompt: 'Should I learn TypeScript + React or Python + FastAPI first for building full-stack web apps?',
    ctaLabel: 'Compare Options',
    accentBg: 'bg-[#08C7D6]/18 border border-[#08C7D6]/40 text-cyan-200',
    icon: <Scale className="w-4 h-4" />,
  },

  // CODE & TECH
  {
    id: 'code_helper',
    group: 'Code & Tech',
    title: 'Code generator',
    description: 'Write clean, well-commented functions or snippets in any language.',
    placeholder: 'Describe what you want the code to do and your preferred language...',
    samplePrompt: 'Write a TypeScript debounce hook for React search inputs with cleanup on unmount.',
    ctaLabel: 'Generate Code',
    accentBg: 'bg-[#08C7D6]/18 border border-[#08C7D6]/40 text-cyan-200',
    icon: <Code2 className="w-4 h-4" />,
  },
  {
    id: 'debug_code',
    group: 'Code & Tech',
    title: 'Debug & fix code',
    description: 'Find bugs, explain root causes, and get a clean fixed version.',
    placeholder: 'Paste your buggy code and any error message...',
    samplePrompt: 'Why does `items.sort()` sort `[10, 2, 1]` as `[1, 10, 2]` in JavaScript and how do I fix it?',
    ctaLabel: 'Debug Code',
    accentBg: 'bg-[#0696C8]/18 border border-[#0696C8]/40 text-sky-200',
    icon: <Bug className="w-4 h-4" />,
  },
  {
    id: 'explain_code',
    group: 'Code & Tech',
    title: 'Explain code',
    description: 'Understand any code block, regex, or SQL query line by line.',
    placeholder: 'Paste the code, SQL, or regex you want explained...',
    samplePrompt: 'Explain what this regex matches: `/^[A-Z0-9]{8}$/`',
    ctaLabel: 'Explain Code',
    accentBg: 'bg-[#0696C8]/20 border border-[#0696C8]/40 text-sky-200',
    icon: <Terminal className="w-4 h-4" />,
  },

  // DAILY LIFE
  {
    id: 'daily_planner',
    group: 'Daily Life',
    title: 'Day & study planner',
    description: 'Build a realistic, balanced schedule around your tasks and breaks.',
    placeholder: 'List your tasks, hours available, and energy level...',
    samplePrompt: 'Plan a calm Saturday from 9 AM to 5 PM: 2 hours study, grocery run, 30 min workout, tidy desk, and relaxing evening.',
    ctaLabel: 'Build Plan',
    accentBg: 'bg-[#08C7D6]/20 border border-[#08C7D6]/40 text-cyan-200',
    icon: <CalendarClock className="w-4 h-4" />,
  },
  {
    id: 'recipe_meal',
    group: 'Daily Life',
    title: 'Recipe & meal ideas',
    description: 'Get quick recipes or meal ideas from ingredients you have.',
    placeholder: 'List ingredients on hand, cravings, or dietary preferences...',
    samplePrompt: 'I have pasta, cherry tomatoes, garlic, spinach, and olive oil. Suggest a quick 20-minute dinner.',
    ctaLabel: 'Find Recipes',
    accentBg: 'bg-[#08C7D6]/18 border border-[#08C7D6]/40 text-cyan-200',
    icon: <Utensils className="w-4 h-4" />,
  },
  {
    id: 'workout_wellness',
    group: 'Daily Life',
    title: 'Fitness & wellness plan',
    description: 'Design gentle stretch breaks, desk routines, or habit checklists.',
    placeholder: 'Share your wellness goal, time available, and any preferences...',
    samplePrompt: 'Give me a gentle 10-minute neck, shoulder, and back stretch routine after sitting at a desk.',
    ctaLabel: 'Create Routine',
    accentBg: 'bg-[#0696C8]/18 border border-[#0696C8]/40 text-sky-200',
    icon: <HeartPulse className="w-4 h-4" />,
  },
];

const GROUPS: ToolGroup[] = ['Writing', 'Learning', 'Productivity', 'Code & Tech', 'Daily Life'];

const TARGET_LANGUAGES = [
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Hindi',
  'Chinese (Simplified)',
  'Korean',
  'Portuguese',
  'Italian',
  'Arabic',
];

const TONE_OPTIONS = [
  'Friendly & Warm',
  'Professional & Clear',
  'Confident & Direct',
  'Empathetic & Gentle',
  'Concise & Crisp',
  'Playful & Upbeat',
];

const QUIZ_FORMAT_OPTIONS = [
  'Practice Quiz with Answer Key',
  'Multiple Choice Questions',
  'Study Flashcards (Q & A)',
];

export const ActionsPanel: React.FC<ActionsPanelProps> = ({
  initialActionId = null,
  documents,
  onDocumentUploaded,
  onContinueInChat,
  onToolUsed,
}) => {
  const [selectedId, setSelectedId] = useState<ActionId | null>(initialActionId);
  const [toolSearch, setToolSearch] = useState('');
  const [activeGroup, setActiveGroup] = useState<'All' | 'Favorites' | ToolGroup>('All');
  const [favoriteIds, setFavoriteIds] = useState<ActionId[]>(() => {
    try {
      const raw = window.localStorage.getItem('elya_favorite_tools');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [recentIds, setRecentIds] = useState<ActionId[]>(() => {
    try {
      const raw = window.localStorage.getItem('elya_recent_tools');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [inputText, setInputText] = useState('');
  const [targetLang, setTargetLang] = useState('Spanish');
  const [targetTone, setTargetTone] = useState(TONE_OPTIONS[0]);
  const [quizFormat, setQuizFormat] = useState(QUIZ_FORMAT_OPTIONS[0]);
  const [selectedDocId, setSelectedDocId] = useState<string>(documents[0]?.id || '');
  const [isUploading, setIsUploading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [lastSubmittedPrompt, setLastSubmittedPrompt] = useState('');

  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setSelectedId(initialActionId ?? null);
    setOutput('');
    setError('');
    setIsRunning(false);
    setCopied(false);
  }, [initialActionId]);

  const toggleFavorite = (id: ActionId, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem('elya_favorite_tools', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const recordRecent = (id: ActionId) => {
    setRecentIds(prev => {
      const next = [id, ...prev.filter(x => x !== id)].slice(0, 6);
      try {
        window.localStorage.setItem('elya_recent_tools', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    onToolUsed?.(id);
  };

  const selectedAction = ACTIONS.find(a => a.id === selectedId) || null;
  const activeDoc = documents.find(d => d.id === selectedDocId) || documents[0] || null;

  const filteredActions = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    return ACTIONS.filter(action => {
      const matchesGroup =
        activeGroup === 'All'
          ? true
          : activeGroup === 'Favorites'
            ? favoriteIds.includes(action.id)
            : action.group === activeGroup;
      const matchesQuery =
        !q ||
        action.title.toLowerCase().includes(q) ||
        action.description.toLowerCase().includes(q) ||
        action.group.toLowerCase().includes(q);
      return matchesGroup && matchesQuery;
    });
  }, [toolSearch, activeGroup, favoriteIds]);

  const openAction = (id: ActionId) => {
    if (abortRef.current) abortRef.current.abort();
    setSelectedId(id);
    setOutput('');
    setError('');
    setIsRunning(false);
    setCopied(false);
    recordRecent(id);
    if (!selectedDocId && documents[0]) {
      setSelectedDocId(documents[0].id);
    }
  };

  const handleUploadFile = async (file: File) => {
    setIsUploading(true);
    setError('');
    try {
      const textContent = await extractDocumentText(file);
      const uploaded = await api.uploadDocument({
        name: file.name,
        textContent,
        mimeType: file.type || 'text/plain',
        fileSize: file.size,
      });
      onDocumentUploaded(uploaded);
      setSelectedDocId(uploaded.id);
    } catch (err: any) {
      setError(err?.message || 'Unable to upload file.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRunAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAction || isRunning) return;

    if (selectedAction.id === 'document' && !activeDoc) {
      setError('Please upload or choose a document first.');
      return;
    }

    if (selectedAction.id !== 'document' && !inputText.trim()) {
      setError('Please enter some text first.');
      return;
    }

    let prompt = inputText.trim();
    let docContext: string | undefined;

    if (selectedAction.id === 'translate') {
      prompt = `Translate the following text into ${targetLang}:\n\n${prompt}`;
    } else if (selectedAction.id === 'tone_shift') {
      prompt = `Rewrite the following text in a "${targetTone}" tone:\n\n${prompt}`;
    } else if (selectedAction.id === 'quiz') {
      prompt = `Format: ${quizFormat}\n\nMaterial / Topic:\n${prompt}`;
    } else if (selectedAction.id === 'document' && activeDoc) {
      docContext = `Attached File: ${activeDoc.name}\n\nContent:\n${activeDoc.textContent}`;
      prompt = prompt || `Please analyze "${activeDoc.name}" and summarize its key takeaways.`;
    }

    setLastSubmittedPrompt(prompt);
    setOutput('');
    setError('');
    setIsRunning(true);

    const controller = new AbortController();
    abortRef.current = controller;

    let acc = '';
    await api.streamChat(
      {
        messages: [{ role: 'user', content: prompt }],
        mode: selectedAction.id,
        documentContext: docContext,
      },
      chunk => {
        acc += chunk;
        setOutput(acc);
      },
      () => {
        setIsRunning(false);
        abortRef.current = null;
      },
      err => {
        setIsRunning(false);
        abortRef.current = null;
        setError(err.message || 'ELYA is taking a little break. Please try again soon. 💜');
      },
      controller.signal
    );
  };

  if (!selectedAction) {
    const visibleGroups =
      activeGroup === 'All' || activeGroup === 'Favorites'
        ? GROUPS.filter(g => filteredActions.some(a => a.group === g))
        : ([activeGroup] as ToolGroup[]).filter(g => filteredActions.some(a => a.group === g));
    const recentActions = recentIds
      .map(id => ACTIONS.find(a => a.id === id))
      .filter((a): a is ActionMeta => Boolean(a))
      .slice(0, 4);

    return (
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
        <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn">
          {/* Header + Search + Category Filter */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl font-bold tracking-tight text-[#FFFFFF]">
                  AI Tools
                </h2>
                <CosmicBadge variant="cyan">{ACTIONS.length} tools</CosmicBadge>
              </div>
              <p className="text-sm text-[#B8C6D9]">
                Specialized assistants across Writing, Learning, Productivity, Code & Tech, and Daily Life.
              </p>
            </div>

            <div className="w-full lg:w-64">
              <CosmicInput
                type="text"
                value={toolSearch}
                onChange={e => setToolSearch(e.target.value)}
                placeholder="Search AI tools..."
                aria-label="Search AI tools"
                leftIcon={<Search className="w-4 h-4 text-[#7F93B0]" />}
                rightSlot={
                  toolSearch ? (
                    <button
                      type="button"
                      onClick={() => setToolSearch('')}
                      aria-label="Clear tool search"
                      className="p-1 text-[#7F93B0] hover:text-[#FFFFFF] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : undefined
                }
              />
            </div>
          </div>

          <CosmicTabs
            tabs={[
              { id: 'All', label: `All (${ACTIONS.length})` },
              { id: 'Favorites', label: `Favorites (${favoriteIds.length})` },
              ...GROUPS.map(g => ({ id: g, label: g })),
            ]}
            activeTab={activeGroup}
            onChange={setActiveGroup}
            variant="pill"
            ariaLabel="Filter AI tools by category"
          />

          {/* Recently Used */}
          {activeGroup === 'All' && !toolSearch.trim() && recentActions.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7F93B0]">
                Recently used
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {recentActions.map(action => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => openAction(action.id)}
                    className="p-3 rounded-xl bg-[#101B3D]/85 hover:bg-[#17264D] border border-[rgba(8,199,214,0.20)] hover:border-[rgba(8,199,214,0.42)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${action.accentBg}`}>
                      {action.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#FFFFFF] truncate">{action.title}</p>
                      <p className="text-[11px] text-[#7F93B0] truncate">{action.group}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {visibleGroups.length === 0 ? (
            <CosmicCard className="p-8 text-center text-xs text-[#B8C6D9]">
              {activeGroup === 'Favorites'
                ? 'No favorite tools yet. Click the star icon on any tool to save it here.'
                : `No matching AI tools found for "${toolSearch}".`}
            </CosmicCard>
          ) : (
            <div className="space-y-7">
              {visibleGroups.map(group => {
                const groupItems = filteredActions.filter(a => a.group === group);
                return (
                  <section key={group} className="space-y-3">
                    <div className="flex items-center justify-between border-b border-[rgba(184,198,217,0.10)] pb-2">
                      <h3 className="text-sm font-semibold text-[#FFFFFF]">
                        {group}
                      </h3>
                      <span className="text-xs text-[#7F93B0] tabular-nums">
                        {groupItems.length} {groupItems.length === 1 ? 'tool' : 'tools'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {groupItems.map(action => {
                        const isFav = favoriteIds.includes(action.id);
                        return (
                          <div
                            key={action.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => openAction(action.id)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openAction(action.id);
                              }
                            }}
                            className="group p-4 rounded-2xl bg-[#101B3D]/85 hover:bg-[#17264D] border border-[rgba(8,199,214,0.18)] hover:border-[rgba(8,199,214,0.42)] transition-colors text-left cursor-pointer flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08C7D6]"
                          >
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${action.accentBg}`}
                            >
                              {action.icon}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-semibold text-[#FFFFFF]">{action.title}</p>
                                <button
                                  type="button"
                                  onClick={e => toggleFavorite(action.id, e)}
                                  aria-label={isFav ? `Remove ${action.title} from favorites` : `Favorite ${action.title}`}
                                  title={isFav ? 'Remove favorite' : 'Add to favorites'}
                                  className={`p-1 rounded-md transition-colors cursor-pointer shrink-0 ${
                                    isFav
                                      ? 'text-[#08C7D6]'
                                      : 'text-[#7F93B0]/60 hover:text-[#FFFFFF]'
                                  }`}
                                >
                                  <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#08C7D6]' : ''}`} />
                                </button>
                              </div>
                              <p className="text-xs text-[#B8C6D9] mt-0.5 leading-relaxed">
                                {action.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-3xl mx-auto space-y-5 animate-fadeIn">
        <div className="flex items-center justify-between gap-3">
          <CosmicButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              if (abortRef.current) {
                abortRef.current.abort();
                abortRef.current = null;
              }
              setIsRunning(false);
              setSelectedId(null);
            }}
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#08C7D6]" />
            <span>All AI Tools</span>
          </CosmicButton>

          <div className="flex items-center gap-2 min-w-0">
            <div className={`p-1.5 rounded-xl shrink-0 ${selectedAction.accentBg}`}>
              {selectedAction.icon}
            </div>
            <h2 className="text-sm sm:text-base font-black text-[#FFFFFF] truncate">
              {selectedAction.title}
            </h2>
          </div>
        </div>

        <CosmicCard glow="violet" className="p-5 sm:p-6">
          <form onSubmit={handleRunAction} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#B8C6D9]">{selectedAction.description}</p>
              <CosmicButton
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setInputText(selectedAction.samplePrompt)}
              >
                <Wand2 className="w-3.5 h-3.5 text-[#08C7D6]" />
                <span>Try Sample</span>
              </CosmicButton>
            </div>

            {selectedAction.id === 'translate' && (
              <div className="flex items-center gap-3">
                <label htmlFor="translate-lang" className="text-xs font-bold text-[#FFFFFF]">
                  Translate into:
                </label>
                <CosmicSelect
                  id="translate-lang"
                  value={targetLang}
                  onChange={e => setTargetLang(e.target.value)}
                >
                  {TARGET_LANGUAGES.map(lang => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </CosmicSelect>
              </div>
            )}

            {selectedAction.id === 'tone_shift' && (
              <div className="flex items-center gap-3">
                <label htmlFor="tone-select" className="text-xs font-bold text-[#FFFFFF]">
                  Target tone:
                </label>
                <CosmicSelect
                  id="tone-select"
                  value={targetTone}
                  onChange={e => setTargetTone(e.target.value)}
                >
                  {TONE_OPTIONS.map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </CosmicSelect>
              </div>
            )}

            {selectedAction.id === 'quiz' && (
              <div className="flex items-center gap-3">
                <label htmlFor="quiz-format" className="text-xs font-bold text-[#FFFFFF]">
                  Format:
                </label>
                <CosmicSelect
                  id="quiz-format"
                  value={quizFormat}
                  onChange={e => setQuizFormat(e.target.value)}
                >
                  {QUIZ_FORMAT_OPTIONS.map(f => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </CosmicSelect>
              </div>
            )}

            {selectedAction.id === 'document' && (
              <div className="space-y-3 p-3.5 rounded-2xl bg-[#0A1233]/85 border border-[rgba(8,199,214,0.26)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#FFFFFF]">
                    Choose or upload document (max 5 MB)
                  </span>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.txt,.md,.markdown,.json,.csv,.py,.ts,.js,.html"
                      onChange={e => {
                        if (e.target.files?.[0]) handleUploadFile(e.target.files[0]);
                      }}
                      className="hidden"
                    />
                    <CosmicButton
                      type="button"
                      variant="secondary"
                      size="xs"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      <Upload className="w-3.5 h-3.5 text-[#08C7D6]" />
                      <span>{isUploading ? 'Uploading...' : 'Upload file'}</span>
                    </CosmicButton>
                  </div>
                </div>

                {documents.length > 0 ? (
                  <CosmicSelect
                    value={activeDoc?.id || ''}
                    onChange={e => setSelectedDocId(e.target.value)}
                    className="w-full"
                  >
                    {documents.map(doc => (
                      <option key={doc.id} value={doc.id}>
                        {doc.name} ({Math.ceil(doc.fileSize / 1024)} KB)
                      </option>
                    ))}
                  </CosmicSelect>
                ) : (
                  <p className="text-xs text-[#B8C6D9]">
                    No documents yet. Upload a PDF, TXT, Markdown, CSV, or code file above.
                  </p>
                )}
              </div>
            )}

            <CosmicTextarea
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder={selectedAction.placeholder}
              rows={5}
              className="resize-y leading-relaxed"
            />

            <div className="flex items-center justify-end gap-2">
              <CosmicButton
                type="submit"
                variant="primary"
                size="md"
                disabled={isRunning}
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isRunning ? 'Working...' : selectedAction.ctaLabel}</span>
              </CosmicButton>
            </div>
          </form>
        </CosmicCard>

        {error && (
          <CosmicCard className="p-4 border-rose-500/45 bg-rose-950/35 flex items-center gap-3 rounded-2xl">
            <ElyaMascot expression="crying" size={44} animated={false} />
            <p className="text-xs sm:text-sm font-semibold text-rose-100">{error}</p>
          </CosmicCard>
        )}

        {(output || isRunning) && (
          <CosmicCard glow="cyan" className="p-5 sm:p-6 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between gap-3 border-b border-[rgba(8,199,214,0.22)] pb-3">
              <div className="flex items-center gap-2.5">
                <ElyaMascot
                  expression={isRunning ? 'thinking' : 'happy'}
                  size={34}
                  variant="badge"
                  isStreaming={isRunning}
                />
                <span className="text-xs font-extrabold text-[#FFFFFF]">
                  {isRunning ? 'ELYA is processing...' : 'Result from ELYA'}
                </span>
              </div>

              {output && !isRunning && (
                <div className="flex items-center gap-2">
                  <CosmicButton
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => {
                      navigator.clipboard?.writeText(output).catch(() => {});
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#08C7D6]" />
                    )}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </CosmicButton>

                  <CosmicButton
                    type="button"
                    variant="primary"
                    size="xs"
                    onClick={() => onContinueInChat(selectedAction.title, lastSubmittedPrompt, output)}
                  >
                    <MessageCircleHeart className="w-3.5 h-3.5" />
                    <span>Continue in Chat</span>
                  </CosmicButton>
                </div>
              )}
            </div>

            {output ? (
              <MarkdownView content={output} />
            ) : (
              <CosmicLoader label="ELYA is generating your response..." className="py-2" />
            )}
          </CosmicCard>
        )}
      </div>
    </div>
  );
};
