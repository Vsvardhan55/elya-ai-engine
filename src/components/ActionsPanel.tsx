import React, { useState, useRef, useEffect } from 'react';
import {
  PenTool,
  SpellCheck,
  RefreshCw,
  Mail,
  MessageSquareHeart,
  Lightbulb,
  AlignLeft,
  Languages,
  BookOpen,
  Sparkles,
  FileSearch,
  ListChecks,
  FolderKanban,
  ArrowLeft,
  Copy,
  Check,
  Upload,
  Send,
  MessageCircleHeart,
} from 'lucide-react';
import { ActionId, DocumentItem } from '../types';
import { api } from '../services/api';
import { extractDocumentText } from './DocumentModal';
import { MarkdownView } from './MarkdownView';
import { ElyaMascot } from './ElyaMascot';
import {
  CosmicButton,
  CosmicCard,
  CosmicLoader,
  CosmicSelect,
  CosmicTextarea,
} from './cosmic';

interface ActionsPanelProps {
  initialActionId?: ActionId | null;
  documents: DocumentItem[];
  onDocumentUploaded: (doc: DocumentItem) => void;
  onContinueInChat: (title: string, userPrompt: string, assistantReply: string) => void;
}

interface ActionMeta {
  id: ActionId;
  group: 'Writing' | 'Learning' | 'Productivity';
  title: string;
  description: string;
  placeholder: string;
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
    ctaLabel: 'Write Content',
    accentBg: 'bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-violet-200',
    icon: <PenTool className="w-4 h-4" />,
  },
  {
    id: 'grammar',
    group: 'Writing',
    title: 'Improve grammar',
    description: 'Fix spelling, punctuation, and smooth out phrasing.',
    placeholder: 'Paste your text to polish grammar and clarity...',
    ctaLabel: 'Improve Grammar',
    accentBg: 'bg-[#22D3EE]/18 border border-[#22D3EE]/40 text-cyan-200',
    icon: <SpellCheck className="w-4 h-4" />,
  },
  {
    id: 'rewrite',
    group: 'Writing',
    title: 'Rewrite text',
    description: 'Make your text clearer, warmer, or more concise.',
    placeholder: 'Paste the text you want ELYA to rewrite...',
    ctaLabel: 'Rewrite Text',
    accentBg: 'bg-[#D946EF]/18 border border-[#D946EF]/40 text-fuchsia-200',
    icon: <RefreshCw className="w-4 h-4" />,
  },
  {
    id: 'email',
    group: 'Writing',
    title: 'Generate emails',
    description: 'Create clear, polite emails with a fitting subject line.',
    placeholder: 'Who is the email for, and what should it say?',
    ctaLabel: 'Draft Email',
    accentBg: 'bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-sky-200',
    icon: <Mail className="w-4 h-4" />,
  },
  {
    id: 'captions',
    group: 'Writing',
    title: 'Generate captions',
    description: 'Create engaging social captions in a few voice options.',
    placeholder: 'Describe your photo, post, or vibe...',
    ctaLabel: 'Create Captions',
    accentBg: 'bg-[#D946EF]/18 border border-[#D946EF]/40 text-fuchsia-200',
    icon: <MessageSquareHeart className="w-4 h-4" />,
  },
  // LEARNING
  {
    id: 'explain',
    group: 'Learning',
    title: 'Explain anything',
    description: 'Understand tricky concepts in simple, everyday words.',
    placeholder: 'What topic or question should ELYA explain?',
    ctaLabel: 'Explain Simply',
    accentBg: 'bg-[#22D3EE]/18 border border-[#22D3EE]/40 text-cyan-200',
    icon: <Lightbulb className="w-4 h-4" />,
  },
  {
    id: 'summarize',
    group: 'Learning',
    title: 'Summarize text',
    description: 'Turn long articles or notes into quick key takeaways.',
    placeholder: 'Paste the text you want summarized...',
    ctaLabel: 'Summarize',
    accentBg: 'bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-violet-200',
    icon: <AlignLeft className="w-4 h-4" />,
  },
  {
    id: 'translate',
    group: 'Learning',
    title: 'Translate languages',
    description: 'Translate naturally while keeping original meaning.',
    placeholder: 'Paste the text you want translated...',
    ctaLabel: 'Translate',
    accentBg: 'bg-[#D946EF]/18 border border-[#D946EF]/40 text-fuchsia-200',
    icon: <Languages className="w-4 h-4" />,
  },
  {
    id: 'study_notes',
    group: 'Learning',
    title: 'Create study notes',
    description: 'Organize any topic into clean, memorable study notes.',
    placeholder: 'Paste lecture notes, text, or enter a study topic...',
    ctaLabel: 'Create Study Notes',
    accentBg: 'bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-sky-200',
    icon: <BookOpen className="w-4 h-4" />,
  },
  // PRODUCTIVITY
  {
    id: 'ideas',
    group: 'Productivity',
    title: 'Generate ideas',
    description: 'Brainstorm fresh concepts, plans, names, or topics.',
    placeholder: 'What are you brainstorming ideas for?',
    ctaLabel: 'Generate Ideas',
    accentBg: 'bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-violet-200',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    id: 'document',
    group: 'Productivity',
    title: 'Analyze documents',
    description: 'Upload or pick a file to ask questions and summarize it.',
    placeholder: 'What would you like to know about this document?',
    ctaLabel: 'Analyze Document',
    accentBg: 'bg-[#22D3EE]/18 border border-[#22D3EE]/40 text-cyan-200',
    icon: <FileSearch className="w-4 h-4" />,
  },
  {
    id: 'extract',
    group: 'Productivity',
    title: 'Extract key information',
    description: 'Pull out dates, action items, names, and core facts.',
    placeholder: 'Paste text or notes to extract key information from...',
    ctaLabel: 'Extract Key Info',
    accentBg: 'bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-sky-200',
    icon: <ListChecks className="w-4 h-4" />,
  },
  {
    id: 'organize',
    group: 'Productivity',
    title: 'Organize information',
    description: 'Turn messy notes into clear headings, lists, or tables.',
    placeholder: 'Paste messy notes, tasks, or thoughts to organize...',
    ctaLabel: 'Organize Info',
    accentBg: 'bg-[#D946EF]/18 border border-[#D946EF]/40 text-fuchsia-200',
    icon: <FolderKanban className="w-4 h-4" />,
  },
];

