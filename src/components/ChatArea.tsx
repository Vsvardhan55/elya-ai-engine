import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Square,
  Mic,
  MicOff,
  Paperclip,
  RotateCcw,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  VolumeX,
  Code,
  PenTool,
  GraduationCap,
  FileText,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  BrainCircuit,
} from 'lucide-react';
import { Message, Conversation, AssistantMode, ModelInfo, DocumentItem } from '../types';
import { MarkdownView } from './MarkdownView';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';

function inferAssistantExpression(message: Message): ElyaExpression {
  const text = message.content.toLowerCase();
  if (
    message.metadata?.feedback === 'dislike' ||
    text.includes('error during generation') ||
    text.includes('connection interruption') ||
    text.startsWith('error:')
  ) {
    return 'crying';
  }
  if (
    /\b(haha|hehe|lol|lmao|joke|funny|hilarious|comedy|riddle|punchline|pun)\b/.test(text) ||
    text.includes('😂') ||
    text.includes('🤣') ||
    text.includes('😄')
  ) {
    return 'laughing';
  }
  if (
    /\b(unexpected|plot twist|fun fact|surprising|amazing fact|whoa|discovered|breakthrough)\b/.test(text) ||
    text.includes('😲')
  ) {
    return 'surprised';
  }
  return 'happy';
}

