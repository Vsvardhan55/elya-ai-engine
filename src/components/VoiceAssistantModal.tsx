import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, VolumeX, X, Send, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendVoiceQuery: (query: string) => Promise<string>;
  defaultSpeechRate?: number;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  onSendVoiceQuery,
  defaultSpeechRate = 1.0,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [assistantReply, setAssistantReply] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState(defaultSpeechRate);
  const [autoListen, setAutoListen] = useState(true);
  const [micPermissionMsg, setMicPermissionMsg] = useState('');
  const [manualQuery, setManualQuery] = useState('');

  useEffect(() => {
    setSpeechRate(defaultSpeechRate);
  }, [defaultSpeechRate]);

  const recognitionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const isListeningRef = useRef(isListening);
  const isSpeakingRef = useRef(isSpeaking);
  const isProcessingRef = useRef(isProcessing);
  const autoListenRef = useRef(autoListen);
  const isOpenRef = useRef(isOpen);

  useEffect(() => { isListeningRef.current = isListening; }, [isListening]);
  useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);
  useEffect(() => { isProcessingRef.current = isProcessing; }, [isProcessing]);
  useEffect(() => { autoListenRef.current = autoListen; }, [autoListen]);
  useEffect(() => { isOpenRef.current = isOpen; }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      stopVoice();
      setMicPermissionMsg('');
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);

        const lastResult = event.results[event.results.length - 1];
        if (lastResult?.isFinal && currentTranscript.trim().length > 1) {
          handleVoiceQuery(currentTranscript.trim());
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
          setMicPermissionMsg('Microphone permission was denied. Allow mic access in your browser or type below.');
        } else if (event?.error === 'no-speech') {
          setMicPermissionMsg('No speech detected. Tap the microphone to try again or type below.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setMicPermissionMsg('Voice dictation is not supported in this browser. You can still type below and hear ELYA speak back.');
    }

    return () => {
      stopVoice();
    };
  }, [isOpen]);

  const startMicrophone = async () => {
    setMicPermissionMsg('');

    if (!recognitionRef.current) {
      setMicPermissionMsg('Browser speech recognition is unavailable here. Please type your message below.');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicPermissionMsg('Microphone access is unavailable in this browser context. You can type below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isOpenRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      // Stop probe stream immediately so browser SpeechRecognition can capture mic cleanly
      stream.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;

      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    } catch {
      setIsListening(false);
      setMicPermissionMsg('Microphone permission is needed to listen. You can allow mic access or type below.');
    }
  };

  const stopVoice = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsListening(false);
    setIsSpeaking(false);
    setIsProcessing(false);
  };

  const handleVoiceQuery = async (queryText: string) => {
    if (!queryText.trim() || isProcessingRef.current) return;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
    }
    setIsListening(false);
    setIsProcessing(true);
    setAssistantReply('');

    try {
      const reply = await onSendVoiceQuery(queryText);
      setAssistantReply(reply);
      speakReply(reply);
    } catch {
      const fallback = 'ELYA is temporarily unavailable. Please try again.';
      setAssistantReply(fallback);
      speakReply(fallback);
    } finally {
      setIsProcessing(false);
    }
  };

  const speakReply = (text: string) => {
    if (!('speechSynthesis' in window)) {
      if (autoListenRef.current && recognitionRef.current) startMicrophone();
      return;
    }

    window.speechSynthesis.cancel();
    const clean = text
      .replace(/```[\s\S]*?```/g, 'Code block omitted.')
      .replace(/[#*`_]/g, '');

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = speechRate;
    utterance.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(
      v => v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')
    );
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      if (autoListenRef.current && isOpenRef.current && recognitionRef.current) {
        startMicrophone();
      }
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  if (!isOpen) return null;

  const voiceExpression: ElyaExpression = isProcessing
    ? 'thinking'
    : micPermissionMsg
      ? 'surprised'
      : isSpeaking
        ? 'happy'
        : isListening
          ? 'excited'
          : 'waving';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#40334F]/40 dark:bg-black/75 backdrop-blur-md animate-fadeIn select-none">
      <div className="relative w-full max-w-xl bg-surface border border-edge rounded-3xl shadow-2xl overflow-hidden flex flex-col items-center">
        {/* Header */}
        <div className="w-full flex items-center justify-between px-6 py-4 border-b border-edge">
          <div className="flex items-center gap-2.5">
            <ElyaMascot
              expression={voiceExpression}
              size={30}
              variant="badge"
              animated={false}
              priority
            />
            <span className="font-extrabold text-sm text-ink">
              Talk with ELYA
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              stopVoice();
              onClose();
            }}
            aria-label="Close voice assistant"
            className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Listening & Speaking Animation Stage */}
        <div className="w-full py-8 px-6 flex flex-col items-center justify-center lavender-backdrop">
          <div className="relative w-48 h-48 flex items-center justify-center">
            {/* Listening Animation Rings */}
            {isListening && (
              <>
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-3 rounded-full border-2 border-[#B8A1E3]"
                  animate={{ scale: [0.95, 1.25], opacity: [0.75, 0] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                />
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-6 rounded-full border-2 border-[#F6C6D8]"
                  animate={{ scale: [0.95, 1.2], opacity: [0.8, 0] }}
                  transition={{ duration: 1.4, delay: 0.45, repeat: Infinity, ease: 'easeOut' }}
                />
              </>
            )}

            {/* Speaking Animation Halo */}
            {isSpeaking && (
              <motion.span
                aria-hidden="true"
                className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#B8A1E3]/40 via-[#F6C6D8]/35 to-[#B9DDF5]/45 blur-md"
                animate={{ scale: [0.92, 1.12, 0.96, 1.08, 0.92], opacity: [0.6, 0.95, 0.7, 0.9, 0.6] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}

            {/* Thinking Gentle Halo */}
            {isProcessing && (
              <motion.span
                aria-hidden="true"
                className="absolute inset-6 rounded-full border-2 border-dashed border-[#B9DDF5]"
                animate={{ rotate: 360 }}
                transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
              />
            )}

            <button
              type="button"
              onClick={() => (isListening ? stopVoice() : startMicrophone())}
              title={isListening ? 'Stop listening' : 'Tap to speak'}
              className="relative z-10 rounded-full p-3 bg-surface/85 border border-edge shadow-lg hover:scale-105 transition-transform cursor-pointer"
            >
              <ElyaMascot
                expression={voiceExpression}
                size={112}
                animated
                priority
              />
            </button>
          </div>

          <div className="mt-3 text-center space-y-1 max-w-md">
            <p className="text-sm font-bold text-ink">
              {isProcessing
                ? 'ELYA is thinking...'
                : isSpeaking
                  ? 'ELYA is speaking...'
                  : isListening
                    ? 'Listening... speak naturally'
                    : 'Tap the avatar or Start Mic to talk'}
            </p>

            {micPermissionMsg && (
              <p className="text-xs text-ink-muted flex items-center justify-center gap-1.5 pt-1">
                <ShieldAlert className="w-3.5 h-3.5 text-cta shrink-0" />
                <span>{micPermissionMsg}</span>
              </p>
            )}
          </div>
        </div>

        {/* Transcript & Text Fallback */}
        <div className="w-full px-6 py-4 bg-elevated/80 border-t border-edge space-y-3">
          {(transcript || assistantReply) ? (
            <div className="max-h-36 overflow-y-auto space-y-2 text-xs">
              {transcript && (
                <div className="p-2.5 rounded-xl bg-surface border border-edge text-ink">
                  <span className="font-extrabold text-cta mr-1.5">You:</span>
                  <span>{transcript}</span>
                </div>
              )}
              {assistantReply && (
                <div className="p-2.5 rounded-xl bg-surface border border-edge text-ink">
                  <span className="font-extrabold text-cta mr-1.5">ELYA:</span>
                  <span>{assistantReply}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-center text-xs text-ink-muted">
              Speak into your microphone or type a message below as a text fallback.
            </p>
          )}

          <form
            onSubmit={e => {
              e.preventDefault();
              if (!manualQuery.trim() || isProcessing) return;
              const q = manualQuery.trim();
              setTranscript(q);
              setManualQuery('');
              handleVoiceQuery(q);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={manualQuery}
              onChange={e => setManualQuery(e.target.value)}
              placeholder="Type a message to ELYA..."
              className="flex-1 bg-surface border border-edge rounded-xl px-3.5 py-2 text-xs text-ink placeholder-ink-muted focus:outline-none focus:border-cta"
            />
            <button
              type="submit"
              disabled={!manualQuery.trim() || isProcessing}
              aria-label="Send voice prompt"
              className="px-3.5 py-2 rounded-xl bg-cta hover:bg-cta-hover text-white text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>

        {/* Bottom Controls */}
        <div className="w-full px-6 py-4 border-t border-edge bg-surface flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (isListening ? stopVoice() : startMicrophone())}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-gradient-to-r from-[#B8A1E3] via-[#D8B4E2] to-[#F6C6D8] hover:brightness-95 text-[#40334F]'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{isListening ? 'Stop Listening' : 'Start Mic'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                setIsSpeaking(false);
              }}
              className="p-2 rounded-xl bg-elevated hover:bg-hover border border-edge text-ink-muted hover:text-ink transition-colors cursor-pointer"
              title="Stop voice playback"
              aria-label="Stop voice playback"
            >
              <VolumeX className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs text-ink-muted">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold">Voice speed:</span>
              <select
                value={speechRate}
                onChange={e => setSpeechRate(parseFloat(e.target.value))}
                className="bg-elevated border border-edge rounded-lg px-2 py-1 text-ink text-xs focus:outline-none focus:border-cta"
              >
                <option value="0.9">0.9x</option>
                <option value="1.0">1.0x</option>
                <option value="1.1">1.1x</option>
                <option value="1.25">1.25x</option>
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoListen}
                onChange={e => setAutoListen(e.target.checked)}
                className="rounded border-edge accent-cta"
              />
              <span className="font-semibold text-ink">Keep listening</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
