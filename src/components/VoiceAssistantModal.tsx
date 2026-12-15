import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, VolumeX, Send, ShieldAlert } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';
import {
  CosmicButton,
  CosmicInput,
  CosmicModal,
  CosmicSelect,
} from './cosmic';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendVoiceQuery: (query: string) => Promise<string>;
  defaultSpeechRate?: number;
}

const SOUND_WAVE_BARS = [0.45, 0.85, 0.65, 1.0, 0.72, 0.9, 0.5];

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  onSendVoiceQuery,
  defaultSpeechRate = 1.0,
}) => {
  const prefersReducedMotion = useReducedMotion();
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
      const fallback = 'ELYA is taking a little break. Please try again soon. 💜';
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

  const voiceExpression: ElyaExpression = isProcessing
    ? 'thinking'
    : micPermissionMsg
      ? 'surprised'
      : isSpeaking
        ? 'happy'
        : isListening
          ? 'excited'
          : 'waving';

  const waveActive = isListening || isSpeaking || isProcessing;

  return (
    <CosmicModal
      isOpen={isOpen}
      onClose={() => {
        stopVoice();
        onClose();
      }}
      title="Talk with ELYA"
      subtitle="Cosmic voice companion with live audio visualizer"
      icon={
        <ElyaMascot
          expression={voiceExpression}
          size={32}
          variant="badge"
          animated={false}
          priority
        />
      }
    >
      {/* Cosmic Audio Visualizer Stage */}
      <div className="w-full py-7 px-6 flex flex-col items-center justify-center cosmic-space-bg relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.16),transparent_65%)]"
        />

        <div className="relative w-48 h-48 flex items-center justify-center">
          {/* Cosmic Listening Rings */}
          {isListening && !prefersReducedMotion && (
            <>
              <motion.span
                aria-hidden="true"
                className="absolute inset-2 rounded-full border-2 border-[#22D3EE]"
                animate={{ scale: [0.95, 1.26], opacity: [0.85, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
              />
              <motion.span
                aria-hidden="true"
                className="absolute inset-5 rounded-full border-2 border-[#D946EF]"
                animate={{ scale: [0.95, 1.2], opacity: [0.85, 0] }}
                transition={{ duration: 1.4, delay: 0.45, repeat: Infinity, ease: 'easeOut' }}
              />
            </>
          )}

          {/* Speaking Animation Halo */}
          {isSpeaking && !prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              className="absolute inset-3 rounded-full bg-gradient-to-tr from-[#22D3EE]/45 via-[#8B5CF6]/40 to-[#D946EF]/45 blur-md"
              animate={{ scale: [0.92, 1.12, 0.96, 1.08, 0.92], opacity: [0.6, 0.95, 0.7, 0.9, 0.6] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}

          {/* Processing Orbital Halo */}
          {isProcessing && (
            <span
              aria-hidden="true"
              className="cosmic-holo-spin absolute inset-5 rounded-full border-2 border-dashed border-[#22D3EE]"
            />
          )}

          <button
            type="button"
            onClick={() => (isListening ? stopVoice() : startMicrophone())}
            title={isListening ? 'Stop listening' : 'Tap to speak'}
            className="relative z-10 rounded-full p-3 bg-[#17142D]/90 border border-[rgba(139,92,246,0.45)] shadow-[0_0_32px_rgba(34,211,238,0.28)] hover:scale-105 transition-transform cursor-pointer"
          >
            <ElyaMascot
              expression={voiceExpression}
              size={112}
              animated
              priority
            />
          </button>
        </div>

        {/* Cosmic Animated Sound-Wave Visualizer */}
        <div
          aria-hidden="true"
          className="mt-3 flex items-center justify-center gap-1.5 h-8"
        >
          {SOUND_WAVE_BARS.map((heightFactor, idx) => (
            <motion.span
              key={idx}
              className="w-1.5 rounded-full bg-gradient-to-t from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE]"
              animate={
                waveActive && !prefersReducedMotion
                  ? {
                      height: [8, Math.round(30 * heightFactor), 10, Math.round(24 * heightFactor), 8],
                      opacity: [0.65, 1, 0.75, 0.95, 0.65],
                    }
                  : { height: 8, opacity: 0.4 }
              }
              transition={
                waveActive && !prefersReducedMotion
                  ? {
                      duration: 0.9 + idx * 0.08,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: idx * 0.07,
                    }
                  : { duration: 0.2 }
              }
            />
          ))}
        </div>

        <div className="mt-2 text-center space-y-1 max-w-md relative z-10">
          <p className="text-sm font-extrabold text-[#F8FAFC]">
            {isProcessing
              ? 'ELYA is thinking...'
              : isSpeaking
                ? 'ELYA is speaking...'
                : isListening
                  ? 'Listening... speak naturally'
                  : 'Tap the orb or Start Mic to talk'}
          </p>

          {micPermissionMsg && (
            <p className="text-xs text-[#A5B4CC] flex items-center justify-center gap-1.5 pt-1">
              <ShieldAlert className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
              <span>{micPermissionMsg}</span>
            </p>
          )}
        </div>
      </div>

      {/* Transcript & Text Fallback */}
      <div className="w-full px-6 py-4 bg-[#0B1026]/90 border-t border-[rgba(139,92,246,0.24)] space-y-3">
        {(transcript || assistantReply) ? (
          <div className="max-h-36 overflow-y-auto space-y-2 text-xs">
            {transcript && (
              <div className="p-2.5 rounded-xl bg-[#17142D] border border-[rgba(139,92,246,0.28)] text-[#F8FAFC]">
                <span className="font-extrabold text-[#22D3EE] mr-1.5">You:</span>
                <span>{transcript}</span>
              </div>
            )}
            {assistantReply && (
              <div className="p-2.5 rounded-xl bg-[#17142D] border border-[rgba(139,92,246,0.28)] text-[#F8FAFC]">
                <span className="font-extrabold text-[#D946EF] mr-1.5">ELYA:</span>
                <span>{assistantReply}</span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-center text-xs text-[#A5B4CC]">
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
          <CosmicInput
            type="text"
            value={manualQuery}
            onChange={e => setManualQuery(e.target.value)}
            placeholder="Type a message to ELYA..."
            wrapperClassName="flex-1"
            className="py-2 text-xs rounded-xl"
          />
          <CosmicButton
            type="submit"
            variant="primary"
            size="sm"
            disabled={!manualQuery.trim() || isProcessing}
            aria-label="Send voice prompt"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </CosmicButton>
        </form>
      </div>

      {/* Bottom Cosmic Audio Controls */}
      <div className="w-full px-6 py-4 border-t border-[rgba(139,92,246,0.24)] bg-[#110F27] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CosmicButton
            type="button"
            variant={isListening ? 'danger' : 'primary'}
            size="sm"
            onClick={() => (isListening ? stopVoice() : startMicrophone())}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{isListening ? 'Stop Listening' : 'Start Mic'}</span>
          </CosmicButton>

          <button
            type="button"
            onClick={() => {
              if ('speechSynthesis' in window) window.speechSynthesis.cancel();
              setIsSpeaking(false);
            }}
            className="p-2 rounded-xl bg-[#17142D] hover:bg-[#231E46] border border-[rgba(139,92,246,0.28)] text-[#A5B4CC] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            title="Stop voice playback"
            aria-label="Stop voice playback"
          >
            <VolumeX className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#A5B4CC]">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold">Voice speed:</span>
            <CosmicSelect
              value={speechRate}
              onChange={e => setSpeechRate(parseFloat(e.target.value))}
              className="px-2 py-1"
            >
              <option value="0.9">0.9x</option>
              <option value="1.0">1.0x</option>
              <option value="1.1">1.1x</option>
              <option value="1.25">1.25x</option>
            </CosmicSelect>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoListen}
              onChange={e => setAutoListen(e.target.checked)}
              className="rounded border-[rgba(139,92,246,0.4)] accent-[#22D3EE]"
            />
            <span className="font-semibold text-[#F8FAFC]">Keep listening</span>
          </label>
        </div>
      </div>
    </CosmicModal>
  );
};