interface ChatAreaProps {
  conversation: Conversation | null;
  messages: Message[];
  isStreaming: boolean;
  streamingContent: string;
  streamingNotice: string;
  streamError?: string;
  onClearError?: () => void;
  emptyViewKind?: 'welcome' | 'new-chat' | 'empty';
  isIdle?: boolean;
  onSendMessage: (content: string) => void;
  onStopGeneration: () => void;
  onRegenerate: () => void;
  onFeedback: (messageId: string, feedback: 'like' | 'dislike') => void;
  activeMode: AssistantMode;
  onSelectMode: (mode: AssistantMode) => void;
  activeModel: string;
  models: ModelInfo[];
  ollamaOnline: boolean;
  onOpenDocuments: () => void;
  onOpenVoice: () => void;
  onOpenModelSettings: () => void;
  attachedDocument: DocumentItem | null;
  onRemoveAttachedDocument: () => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  conversation,
  messages,
  isStreaming,
  streamingContent,
  streamingNotice,
  streamError = '',
  onClearError,
  emptyViewKind = 'welcome',
  isIdle = false,
  onSendMessage,
  onStopGeneration,
  onRegenerate,
  onFeedback,
  activeMode,
  activeModel,
  models,
  ollamaOnline,
  onOpenDocuments,
  onOpenVoice,
  onOpenModelSettings,
  attachedDocument,
  onRemoveAttachedDocument,
}) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedThoughts, setExpandedThoughts] = useState<Record<string, boolean>>({});
  const [funReaction, setFunReaction] = useState<ElyaExpression | null>(null);
  const funTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const speechRecognitionRef = useRef<any>(null);

  const currentModelInfo = models.find(m => m.id === activeModel);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  }, [conversation?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          setInput(prev => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      speechRecognitionRef.current = recognition;
    }

    return () => {
      if (funTimerRef.current) clearTimeout(funTimerRef.current);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const triggerFunReaction = () => {
    const reactions: ElyaExpression[] = ['laughing', 'excited', 'waving'];
    const next = reactions.find(r => r !== funReaction) || 'laughing';
    setFunReaction(next);
    if (funTimerRef.current) clearTimeout(funTimerRef.current);
    funTimerRef.current = setTimeout(() => {
      setFunReaction(null);
    }, 2600);
  };

  const toggleVoiceDictation = () => {
    if (!speechRecognitionRef.current) {
      onOpenVoice();
      return;
    }

    if (isListening) {
      speechRecognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        speechRecognitionRef.current.start();
        setIsListening(true);
      } catch {
        speechRecognitionRef.current.stop();
        setIsListening(false);
      }
    }
  };

  const handleSend = () => {
    if ((input.trim() || attachedDocument) && !isStreaming) {
      onSendMessage(input.trim());
      setInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeak = (messageId: string, text: string) => {
    if ('speechSynthesis' in window) {
      if (speakingMessageId === messageId) {
        window.speechSynthesis.cancel();
        setSpeakingMessageId(null);
        return;
      }

      window.speechSynthesis.cancel();
      const cleanText = text
        .replace(/```[\s\S]*?```/g, 'Code block omitted.')
        .replace(/[#*`_]/g, '');

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        v => v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')
      );
      if (preferred) utterance.voice = preferred;

      utterance.onend = () => setSpeakingMessageId(null);
      utterance.onerror = () => setSpeakingMessageId(null);

      setSpeakingMessageId(messageId);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Starter prompts styled harmoniously with Violet, Green, and Blue accents
  const starterPrompts = [
    {
      title: 'High-Performance Engine',
      prompt: 'Write an asynchronous, fault-tolerant worker queue in TypeScript with exponential backoff and typed error boundaries.',
      icon: <Code className="w-4 h-4 text-blue-400" />,
      category: 'Coding',
    },
    {
      title: 'Executive AI Briefing',
      prompt: 'Draft an executive strategy memo comparing local open-source LLMs (Ollama Llama 3.1) with proprietary cloud models for enterprise security.',
      icon: <PenTool className="w-4 h-4 text-emerald-400" />,
      category: 'Writing',
    },
    {
      title: 'Quantum Computing Lesson',
      prompt: 'Explain quantum superposition and entanglement using intuitive analogies and practical quantum algorithm examples (Shor / Grover).',
      icon: <GraduationCap className="w-4 h-4 text-violet-400" />,
      category: 'Learning',
    },
    {
      title: 'Document Analysis Plan',
      prompt: 'How do you extract semantic chunks from PDF and code files to conduct accurate grounded Q&A with minimal hallucination?',
      icon: <FileText className="w-4 h-4 text-blue-300" />,
      category: 'Document',
    },
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-canvas relative overflow-hidden">
      {/* Subtle Combined Violet + Green + Blue Glow Backdrop */}
      <div className="absolute top-0 left-0 right-0 h-[360px] tri-glow-backdrop pointer-events-none" />

      {/* Messages Scroll Area */}
      <div className="relative flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-6">
        {messages.length === 0 ? (
          <div className="max-w-3xl mx-auto py-8 space-y-8 animate-fadeIn">
            {/* Hero Welcome / New Chat / Empty / Idle Card */}
            {(() => {
              const heroExpression: ElyaExpression = funReaction
                ? funReaction
                : streamError
                  ? 'crying'
                  : isStreaming
                    ? 'thinking'
                    : isIdle
                      ? 'sleepy'
                      : emptyViewKind === 'new-chat'
                        ? 'excited'
                        : emptyViewKind === 'welcome'
                          ? 'waving'
                          : 'happy';

              const heroSubtitle = funReaction === 'laughing'
                ? 'Hehe! Ready whenever you want to brainstorm, code, or share a joke!'
                : isIdle
                  ? 'Resting quietly while idle — type or click anywhere to wake ELYA up.'
                  : emptyViewKind === 'new-chat'
                    ? 'Fresh conversation started! What shall we explore or build today?'
                    : emptyViewKind === 'empty'
                      ? 'Everything is clean and ready! Pick a starter prompt or ask ELYA anything.'
                      : 'Hello there! I am ELYA, your elf AI companion powered by local Ollama, cloud acceleration, and voice.';

              return (
                <div className="text-center space-y-3.5">
                  <div className="mb-1 flex justify-center">
                    <div className="relative inline-flex flex-col items-center rounded-3xl bg-[#080F2B]/80 border border-[#268CFF]/25 px-6 pt-3 pb-2 shadow-[0_12px_40px_rgba(38,140,255,0.16)] backdrop-blur-md">
                      <ElyaMascot
                        expression={heroExpression}
                        size={136}
                        animated
                        priority
                        isStreaming={isStreaming}
                        onClick={triggerFunReaction}
                        title="Click ELYA to interact!"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                      ELYA AI
                    </h1>
                    <p className="text-xs sm:text-sm font-bold text-[#B9A7FF] tracking-wide">
                      Cute Elf Companion · Intelligent Assistant
                    </p>
                  </div>
                  <p className="text-slate-300 text-sm max-w-xl mx-auto leading-relaxed">
                    {heroSubtitle}
                  </p>
                </div>
              );
            })()}
            <div className="text-center">

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#080F2B] border border-edge text-xs text-slate-300">
                <span
                  className={`w-2 h-2 rounded-full ${
                    ollamaOnline ? 'bg-emerald-400 animate-pulse' : 'bg-[#55DFFF] animate-pulse'
                  }`}
                />
                <span className="font-mono">
                  Engine: <strong className="text-white">{currentModelInfo?.name || activeModel}</strong>
                </span>
                <span className="text-neutral-600">·</span>
                <span className="text-neutral-400 font-mono">
                  {ollamaOnline ? 'Local Ollama Active' : 'ELYA Cloud Ready'}
                </span>
                <button
                  onClick={onOpenModelSettings}
                  className="text-[#55DFFF] hover:underline font-bold ml-1 cursor-pointer"
                >
                  Change
                </button>
              </div>
            </div>

            {/* Quick Starters Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {starterPrompts.map((starter, index) => (
                <button
                  key={index}
                  onClick={() => onSendMessage(starter.prompt)}
                  className="p-4 rounded-xl bg-surface hover:bg-elevated border border-edge hover:border-blue-400/60 text-left transition-all group shadow-sm cursor-pointer"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="p-1.5 rounded-lg bg-elevated group-hover:bg-hover transition-colors border border-edge">
                      {starter.icon}
                    </div>
                    <span className="text-xs font-bold text-slate-100 group-hover:text-violet-300 transition-colors">
                      {starter.title}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono ml-auto">
                      {starter.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {starter.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((message, index) => {
              const isAssistant = message.role === 'assistant';
              const isSpeaking = speakingMessageId === message.id;
              const isLastMessage = index === messages.length - 1;
              const messageExpression: ElyaExpression = isAssistant
                ? inferAssistantExpression(message)
                : 'happy';

              return (
                <div
                  key={message.id}
                  className={`flex gap-3.5 group ${isAssistant ? 'items-start' : 'items-start justify-end'}`}
                >
                  {isAssistant && (
                    <div className="shrink-0 mt-0.5">
                      <ElyaMascot
                        expression={
                          isLastMessage && isIdle && !isStreaming
                            ? 'sleepy'
                            : messageExpression
                        }
                        size={44}
                        animated={isLastMessage && !isStreaming}
                        priority={isLastMessage}
                      />
                    </div>
                  )}

                  <div className={`space-y-2 max-w-[85%] ${isAssistant ? 'flex-1' : ''}`}>
                    {/* Message Bubble */}
                    <div
                      className={`p-4 rounded-2xl ${
                        isAssistant
                          ? 'bg-surface border border-edge text-slate-100 shadow-sm'
                          : 'bg-blue-600/20 border border-blue-500/45 text-slate-100 ml-auto'
                      }`}
                    >
                      {message.metadata?.thoughtProcess && (
                        <div className="mb-3 border-b border-edge pb-2">
                          <button
                            onClick={() =>
                              setExpandedThoughts(prev => ({
                                ...prev,
                                [message.id]: !prev[message.id],
                              }))
                            }
                            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-violet-300 transition-colors cursor-pointer"
                          >
                            <BrainCircuit className="w-3.5 h-3.5 text-violet-300" />
                            <span className="font-mono">ELYA Reasoning Process</span>
                            {expandedThoughts[message.id] ? (
                              <ChevronDown className="w-3 h-3" />
                            ) : (
                              <ChevronRight className="w-3 h-3" />
                            )}
                          </button>
                          {expandedThoughts[message.id] && (
                            <div className="mt-2 p-2.5 rounded bg-canvas border border-edge text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
                              {message.metadata.thoughtProcess}
                            </div>
                          )}
                        </div>
                      )}

                      <MarkdownView content={message.content} />
                    </div>

                    {/* Metadata & Actions Toolbar */}
                    {isAssistant && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
                        <div className="flex items-center gap-2 text-[11px] font-mono">
                          {message.metadata?.model && (
                            <span className="text-blue-300 font-medium">{message.metadata.model}</span>
                          )}
                          {message.metadata?.tokensPerSecond && (
                            <>
                              <span className="text-slate-600">·</span>
                              <span className="text-violet-300 font-semibold">{message.metadata.tokensPerSecond} t/s</span>
                            </>
                          )}
                          {message.metadata?.inferenceTimeMs && (
                            <>
                              <span className="text-slate-600">·</span>
                              <span className="text-emerald-300">{(message.metadata.inferenceTimeMs / 1000).toFixed(2)}s</span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleCopyMessage(message.id, message.content)}
                            className="p-1.5 rounded hover:bg-hover hover:text-white text-slate-400 transition-colors cursor-pointer"
                            title="Copy message"
                          >
                            {copiedId === message.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            onClick={() => handleSpeak(message.id, message.content)}
                            className={`p-1.5 rounded hover:bg-hover transition-colors cursor-pointer ${
                              isSpeaking ? 'text-violet-300 bg-elevated' : 'text-slate-400 hover:text-white'
                            }`}
                            title={isSpeaking ? 'Stop speech' : 'Read aloud with ELYA Voice'}
                          >
                            {isSpeaking ? (
                              <VolumeX className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            onClick={onRegenerate}
                            className="p-1.5 rounded hover:bg-hover hover:text-white text-neutral-400 transition-colors cursor-pointer"
                            title="Regenerate response"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onFeedback(message.id, 'like')}
                            className={`p-1.5 rounded hover:bg-hover transition-colors cursor-pointer ${
                              message.metadata?.feedback === 'like' ? 'text-emerald-400' : 'text-neutral-400 hover:text-white'
                            }`}
                            title="Good response"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onFeedback(message.id, 'dislike')}
                            className={`p-1.5 rounded hover:bg-hover transition-colors cursor-pointer ${
                              message.metadata?.feedback === 'dislike' ? 'text-rose-400' : 'text-neutral-400 hover:text-white'
                            }`}
                            title="Poor response"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Real-time Streaming Response Message */}
            {isStreaming && (
              <div className="flex gap-3.5 items-start">
                <div className="shrink-0 mt-0.5">
                  <ElyaMascot
                    expression="thinking"
                    size={52}
                    animated
                    isStreaming
                    priority
                  />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="p-4 rounded-2xl bg-surface border border-[#268CFF]/35 text-slate-100 shadow-sm relative">
                    {streamingNotice && (
                      <div className="mb-2 text-xs font-mono text-[#55DFFF] flex items-center gap-2 bg-[#080F2B] p-2 rounded-xl border border-[#268CFF]/35">
                        <ElyaMascot expression="surprised" size={28} animated />
                        <span>{streamingNotice}</span>
                      </div>
                    )}
                    <MarkdownView content={streamingContent || 'ELYA is thinking through your request...'} />
                    <span className="inline-block w-2 h-4 ml-1 bg-[#55DFFF] animate-pulse align-middle" />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono px-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#268CFF] animate-ping" />
                    <span>Thinking with <strong className="text-[#55DFFF]">{currentModelInfo?.name || activeModel}</strong>...</span>
                  </div>
                </div>
              </div>
            )}

            {/* Friendly Error Card with Crying Mascot */}
            {streamError && !isStreaming && (
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#080F2B]/90 border border-[#B9A7FF]/40 shadow-lg animate-fadeIn">
                <ElyaMascot expression="crying" size={64} animated priority />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#B9A7FF]">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Oops, something interrupted that request</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed break-words">
                    {streamError}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={onRegenerate}
                    className="px-3 py-1.5 rounded-lg bg-[#268CFF] hover:bg-[#55DFFF] hover:text-[#080F2B] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Try Again
                  </button>
                  {onClearError && (
                    <button
                      onClick={onClearError}
                      className="px-2.5 py-1.5 rounded-lg bg-elevated hover:bg-hover text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Chat Input Floating Container */}
      <div className="p-4 md:px-8 border-t border-edge bg-surface/95 backdrop-blur-md">
        <div className="max-w-3xl mx-auto space-y-2">
          {attachedDocument && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-400/35 text-emerald-300 text-xs w-fit">
              <FileText className="w-3.5 h-3.5" />
              <span className="font-semibold truncate max-w-[200px]">{attachedDocument.name}</span>
              <span className="text-[10px] opacity-80 font-mono">({Math.ceil(attachedDocument.fileSize / 1024)} KB)</span>
              <button
                onClick={onRemoveAttachedDocument}
                className="text-slate-300 hover:text-white ml-1 cursor-pointer font-bold"
              >
                ×
              </button>
            </div>
          )}

          <div className="relative rounded-2xl bg-elevated border border-edge focus-within:border-blue-400 shadow-lg transition-all">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening
                  ? 'Listening to microphone... Speak clearly.'
                  : `Message ELYA AI (${activeMode} mode, ${currentModelInfo?.name || activeModel})...`
              }
              rows={1}
              className="w-full bg-transparent px-4 pt-3.5 pb-12 text-sm text-slate-100 placeholder-slate-500 resize-none focus:outline-none min-h-[54px] max-h-[220px]"
            />

            <div className="absolute left-3 bottom-2.5 right-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={onOpenDocuments}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-300 hover:bg-hover transition-colors cursor-pointer"
                  title="Attach Document (PDF, TXT, MD, Code)"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <button
                  onClick={toggleVoiceDictation}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isListening
                      ? 'text-rose-400 bg-rose-950/60 ring-1 ring-rose-500 animate-pulse'
                      : 'text-slate-400 hover:text-violet-300 hover:bg-hover'
                  }`}
                  title={isListening ? 'Stop microphone dictation' : 'Speak message (Voice STT)'}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  onClick={onOpenVoice}
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface hover:bg-hover border border-edge text-emerald-300 hover:text-violet-300 text-[11px] font-bold transition-colors cursor-pointer"
                  title="Open J.A.R.V.I.S. Voice Chamber"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-ping" />
                  <span>Voice Room</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {input.length > 0 && (
                  <span className="text-[10px] font-mono text-slate-400">
                    {input.length} chars
                  </span>
                )}

                {isStreaming ? (
                  <button
                    onClick={onStopGeneration}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                    title="Stop response generation"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() && !attachedDocument}
                    className={`p-2 rounded-xl transition-all cursor-pointer ${
                      input.trim() || attachedDocument
                        ? 'bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white font-bold shadow-md'
                        : 'bg-surface text-slate-600 cursor-not-allowed border border-edge'
                    }`}
                    title="Send message (Enter)"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="text-center text-[10px] text-slate-500 flex items-center justify-center gap-2">
            <span className="text-violet-300/90 font-semibold">ELYA AI</span>
            <span>·</span>
            <span>Cute Elf Companion Platform</span>
            <span>·</span>
            <span>Ollama Local LLM + Cloud Hybrid</span>
          </div>
        </div>
      </div>
    </div>
  );
};
