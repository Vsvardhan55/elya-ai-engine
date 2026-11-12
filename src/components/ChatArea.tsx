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
  Sparkles,
  Cpu,
  FileText,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  BrainCircuit,
} from 'lucide-react';
import { Message, Conversation, AssistantMode, ModelInfo, DocumentItem } from '../types';
import { MarkdownView } from './MarkdownView';

interface ChatAreaProps {
  conversation: Conversation | null;
  messages: Message[];
  isStreaming: boolean;
  streamingContent: string;
  streamingNotice: string;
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
  onSendMessage,
  onStopGeneration,
  onRegenerate,
  onFeedback,
  activeMode,
  onSelectMode,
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

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const speechRecognitionRef = useRef<any>(null);

  const currentModelInfo = models.find(m => m.id === activeModel);

  // Auto-scroll on new messages or stream
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  // Adjust textarea height dynamically
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  // Initialize Web Speech API for voice dictation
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

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      speechRecognitionRef.current = recognition;
    }
  }, []);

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
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Text to Speech playback
  const handleSpeak = (messageId: string, text: string) => {
    if ('speechSynthesis' in window) {
      if (speakingMessageId === messageId) {
        window.speechSynthesis.cancel();
        setSpeakingMessageId(null);
        return;
      }

      window.speechSynthesis.cancel();
      // Clean markdown tags for natural speech
      const cleanText = text
        .replace(/```[\s\S]*?```/g, 'Code block omitted.')
        .replace(/[#*`_]/g, '');

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;

      // Select female or modern voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v => v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha'));
      if (preferred) utterance.voice = preferred;

      utterance.onend = () => setSpeakingMessageId(null);
      utterance.onerror = () => setSpeakingMessageId(null);

      setSpeakingMessageId(messageId);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Prompt Starter cards for empty conversation
  const starterPrompts = [
    {
      title: 'High-Performance Engine',
      prompt: 'Write an asynchronous, fault-tolerant worker queue in TypeScript with exponential backoff and typed error boundaries.',
      icon: <Code className="w-4 h-4 text-cyan-400" />,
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
      icon: <FileText className="w-4 h-4 text-amber-400" />,
      category: 'Document',
    },
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-[#080a10] relative overflow-hidden">
      {/* Background Cybernetic Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-cyan-900/10 via-indigo-950/5 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-6">
        {messages.length === 0 ? (
          <div className="max-w-3xl mx-auto py-8 space-y-8 animate-fadeIn">
            {/* Hero Welcome Card */}
            <div className="text-center space-y-3">
              <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-br from-cyan-950/80 to-neutral-900 border border-cyan-800/40 shadow-xl shadow-cyan-950/50 mb-2">
                <Sparkles className="w-8 h-8 text-cyan-400 animate-pulse-slow" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                ELYA AI
              </h1>
              <p className="text-neutral-400 text-sm max-w-xl mx-auto leading-relaxed">
                Personal intelligence platform powered by local <span className="text-cyan-300 font-medium">Ollama</span> models, seamless cloud acceleration, and voice interactivity.
              </p>

              {/* Engine Status Banner */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-900/80 border border-neutral-800 text-xs text-neutral-300">
                <span
                  className={`w-2 h-2 rounded-full ${
                    ollamaOnline ? 'bg-emerald-400 animate-ping' : 'bg-cyan-400'
                  }`}
                />
                <span className="font-mono">
                  Engine: <strong className="text-white">{currentModelInfo?.name || activeModel}</strong>
                </span>
                <span className="text-neutral-600">·</span>
                <span className="text-neutral-400 font-mono">
                  {ollamaOnline ? 'Local Ollama Active' : 'ELYA Cloud Fallback Enabled'}
                </span>
                <button
                  onClick={onOpenModelSettings}
                  className="text-cyan-400 hover:text-cyan-300 ml-1 underline cursor-pointer"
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
                  className="p-4 rounded-xl bg-neutral-900/70 hover:bg-neutral-850/90 border border-neutral-800/80 hover:border-cyan-700/50 text-left transition-all group shadow-sm hover:shadow-cyan-950/20 cursor-pointer"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="p-1.5 rounded-lg bg-neutral-800 group-hover:bg-neutral-750 transition-colors">
                      {starter.icon}
                    </div>
                    <span className="text-xs font-semibold text-neutral-200 group-hover:text-cyan-300 transition-colors">
                      {starter.title}
                    </span>
                    <span className="text-[10px] text-neutral-500 font-mono ml-auto">
                      {starter.category}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                    {starter.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((message) => {
              const isAssistant = message.role === 'assistant';
              const isSpeaking = speakingMessageId === message.id;

              return (
                <div
                  key={message.id}
                  className={`flex gap-3.5 group ${isAssistant ? 'items-start' : 'items-start justify-end'}`}
                >
                  {isAssistant && (
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-indigo-600 p-[1.5px] shrink-0 mt-0.5 shadow-md shadow-cyan-950/40">
                      <div className="w-full h-full bg-neutral-950 rounded-[7px] flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-cyan-400" />
                      </div>
                    </div>
                  )}

                  <div className={`space-y-2 max-w-[85%] ${isAssistant ? 'flex-1' : ''}`}>
                    {/* Message Bubble */}
                    <div
                      className={`p-4 rounded-2xl ${
                        isAssistant
                          ? 'bg-neutral-900/80 border border-neutral-800/80 text-neutral-100 shadow-sm'
                          : 'bg-gradient-to-r from-cyan-900/40 to-blue-900/40 border border-cyan-700/40 text-neutral-100 ml-auto'
                      }`}
                    >
                      {/* Thought process expander if present */}
                      {message.metadata?.thoughtProcess && (
                        <div className="mb-3 border-b border-neutral-800 pb-2">
                          <button
                            onClick={() =>
                              setExpandedThoughts(prev => ({
                                ...prev,
                                [message.id]: !prev[message.id],
                              }))
                            }
                            className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-cyan-400 transition-colors cursor-pointer"
                          >
                            <BrainCircuit className="w-3.5 h-3.5 text-cyan-400" />
                            <span className="font-mono">ELYA Reasoning Process</span>
                            {expandedThoughts[message.id] ? (
                              <ChevronDown className="w-3 h-3" />
                            ) : (
                              <ChevronRight className="w-3 h-3" />
                            )}
                          </button>
                          {expandedThoughts[message.id] && (
                            <div className="mt-2 p-2.5 rounded bg-neutral-950 text-xs font-mono text-neutral-400 whitespace-pre-wrap leading-relaxed">
                              {message.metadata.thoughtProcess}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Content */}
                      <MarkdownView content={message.content} />
                    </div>

                    {/* Metadata & Actions Toolbar */}
                    {isAssistant && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-neutral-500">
                        {/* Telemetry info */}
                        <div className="flex items-center gap-2 text-[11px] font-mono">
                          {message.metadata?.model && (
                            <span className="text-neutral-400 font-medium">{message.metadata.model}</span>
                          )}
                          {message.metadata?.tokensPerSecond && (
                            <>
                              <span className="text-neutral-700">·</span>
                              <span className="text-cyan-400/90">{message.metadata.tokensPerSecond} t/s</span>
                            </>
                          )}
                          {message.metadata?.inferenceTimeMs && (
                            <>
                              <span className="text-neutral-700">·</span>
                              <span>{(message.metadata.inferenceTimeMs / 1000).toFixed(2)}s</span>
                            </>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleCopyMessage(message.id, message.content)}
                            className="p-1.5 rounded hover:bg-neutral-850 hover:text-neutral-200 text-neutral-500 transition-colors cursor-pointer"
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
                            className={`p-1.5 rounded hover:bg-neutral-850 transition-colors cursor-pointer ${
                              isSpeaking ? 'text-cyan-400 bg-neutral-800' : 'text-neutral-500 hover:text-neutral-200'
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
                            className="p-1.5 rounded hover:bg-neutral-850 hover:text-neutral-200 text-neutral-500 transition-colors cursor-pointer"
                            title="Regenerate response"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onFeedback(message.id, 'like')}
                            className={`p-1.5 rounded hover:bg-neutral-850 transition-colors cursor-pointer ${
                              message.metadata?.feedback === 'like' ? 'text-emerald-400' : 'text-neutral-500 hover:text-neutral-200'
                            }`}
                            title="Good response"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onFeedback(message.id, 'dislike')}
                            className={`p-1.5 rounded hover:bg-neutral-850 transition-colors cursor-pointer ${
                              message.metadata?.feedback === 'dislike' ? 'text-rose-400' : 'text-neutral-500 hover:text-neutral-200'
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
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-indigo-600 p-[1.5px] shrink-0 mt-0.5 shadow-md shadow-cyan-950/40">
                  <div className="w-full h-full bg-neutral-950 rounded-[7px] flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-cyan-400 animate-spin-slow" />
                  </div>
                </div>
                <div className="flex-1 space-y-2">
                  <div className="p-4 rounded-2xl bg-neutral-900/80 border border-neutral-800/80 text-neutral-100 shadow-sm relative">
                    {streamingNotice && (
                      <div className="mb-2 text-xs font-mono text-cyan-400/90 flex items-center gap-1.5 bg-cyan-950/40 p-2 rounded border border-cyan-800/30">
                        <AlertCircle className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{streamingNotice}</span>
                      </div>
                    )}
                    <MarkdownView content={streamingContent || 'Thinking...'} />
                    {/* Blinking streaming cursor */}
                    <span className="inline-block w-2 h-4 ml-1 bg-cyan-400 animate-pulse align-middle" />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 font-mono px-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                    <span>Streaming inference from {currentModelInfo?.name || activeModel}...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Chat Input Floating Container */}
      <div className="p-4 md:px-8 border-t border-neutral-800/80 bg-neutral-950/90 backdrop-blur-md">
        <div className="max-w-3xl mx-auto space-y-2">
          {/* Active Attached Document Badge */}
          {attachedDocument && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyan-950/50 border border-cyan-800/50 text-cyan-300 text-xs w-fit">
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-medium truncate max-w-[200px]">{attachedDocument.name}</span>
              <span className="text-[10px] text-cyan-400/70 font-mono">({Math.ceil(attachedDocument.fileSize / 1024)} KB)</span>
              <button
                onClick={onRemoveAttachedDocument}
                className="text-neutral-400 hover:text-white ml-1 cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          {/* Input Box Card */}
          <div className="relative rounded-2xl bg-neutral-900/90 border border-neutral-800 focus-within:border-cyan-500/70 shadow-lg shadow-black/40 transition-all">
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
              className="w-full bg-transparent px-4 pt-3.5 pb-12 text-sm text-neutral-100 placeholder-neutral-500 resize-none focus:outline-none min-h-[54px] max-h-[220px]"
            />

            {/* Bottom Actions inside Input Box */}
            <div className="absolute left-3 bottom-2.5 right-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {/* Document Attachment Button */}
                <button
                  onClick={onOpenDocuments}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors cursor-pointer"
                  title="Attach Document (PDF, TXT, MD, Code)"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                {/* Voice Dictation (Web Speech Mic) */}
                <button
                  onClick={toggleVoiceDictation}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isListening
                      ? 'text-rose-400 bg-rose-950/60 ring-1 ring-rose-500 animate-pulse'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                  }`}
                  title={isListening ? 'Stop microphone dictation' : 'Speak message (Voice STT)'}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                {/* Full J.A.R.V.I.S. Voice Orb Modal */}
                <button
                  onClick={onOpenVoice}
                  className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg bg-neutral-800/80 hover:bg-neutral-800 text-cyan-300 text-[11px] font-medium transition-colors cursor-pointer"
                  title="Open J.A.R.V.I.S. Voice Chamber"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                  <span>Voice Room</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {/* Character/Token indicator */}
                {input.length > 0 && (
                  <span className="text-[10px] font-mono text-neutral-500">
                    {input.length} chars
                  </span>
                )}

                {/* Send or Stop Generation Button */}
                {isStreaming ? (
                  <button
                    onClick={onStopGeneration}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs shadow-md transition-all cursor-pointer"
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
                        ? 'bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-semibold shadow-md shadow-cyan-500/20'
                        : 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                    }`}
                    title="Send message (Enter)"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Privacy & Discretion Footnote */}
          <div className="text-center text-[10px] text-neutral-600 flex items-center justify-center gap-2">
            <span>ELYA AI is an independent, privacy-conscious platform.</span>
            <span>·</span>
            <span>Ollama Local LLM + Cloud Hybrid</span>
          </div>
        </div>
      </div>
    </div>
  );
};
