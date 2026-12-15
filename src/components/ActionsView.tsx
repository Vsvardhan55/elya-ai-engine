import React, { useState, useRef } from 'react';
import {
  AlignLeft,
  Lightbulb,
  Languages,
  PenTool,
  SpellCheck,
  Sparkles,
  FileSearch,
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

interface ActionsViewProps {
  documents: DocumentItem[];
  onDocumentUploaded: (doc: DocumentItem) => void;
  onContinueInChat: (title: string, userPrompt: string, assistantReply: string) => void;
}

interface ActionMeta {
  id: ActionId;
  title: string;
  description: string;
  placeholder: string;
  ctaLabel: string;
  accentBg: string;
  icon: React.ReactNode;
}

const ACTIONS: ActionMeta[] = [
  {
    id: 'summarize',
    title: 'Summarize text',
    description: 'Turn long articles, notes, or emails into clear key takeaways.',
    placeholder: 'Paste the text you want ELYA to summarize...',
    ctaLabel: 'Summarize',
    accentBg: 'bg-[#B8A1E3]/25 text-cta',
    icon: <AlignLeft className="w-5 h-5" />,
  },
  {
    id: 'explain',
    title: 'Explain anything',
    description: 'Break down complex ideas in simple, everyday language.',
    placeholder: 'What topic or concept should ELYA explain?',
    ctaLabel: 'Explain',
    accentBg: 'bg-[#B9DDF5]/45 dark:bg-[#B9DDF5]/20 text-[#2b6287] dark:text-[#B9DDF5]',
    icon: <Lightbulb className="w-5 h-5" />,
  },
  {
    id: 'translate',
    title: 'Translate text',
    description: 'Translate naturally into another language while keeping tone intact.',
    placeholder: 'Paste the text you want translated...',
    ctaLabel: 'Translate',
    accentBg: 'bg-[#F6C6D8]/40 dark:bg-[#F6C6D8]/20 text-[#8b3f63] dark:text-[#F6C6D8]',
    icon: <Languages className="w-5 h-5" />,
  },
  {
    id: 'write',
    title: 'Write content',
    description: 'Draft emails, announcements, blog posts, or friendly notes.',
    placeholder: 'Describe what you want ELYA to write...',
    ctaLabel: 'Write',
    accentBg: 'bg-[#B8A1E3]/25 text-cta',
    icon: <PenTool className="w-5 h-5" />,
  },
  {
    id: 'grammar',
    title: 'Improve grammar',
    description: 'Fix spelling, grammar, and awkward phrasing gently.',
    placeholder: 'Paste your draft to polish grammar and clarity...',
    ctaLabel: 'Polish Writing',
    accentBg: 'bg-[#B9DDF5]/45 dark:bg-[#B9DDF5]/20 text-[#2b6287] dark:text-[#B9DDF5]',
    icon: <SpellCheck className="w-5 h-5" />,
  },
  {
    id: 'ideas',
    title: 'Generate ideas',
    description: 'Brainstorm creative names, plans, topics, or gift ideas.',
    placeholder: 'What do you need fresh ideas for?',
    ctaLabel: 'Brainstorm',
    accentBg: 'bg-[#F6C6D8]/40 dark:bg-[#F6C6D8]/20 text-[#8b3f63] dark:text-[#F6C6D8]',
    icon: <Sparkles className="w-5 h-5" />,
  },
  {
    id: 'document',
    title: 'Analyze uploaded documents',
    description: 'Upload a file or choose a saved document and ask ELYA about it.',
    placeholder: 'Optional question (e.g., "Summarize key points and next steps")...',
    ctaLabel: 'Analyze Document',
    accentBg: 'bg-[#B8A1E3]/25 text-cta',
    icon: <FileSearch className="w-5 h-5" />,
  },
];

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

export const ActionsView: React.FC<ActionsViewProps> = ({
  documents,
  onDocumentUploaded,
  onContinueInChat,
}) => {
  const [selectedId, setSelectedId] = useState<ActionId | null>(null);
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
      prompt = prompt || `Please analyze "${activeDoc.name}" and provide a clear summary and key insights.`;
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
      <main className="flex-1 overflow-y-auto lavender-backdrop px-4 sm:px-6 py-8">
        <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
          <div className="flex items-center gap-3">
            <ElyaMascot expression="excited" size={56} animated priority />
            <div>
              <h1 className="text-2xl font-black tracking-tight text-ink">AI Actions</h1>
              <p className="text-xs sm:text-sm text-ink-muted">
                Pick a quick action and ELYA will handle the rest.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ACTIONS.map(action => (
              <button
                key={action.id}
                type="button"
                onClick={() => openAction(action.id)}
                className="group p-5 rounded-3xl bg-surface border border-edge hover:border-[#B8A1E3] shadow-sm hover:shadow-md transition-all text-left cursor-pointer flex flex-col gap-3"
              >
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${action.accentBg} group-hover:scale-105 transition-transform`}>
                  {action.icon}
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-ink">{action.title}</h2>
                  <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                    {action.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto lavender-backdrop px-4 sm:px-6 py-6">
      <div className="max-w-3xl mx-auto space-y-5 animate-fadeIn">
        {/* Back + Action Heading */}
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
            <span>All Actions</span>
          </button>

          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-xl ${selectedAction.accentBg}`}>{selectedAction.icon}</div>
            <h1 className="text-base sm:text-lg font-black text-ink">{selectedAction.title}</h1>
          </div>
        </div>

        {/* Simple Single-Step Form */}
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
                <span className="text-xs font-bold text-ink">Document to analyze</span>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md,.json,.csv,.py,.ts,.js,.html"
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
                    <span>{isUploading ? 'Uploading...' : 'Upload new file'}</span>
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
                  No documents uploaded yet. Upload a TXT, Markdown, CSV, PDF, or code file above.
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

        {/* Friendly Error */}
        {error && (
          <div className="p-4 rounded-2xl bg-surface border border-rose-300/70 dark:border-rose-700/60 flex items-center gap-3">
            <ElyaMascot expression="crying" size={44} animated={false} />
            <p className="text-xs sm:text-sm font-semibold text-ink">{error}</p>
          </div>
        )}

        {/* Result Output */}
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
    </main>
  );
};
