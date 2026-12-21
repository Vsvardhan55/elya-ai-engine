import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Badge, Button, Card, Input, Select } from '../ui';

interface VoiceTurn {
  id: string;
  query: string;
  reply: string;
  timestamp: string;
}

interface VoiceStudioViewProps {
  onSendVoiceQuery: (query: string) => Promise<string>;
  defaultSpeechRate?: number;
  onSaveSpeechRate?: (rate: number) => void;
}

export const VoiceStudioView: React.FC<VoiceStudioViewProps> = ({
  onSendVoiceQuery,
  defaultSpeechRate = 1.0,
  onSaveSpeechRate,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [turns, setTurns] = useState<VoiceTurn[]>([]);
  const [micMessage, setMicMessage] = useState('');
  const [speechRate, setSpeechRate] = useState(defaultSpeechRate);
  const [speechPitch, setSpeechPitch] = useState(1.0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(true);

  const recognitionRef = useRef<any>(null);
  const isProcessingRef = useRef(false);
  const selectedVoiceRef = useRef('');

  useEffect(() => {
    setSpeechRate(defaultSpeechRate);
  }, [defaultSpeechRate]);

  useEffect(() => {
    selectedVoiceRef.current = selectedVoiceUri;
  }, [selectedVoiceUri]);

  useEffect(() => {
    isProcessingRef.current = isProcessing;
  }, [isProcessing]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
      if (available.length > 0 && !selectedVoiceRef.current) {
        const preferred =
          available.find(v => v.lang.startsWith('en') && v.localService) ||
          available.find(v => v.lang.startsWith('en')) ||
          available[0];
        if (preferred) setSelectedVoiceUri(preferred.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMicMessage(
        'Speech recognition is not supported in this browser. You can still type below and hear ELYA speak responses.'
      );
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      let current = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        current += event.results[i][0].transcript;
      }
      setTranscript(current);
      const last = event.results[event.results.length - 1];
      if (last?.isFinal && current.trim().length > 1) {
        void submitQuery(current.trim());
      }
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
        setMicMessage('Microphone permission was denied. Allow access in your browser or use text input below.');
      } else if (event?.error === 'no-speech') {
        setMicMessage('No speech detected. Tap Start Recording to try again.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const clean = text.replace(/```[\s\S]*?```/g, 'Code block omitted.').replace(/[#*`_]/g, '');
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = speechRate;
    utterance.pitch = speechPitch;
    if (selectedVoiceRef.current) {
      const chosen = voices.find(v => v.voiceURI === selectedVoiceRef.current);
      if (chosen) utterance.voice = chosen;
    }
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const startRecording = async () => {
    setMicMessage('');
    if (!recognitionRef.current) {
      setMicMessage('Browser speech recognition is unavailable here. Please type below.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicMessage('Microphone access is unavailable in this browser context. Please type below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
      setTranscript('');
      recognitionRef.current.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setMicMessage('Microphone permission is needed to record. Allow mic access or type below.');
    }
  };

  const stopRecording = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    setIsListening(false);
  };

  const submitQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isProcessingRef.current) return;
    stopRecording();
    setIsProcessing(true);
    try {
      const reply = await onSendVoiceQuery(trimmed);
      const turn: VoiceTurn = {
        id: `vt_${Date.now()}`,
        query: trimmed,
        reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setTurns(prev => [turn, ...prev]);
      if (autoSpeak) speakText(reply);
    } finally {
      setIsProcessing(false);
    }
  };

  const statusLabel = isListening
    ? 'Listening'
    : isProcessing
      ? 'Thinking'
      : isSpeaking
        ? 'Speaking'
        : 'Ready';

  const latestTurn = turns[0];

  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto space-y-6 animate-fadeIn">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-[#FFFFFF]">Voice Studio</h2>
            <p className="text-sm text-[#B8C6D9]">
              Speak naturally with ELYA, review live transcripts, and customize speech playback.
            </p>
          </div>
          <Badge variant={isListening ? 'cyan' : isSpeaking ? 'success' : 'neutral'}>
            {statusLabel}
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Recording Studio & Transcript */}
          <div className="lg:col-span-8 space-y-5">
            <Card className="p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
              <button
                type="button"
                onClick={isListening ? stopRecording : startRecording}
                disabled={isProcessing}
                aria-label={isListening ? 'Stop recording' : 'Start recording'}
                className={`w-24 h-24 rounded-full flex items-center justify-center transition-all cursor-pointer border-2 disabled:opacity-50 ${
                  isListening
                    ? 'bg-[#08C7D6] border-[#9EF4FB] text-[#02023E] shadow-[0_0_32px_rgba(8,199,214,0.45)]'
                    : 'bg-[#0A1233] hover:bg-[#17264D] border-[rgba(8,199,214,0.4)] text-[#08C7D6]'
                }`}
              >
                {isListening ? <MicOff className="w-9 h-9" /> : <Mic className="w-9 h-9" />}
              </button>

              <div className="space-y-1 max-w-md">
                <p className="text-base font-semibold text-[#FFFFFF]">
                  {isListening
                    ? 'Listening to your voice...'
                    : isProcessing
                      ? 'Generating response...'
                      : isSpeaking
                        ? 'Playing ELYA response...'
                        : 'Tap the microphone to begin'}
                </p>
                <p className="text-xs text-[#B8C6D9]">
                  {transcript
                    ? `"${transcript}"`
                    : 'Your live speech transcript will appear here as you speak.'}
                </p>
              </div>

              {micMessage && (
                <div className="flex items-start gap-2 text-left max-w-lg px-3.5 py-2.5 rounded-xl bg-[#0A1233] border border-[rgba(8,199,214,0.22)] text-xs text-[#B8C6D9]">
                  <ShieldAlert className="w-4 h-4 text-[#08C7D6] shrink-0 mt-0.5" />
                  <span>{micMessage}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant={isListening ? 'danger' : 'primary'}
                  size="sm"
                  disabled={isProcessing}
                  onClick={isListening ? stopRecording : startRecording}
                >
                  {isListening ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{isListening ? 'Stop Recording' : 'Start Recording'}</span>
                </Button>

                {isSpeaking ? (
                  <Button variant="secondary" size="sm" onClick={stopSpeaking}>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Stop Playback</span>
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!latestTurn}
                    onClick={() => latestTurn && speakText(latestTurn.reply)}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay Last</span>
                  </Button>
                )}
              </div>

              {/* Manual Text-to-Voice Fallback */}
              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (!manualInput.trim()) return;
                  const value = manualInput;
                  setManualInput('');
                  void submitQuery(value);
                }}
                className="w-full max-w-lg flex items-center gap-2 pt-2 border-t border-[rgba(184,198,217,0.12)]"
              >
                <Input
                  type="text"
                  value={manualInput}
                  onChange={e => setManualInput(e.target.value)}
                  placeholder="Or type a message to hear ELYA respond..."
                  wrapperClassName="flex-1"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!manualInput.trim() || isProcessing}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Ask</span>
                </Button>
              </form>
            </Card>

            {/* Session Log */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#FFFFFF]">
                  Session transcript ({turns.length})
                </h3>
                {turns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTurns([])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#7F93B0] hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear session</span>
                  </button>
                )}
              </div>

              {turns.length === 0 ? (
                <Card className="p-6 text-center text-xs text-[#B8C6D9]">
                  Record a prompt or type above to start a voice session.
                </Card>
              ) : (
                <div className="space-y-3">
                  {turns.map(turn => (
                    <Card key={turn.id} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#7F93B0]">
                        <span className="font-semibold text-[#9EF4FB]">You</span>
                        <span className="tabular-nums">{turn.timestamp}</span>
                      </div>
                      <p className="text-sm text-[#FFFFFF]">{turn.query}</p>
                      <div className="pt-2 border-t border-[rgba(184,198,217,0.10)] space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#08C7D6]">ELYA</span>
                          <button
                            type="button"
                            onClick={() => speakText(turn.reply)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#B8C6D9] hover:text-[#FFFFFF] cursor-pointer"
                          >
                            <Play className="w-3 h-3" />
                            <span>Play</span>
                          </button>
                        </div>
                        <p className="text-sm text-[#B8C6D9] leading-relaxed whitespace-pre-wrap">
                          {turn.reply}
                        </p>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Voice Settings */}
          <Card className="lg:col-span-4 p-5 space-y-5">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[#08C7D6]" />
              <h3 className="text-sm font-semibold text-[#FFFFFF]">Speech Settings</h3>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="voice-selector" className="block text-xs font-medium text-[#B8C6D9]">
                Output voice
              </label>
              <Select
                id="voice-selector"
                value={selectedVoiceUri}
                onChange={e => setSelectedVoiceUri(e.target.value)}
                className="w-full"
              >
                {voices.length === 0 ? (
                  <option value="">System default voice</option>
                ) : (
                  voices.map(v => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </Select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#B8C6D9]">Speech rate</span>
                <span className="font-mono text-[#FFFFFF] tabular-nums">{speechRate.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.75"
                max="1.5"
                step="0.05"
                value={speechRate}
                onChange={e => {
                  const next = parseFloat(e.target.value);
                  setSpeechRate(next);
                  onSaveSpeechRate?.(next);
                }}
                className="w-full accent-[#08C7D6] cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#B8C6D9]">Pitch</span>
                <span className="font-mono text-[#FFFFFF] tabular-nums">{speechPitch.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.75"
                max="1.35"
                step="0.05"
                value={speechPitch}
                onChange={e => setSpeechPitch(parseFloat(e.target.value))}
                className="w-full accent-[#08C7D6] cursor-pointer"
              />
            </div>

            <label className="flex items-center justify-between gap-2 text-xs text-[#FFFFFF] pt-2 border-t border-[rgba(184,198,217,0.12)] cursor-pointer">
              <span>Auto-play replies</span>
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={e => setAutoSpeak(e.target.checked)}
                className="accent-[#08C7D6] w-4 h-4 cursor-pointer"
              />
            </label>

            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => speakText('Hello! This is a preview of your selected ELYA AI voice.')}
            >
              <Play className="w-3.5 h-3.5 text-[#08C7D6]" />
              <span>Test Selected Voice</span>
            </Button>
          </Card>
        </div>
      </div>
    </main>
  );
};
