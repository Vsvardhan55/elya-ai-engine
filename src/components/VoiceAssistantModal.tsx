import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  VolumeX,
  X,
  Send,
} from 'lucide-react';
import { ElyaMascot, ElyaExpression } from './ElyaMascot';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendVoiceQuery: (query: string) => Promise<string>;
  activeModel: string;
}

const TRI_RADAR_COLORS = ['#60a5fa', '#34d399', '#a78bfa'];

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  onSendVoiceQuery,
  activeModel,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [assistantReply, setAssistantReply] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [wakeWordDetected, setWakeWordDetected] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.05);
  const [autoListen, setAutoListen] = useState(true);
  const [micError, setMicError] = useState('');
  const [manualQuery, setManualQuery] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Refs to prevent stale closures in speech callbacks & animation loop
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
      setMicError('');
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0].transcript;
          currentTranscript += text;

          if (text.toLowerCase().includes('hey elya') || text.toLowerCase().includes('elya')) {
            setWakeWordDetected(true);
            setTimeout(() => setWakeWordDetected(false), 3000);
          }
        }

        setTranscript(currentTranscript);

        const isFinal = event.results[event.results.length - 1].isFinal;
        if (isFinal && currentTranscript.trim().length > 3) {
          handleVoiceQuery(currentTranscript.trim());
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        if (isListeningRef.current && autoListenRef.current && !isSpeakingRef.current && !isProcessingRef.current) {
          try {
            recognition.start();
          } catch {
            setIsListening(false);
          }
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = recognition;
    }

    startMicrophone();

    return () => {
      stopVoice();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angle = 0;
    const renderVisualizer = () => {
      animFrameRef.current = requestAnimationFrame(renderVisualizer);

      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      let freqArray = new Uint8Array(64);
      if (analyserRef.current && isListeningRef.current) {
        analyserRef.current.getByteFrequencyData(freqArray);
      } else if (isSpeakingRef.current) {
        freqArray = new Uint8Array(64).map(() => Math.floor(60 + Math.random() * 120));
      }

      angle += 0.02;
      const baseRadius = 85;

      // Outer halo
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius + 45, 0, Math.PI * 2);
      ctx.strokeStyle = isListeningRef.current
        ? 'rgba(52, 211, 153, 0.35)'
        : isSpeakingRef.current
        ? 'rgba(167, 139, 250, 0.35)'
        : 'rgba(96, 165, 250, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Rotating tri-color radar arcs (Blue, Green, Violet)
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const start = angle * (i + 1) + (i * Math.PI) / 1.5;
        ctx.arc(centerX, centerY, baseRadius + 25 + i * 12, start, start + 0.85);
        ctx.strokeStyle = TRI_RADAR_COLORS[i];
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Reactive waveform spikes
      const numPoints = 48;
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const theta = (i / numPoints) * Math.PI * 2;
        const freqIndex = i % freqArray.length;
        const amplitude = (freqArray[freqIndex] / 255) * 45;
        const r = baseRadius + amplitude;
        const x = centerX + Math.cos(theta) * r;
        const y = centerY + Math.sin(theta) * r;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      const grad = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, baseRadius + 35);
      if (isListeningRef.current) {
        grad.addColorStop(0, 'rgba(52, 211, 153, 0.80)');
        grad.addColorStop(0.55, 'rgba(59, 130, 246, 0.45)');
        grad.addColorStop(1, 'rgba(167, 139, 250, 0.14)');
      } else if (isSpeakingRef.current) {
        grad.addColorStop(0, 'rgba(167, 139, 250, 0.80)');
        grad.addColorStop(0.55, 'rgba(16, 185, 129, 0.45)');
        grad.addColorStop(1, 'rgba(37, 99, 235, 0.12)');
      } else {
        grad.addColorStop(0, 'rgba(37, 99, 235, 0.50)');
        grad.addColorStop(0.6, 'rgba(16, 185, 129, 0.25)');
        grad.addColorStop(1, 'rgba(10, 20, 36, 0.1)');
      }

      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = isListeningRef.current ? '#34d399' : isSpeakingRef.current ? '#a78bfa' : '#60a5fa';
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    renderVisualizer();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen]);

  const startMicrophone = async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setIsListening(false);
      setMicError('Microphone API unavailable in this browser context. You can type below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isOpenRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      mediaStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch {
          // Recognition may already be started
        }
        setIsListening(true);
      } else {
        setIsListening(false);
        setMicError('Speech recognition is not supported in this browser. You can type below.');
      }
    } catch {
      setIsListening(false);
      setMicError('Microphone access was denied or unavailable. Use the text prompt below.');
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
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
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
      const fallback = 'I experienced a connection interruption. Please try speaking again.';
      setAssistantReply(fallback);
      speakReply(fallback);
    } finally {
      setIsProcessing(false);
    }
  };

  const speakReply = (text: string) => {
    if (!('speechSynthesis' in window)) {
      if (autoListenRef.current) startMicrophone();
      return;
    }

    window.speechSynthesis.cancel();
    const clean = text
      .replace(/```[\s\S]*?```/g, 'Code block omitted.')
      .replace(/[#*`_]/g, '');

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = speechRate;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(
      v => v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')
    );
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      if (autoListenRef.current) startMicrophone();
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      if (autoListenRef.current) startMicrophone();
    };

    window.speechSynthesis.speak(utterance);
  };

  if (!isOpen) return null;

  const voiceExpression: ElyaExpression = isProcessing
    ? 'thinking'
    : wakeWordDetected
      ? 'surprised'
      : micError
        ? 'crying'
        : isSpeaking
          ? 'happy'
          : isListening
            ? 'excited'
            : 'waving';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl animate-fadeIn select-none">
      <div className="relative w-full max-w-2xl bg-surface border border-edge rounded-3xl shadow-2xl overflow-hidden flex flex-col items-center">
        {/* Top Header Bar */}
        <div className="w-full flex items-center justify-between p-4 px-6 border-b border-edge">
          <div className="flex items-center gap-2.5">
            <ElyaMascot
              expression={voiceExpression}
              size={28}
              variant="badge"
              animated={false}
              priority
            />
            <span className="font-extrabold text-sm tracking-wider text-slate-100 font-mono">
              ELYA VOICE ENGINE
            </span>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/35 text-violet-300 font-bold">
              J.A.R.V.I.S. Mode
            </span>
          </div>

          <button
            onClick={() => {
              stopVoice();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-hover transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Audio Wave Orb Chamber */}
        <div className="relative w-full py-8 flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={380}
              height={280}
              className="w-[380px] h-[280px] cursor-pointer"
              onClick={() => (isListening ? stopVoice() : startMicrophone())}
              title="Click orb to toggle microphone"
            />
            <div className="pointer-events-none absolute flex items-center justify-center">
              <ElyaMascot
                expression={voiceExpression}
                size={104}
                animated
                priority
              />
            </div>
          </div>

          {wakeWordDetected && (
            <div className="absolute top-6 px-4 py-1.5 rounded-full bg-violet-500/15 border border-violet-400/45 text-violet-300 text-xs font-mono font-bold animate-bounce shadow-lg">
              ✨ Wake Word Detected: &quot;Hey Elya&quot;
            </div>
          )}

          <div className="mt-2 text-center space-y-1">
            <p className="text-xs font-mono font-semibold text-slate-400">
              {isProcessing ? (
                <span className="text-blue-300 animate-pulse">Consulting {activeModel}...</span>
              ) : isSpeaking ? (
                <span className="text-violet-300 animate-pulse">ELYA is speaking...</span>
              ) : isListening ? (
                <span className="text-emerald-400">Listening to voice... (Say &quot;Hey Elya&quot;)</span>
              ) : micError ? (
                <span className="text-violet-300">{micError}</span>
              ) : (
                <span className="text-slate-500">Microphone standby</span>
              )}
            </p>
          </div>
        </div>

        {/* Live Conversation Transcript Ticker */}
        <div className="w-full px-6 py-4 bg-elevated/80 border-t border-edge min-h-[110px] max-h-[180px] overflow-y-auto space-y-2 text-xs">
          {transcript && (
            <div className="flex items-start gap-2 text-slate-200 font-sans">
              <span className="text-blue-300 font-mono font-bold text-[11px] shrink-0">YOU:</span>
              <p className="leading-relaxed">&ldquo;{transcript}&rdquo;</p>
            </div>
          )}

          {assistantReply && (
            <div className="flex items-start gap-2 text-slate-100 font-sans">
              <span className="text-violet-300 font-mono font-bold text-[11px] shrink-0">ELYA:</span>
              <p className="leading-relaxed">{assistantReply}</p>
            </div>
          )}

          {!transcript && !assistantReply && (
            <div className="text-center text-slate-400 py-2 text-xs italic">
              Speak naturally into your microphone or type a voice command below.
            </div>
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
            className="flex items-center gap-2 pt-1"
          >
            <input
              type="text"
              value={manualQuery}
              onChange={e => setManualQuery(e.target.value)}
              placeholder="Or type a prompt for ELYA Voice..."
              className="flex-1 bg-canvas border border-edge rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-400"
            />
            <button
              type="submit"
              disabled={!manualQuery.trim() || isProcessing}
              className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-emerald-500 text-white text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Bottom Interactive Controls */}
        <div className="w-full p-4 px-6 border-t border-edge bg-surface flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => (isListening ? stopVoice() : startMicrophone())}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-lg ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{isListening ? 'Mute Mic' : 'Start Mic'}</span>
            </button>

            <button
              onClick={() => {
                if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                setIsSpeaking(false);
              }}
              className="p-2 rounded-xl bg-elevated hover:bg-hover border border-edge text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Stop current speech synthesis"
            >
              <VolumeX className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-300">
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <span>Speed:</span>
              <select
                value={speechRate}
                onChange={e => setSpeechRate(parseFloat(e.target.value))}
                className="bg-elevated border border-edge rounded px-1.5 py-0.5 text-slate-100 focus:outline-none"
              >
                <option value="0.85">0.85x</option>
                <option value="1.0">1.0x</option>
                <option value="1.05">1.05x (Optimal)</option>
                <option value="1.2">1.2x</option>
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoListen}
                onChange={e => setAutoListen(e.target.checked)}
                className="rounded border-edge bg-elevated accent-emerald-400"
              />
              <span className="text-[11px] font-semibold">Continuous Loop</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
