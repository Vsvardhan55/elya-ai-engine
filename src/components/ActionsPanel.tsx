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
    accentBg: 'bg-[#B8A1E3]/25 text-cta',
    icon: <PenTool className="w-4 h-4" />,
  },
  {
    id: 'grammar',
    group: 'Writing',
    title: 'Improve grammar',
    description: 'Fix spelling, punctuation, and smooth out phrasing.',
    placeholder: 'Paste your text to polish grammar and clarity...',
    ctaLabel: 'Improve Grammar',
    accentBg: 'bg-[#B9DDF5]/45 dark:bg-[#B9DDF5]/20 text-[#2b6287] dark:text-[#B9DDF5]',
    icon: <SpellCheck className="w-4 h-4" />,
  },
  {
    id: 'rewrite',
    group: 'Writing',
    title: 'Rewrite text',
    description: 'Make your text clearer, warmer, or more concise.',
    placeholder: 'Paste the text you want ELYA to rewrite...',
    ctaLabel: 'Rewrite Text',
    accentBg: 'bg-[#F6C6D8]/40 dark:bg-[#F6C6D8]/20 text-[#8b3f63] dark:text-[#F6C6D8]',
    icon: <RefreshCw className="w-4 h-4" />,
  },
  {
    id: 'email',
    group: 'Writing',
    title: 'Generate emails',
    description: 'Create clear, polite emails with a fitting subject line.',
    placeholder: 'Who is the email for, and what should it say?',
    ctaLabel: 'Draft Email',
    accentBg: 'bg-[#B8E6D0]/55 dark:bg-[#B8E6D0]/20 text-[#225a41] dark:text-[#B8E6D0]',
    icon: <Mail className="w-4 h-4" />,
  },
  {
    id: 'captions',
    group: 'Writing',
    title: 'Generate captions',
    description: 'Create engaging social captions in a few voice options.',
    placeholder: 'Describe your photo, post, or vibe...',
    ctaLabel: 'Create Captions',
    accentBg: 'bg-[#F6C6D8]/40 dark:bg-[#F6C6D8]/20 text-[#8b3f63] dark:text-[#F6C6D8]',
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
    accentBg: 'bg-[#B9DDF5]/45 dark:bg-[#B9DDF5]/20 text-[#2b6287] dark:text-[#B9DDF5]',
    icon: <Lightbulb className="w-4 h-4" />,
  },
  {
    id: 'summarize',
    group: 'Learning',
    title: 'Summarize text',
    description: 'Turn long articles or notes into quick key takeaways.',
    placeholder: 'Paste the text you want summarized...',
    ctaLabel: 'Summarize',
    accentBg: 'bg-[#B8A1E3]/25 text-cta',
    icon: <AlignLeft className="w-4 h-4" />,
  },
  {
    id: 'translate',
    group: 'Learning',
    title: 'Translate languages',
    description: 'Translate naturally while keeping original meaning.',
    placeholder: 'Paste the text you want translated...',
    ctaLabel: 'Translate',
    accentBg: 'bg-[#F6C6D8]/40 dark:bg-[#F6C6D8]/20 text-[#8b3f63] dark:text-[#F6C6D8]',
    icon: <Languages className="w-4 h-4" />,
  },
  {
    id: 'study_notes',
    group: 'Learning',
    title: 'Create study notes',
    description: 'Organize any topic into clean, memorable study notes.',
    placeholder: 'Paste lecture notes, text, or enter a study topic...',
    ctaLabel: 'Create Study Notes',
    accentBg: 'bg-[#B8E6D0]/55 dark:bg-[#B8E6D0]/20 text-[#225a41] dark:text-[#B8E6D0]',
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
    accentBg: 'bg-[#B8A1E3]/25 text-cta',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    id: 'document',
    group: 'Productivity',
    title: 'Analyze documents',
    description: 'Upload or pick a file to ask questions and summarize it.',
    placeholder: 'What would you like to know about this document?',
    ctaLabel: 'Analyze Document',
    accentBg: 'bg-[#B9DDF5]/45 dark:bg-[#B9DDF5]/20 text-[#2b6287] dark:text-[#B9DDF5]',
    icon: <FileSearch className="w-4 h-4" />,
  },
  {
    id: 'extract',
    group: 'Productivity',
    title: 'Extract key information',
    description: 'Pull out dates, action items, names, and core facts.',
    placeholder: 'Paste text or notes to extract key information from...',
    ctaLabel: 'Extract Key Info',
    accentBg: 'bg-[#B8E6D0]/55 dark:bg-[#B8E6D0]/20 text-[#225a41] dark:text-[#B8E6D0]',
    icon: <ListChecks className="w-4 h-4" />,
  },
  {
    id: 'organize',
    group: 'Productivity',
    title: 'Organize information',
    description: 'Turn messy notes into clear headings, lists, or tables.',
    placeholder: 'Paste messy notes, tasks, or thoughts to organize...',
    ctaLabel: 'Organize Info',
    accentBg: 'bg-[#F6C6D8]/40 dark:bg-[#F6C6D8]/20 text-[#8b3f63] dark:text-[#F6C6D8]',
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
        setError(err.message || 'ELYA is temporarily unavailable. Please try again.');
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
              <h2 className="text-lg sm:text-xl font-black text-ink">ELYA AI Tools</h2>
              <p className="text-xs sm:text-sm text-ink-muted">
                Choose a helpful writing, learning, or productivity tool below.
              </p>
            </div>
          </div>

          {GROUPS.map(group => {
            const groupItems = ACTIONS.filter(a => a.group === group);
            return (
              <section key={group} className="space-y-3">
                <h3 className="text-xs font-extrabold tracking-wider uppercase text-ink-muted">
                  {group}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {groupItems.map(action => (
                    <button
                      key={action.id}
                      type="button"
                      onClick={() => openAction(action.id)}
                      className="group p-4 rounded-2xl bg-surface border border-edge hover:border-[#B8A1E3] shadow-xs hover:shadow-md transition-all text-left cursor-pointer flex items-start gap-3"
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${action.accentBg} group-hover:scale-105 transition-transform`}>
                        {action.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-ink">{action.title}</p>
                        <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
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
          <button
            type="button"
            onClick={() => {
              if (abortRef.current) abortRef.current.abort();
              setSelectedId(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-hover border border-edge text-xs font-bold text-ink cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All AI Tools</span>
          </button>

          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-xl ${selectedAction.accentBg}`}>{selectedAction.icon}</div>
            <h2 className="text-sm sm:text-base font-black text-ink">{selectedAction.title}</h2>
          </div>
        </div>

        <form
          onSubmit={handleRunAction}
          className="p-5 rounded-3xl bg-surface border border-edge shadow-sm space-y-4"
        >
          <p className="text-xs text-ink-muted">{selectedAction.description}</p>

          {selectedAction.id === 'translate' && (
            <div className="flex items-center gap-3">
              <label htmlFor="translate-lang" className="text-xs font-bold text-ink">
                Translate into:
              </label>
              <select
                id="translate-lang"
                value={targetLang}
                onChange={e => setTargetLang(e.target.value)}
                className="bg-elevated border border-edge rounded-xl px-3 py-1.5 text-xs font-semibold text-ink focus:outline-none focus:border-cta"
              >
                {TARGET_LANGUAGES.map(lang => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedAction.id === 'document' && (
            <div className="space-y-3 p-3.5 rounded-2xl bg-elevated border border-edge">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-ink">Choose or upload document (max 5 MB)</span>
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
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-hover border border-edge text-xs font-bold text-cta cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploading ? 'Uploading...' : 'Upload file'}</span>
                  </button>
                </div>
              </div>

              {documents.length > 0 ? (
                <select
                  value={activeDoc?.id || ''}
                  onChange={e => setSelectedDocId(e.target.value)}
                  className="w-full bg-surface border border-edge rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-cta"
                >
                  {documents.map(doc => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} ({Math.ceil(doc.fileSize / 1024)} KB)
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-ink-muted">
                  No documents yet. Upload a PDF, TXT, Markdown, CSV, or code file above.
                </p>
              )}
            </div>
          )}

          <textarea
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            placeholder={selectedAction.placeholder}
            rows={5}
            className="w-full bg-elevated border border-edge focus:border-[#B8A1E3] rounded-2xl p-3.5 text-sm text-ink placeholder-ink-muted focus:outline-none resize-y leading-relaxed"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="submit"
              disabled={isRunning}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#B8A1E3] via-[#D8B4E2] to-[#F6C6D8] hover:brightness-95 text-[#40334F] text-xs font-extrabold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isRunning ? 'Working...' : selectedAction.ctaLabel}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="p-4 rounded-2xl bg-surface border border-rose-300/70 dark:border-rose-700/60 flex items-center gap-3">
            <ElyaMascot expression="crying" size={44} animated={false} />
            <p className="text-xs sm:text-sm font-semibold text-ink">{error}</p>
          </div>
        )}

        {(output || isRunning) && (
          <div className="p-5 rounded-3xl bg-surface border border-edge shadow-sm space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between gap-3 border-b border-edge pb-3">
              <div className="flex items-center gap-2.5">
                <ElyaMascot
                  expression={isRunning ? 'thinking' : 'happy'}
                  size={34}
                  variant="badge"
                  isStreaming={isRunning}
                />
                <span className="text-xs font-extrabold text-ink">
                  {isRunning ? 'ELYA is working on it...' : 'Result from ELYA'}
                </span>
              </div>

              {output && !isRunning && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(output).catch(() => {});
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-elevated hover:bg-hover border border-edge text-xs font-bold text-ink cursor-pointer transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cta" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onContinueInChat(selectedAction.title, lastSubmittedPrompt, output)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <MessageCircleHeart className="w-3.5 h-3.5" />
                    <span>Continue in Chat</span>
                  </button>
                </div>
              )}
            </div>

            {output ? (
              <MarkdownView content={output} />
            ) : (
              <div className="text-xs text-ink-muted py-2">ELYA is thinking...</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