const GROUPS: Array<'Writing' | 'Learning' | 'Productivity'> = ['Writing', 'Learning', 'Productivity'];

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

export const ActionsPanel: React.FC<ActionsPanelProps> = ({
  initialActionId = null,
  documents,
  onDocumentUploaded,
  onContinueInChat,
}) => {
  const [selectedId, setSelectedId] = useState<ActionId | null>(initialActionId);
  const [inputText, setInputText] = useState('');
  const [targetLang, setTargetLang] = useState('Spanish');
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
    if (initialActionId) {
      setSelectedId(initialActionId);
      setOutput('');
      setError('');
    }
  }, [initialActionId]);

  const selectedAction = ACTIONS.find(a => a.id === selectedId) || null;
  const activeDoc = documents.find(d => d.id === selectedDocId) || documents[0] || null;

  const openAction = (id: ActionId) => {
    if (abortRef.current) abortRef.current.abort();
    setSelectedId(id);
    setOutput('');
    setError('');
    setIsRunning(false);
    setCopied(false);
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
    return (
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-7 animate-fadeIn">
          <div className="flex items-center gap-3">
            <ElyaMascot expression="excited" size={50} animated />
            <div>
              <h2 className="text-lg sm:text-xl font-black cosmic-text-gradient">ELYA AI Tools</h2>
              <p className="text-xs sm:text-sm text-[#A5B4CC]">
                Choose a cosmic writing, learning, or productivity assistant below.
              </p>
            </div>
          </div>

          {GROUPS.map(group => {
            const groupItems = ACTIONS.filter(a => a.group === group);
            return (
              <section key={group} className="space-y-3">
                <h3 className="text-xs font-extrabold tracking-wider uppercase text-[#22D3EE]">
                  {group}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {groupItems.map(action => (
                    <button
                      key={action.id}
                      type="button"
                      onClick={() => openAction(action.id)}
                      className="group p-4 rounded-2xl bg-[#17142D]/78 hover:bg-[#1E1A40] backdrop-blur-xl border border-[rgba(139,92,246,0.24)] hover:border-cyan-400/55 hover:shadow-[0_12px_28px_rgba(34,211,238,0.16)] transition-all text-left cursor-pointer flex items-start gap-3"
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${action.accentBg} group-hover:scale-105 transition-transform`}>
                        {action.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#F8FAFC]">{action.title}</p>
                        <p className="text-xs text-[#A5B4CC] mt-0.5 leading-relaxed">
                          {action.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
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
              if (abortRef.current) abortRef.current.abort();
              setSelectedId(null);
            }}
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#22D3EE]" />
            <span>All AI Tools</span>
          </CosmicButton>

          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-xl ${selectedAction.accentBg}`}>{selectedAction.icon}</div>
            <h2 className="text-sm sm:text-base font-black text-[#F8FAFC]">{selectedAction.title}</h2>
          </div>
        </div>

        <CosmicCard glow="violet" className="p-5 sm:p-6">
          <form onSubmit={handleRunAction} className="space-y-4">
            <p className="text-xs text-[#A5B4CC]">{selectedAction.description}</p>

            {selectedAction.id === 'translate' && (
              <div className="flex items-center gap-3">
                <label htmlFor="translate-lang" className="text-xs font-bold text-[#F8FAFC]">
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

            {selectedAction.id === 'document' && (
              <div className="space-y-3 p-3.5 rounded-2xl bg-[#0B1026]/85 border border-[rgba(139,92,246,0.26)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#F8FAFC]">Choose or upload document (max 5 MB)</span>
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
                      <Upload className="w-3.5 h-3.5 text-[#22D3EE]" />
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
                  <p className="text-xs text-[#A5B4CC]">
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
            <div className="flex items-center justify-between gap-3 border-b border-[rgba(139,92,246,0.22)] pb-3">
              <div className="flex items-center gap-2.5">
                <ElyaMascot
                  expression={isRunning ? 'thinking' : 'happy'}
                  size={34}
                  variant="badge"
                  isStreaming={isRunning}
                />
                <span className="text-xs font-extrabold text-[#F8FAFC]">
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
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#22D3EE]" />}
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
