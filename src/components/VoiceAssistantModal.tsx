import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Sliders,
  Sparkles,
  Play,
  RotateCcw,
  Headphones,
  Radio,
  Activity,
} from 'lucide-react';
import { api } from '../services/api';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendVoiceQuery: (query: string) => Promise<string>;
  activeModel: string;
}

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
  const [speechPitch, setSpeechPitch] = useState(1.0);
  const [autoListen, setAutoListen] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    if (!isOpen) {
      stopVoice();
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

          // Wake word detection: "Hey Elya"
          if (text.toLowerCase().includes('hey elya') || text.toLowerCase().includes('elya')) {
            setWakeWordDetected(true);
            setTimeout(() => setWakeWordDetected(false), 3000);
          }
        }

        setTranscript(currentTranscript);

        // If sentence completed (isFinal)
        const isFinal = event.results[event.results.length - 1].isFinal;
        if (isFinal && currentTranscript.trim().length > 3) {
          handleVoiceQuery(currentTranscript.trim());
        }
      };

      recognition.onerror = (e: any) => {
        console.warn('[Voice STT Error]', e);
        setIsListening(false);
      };

      recognition.onend = () => {
        if (isListening && autoListen && !isSpeaking && !isProcessing) {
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

  // Audio Visualizer Canvas Loop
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

      // Get frequency data from mic if available
      let freqArray = new Uint8Array(64);
      if (analyserRef.current && isListening) {
        analyserRef.current.getByteFrequencyData(freqArray);
      } else if (isSpeaking) {
        // Simulated speech animation
        freqArray = new Uint8Array(64).map(() => Math.floor(60 + Math.random() * 120));
      }

      angle += 0.02;
      const baseRadius = 85;

      // Outer cybernetic halo
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius + 45, 0, Math.PI * 2);
      ctx.strokeStyle = isListening
        ? 'rgba(6, 182, 212, 0.25)'
        : isSpeaking
        ? 'rgba(99, 102, 241, 0.25)'
        : 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Rotating radar arcs
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const start = angle * (i + 1) + (i * Math.PI) / 1.5;
        ctx.arc(centerX, centerY, baseRadius + 25 + i * 12, start, start + 0.8);
        ctx.strokeStyle = isListening ? 'rgba(34, 211, 238, 0.6)' : 'rgba(129, 140, 248, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Reactive waveform core spikes
      const numPoints = 48;
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const theta = (i / numPoints) * Math.PI * 2;
        const freqIndex = i % freqArray.length;
        const amplitude = (freqArray[freqIndex] / 255) * 45;
        const r = baseRadius + amplitude;
        const x = centerX + Math.cos(theta) * r;
        const y = centerY + Math.sin(theta) * r;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();

      // Glowing gradient fill
      const grad = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, baseRadius + 35);
      if (isListening) {
        grad.addColorStop(0, 'rgba(6, 182, 212, 0.85)');
        grad.addColorStop(0.5, 'rgba(14, 116, 144, 0.5)');
        grad.addColorStop(1, 'rgba(8, 145, 178, 0.1)');
      } else if (isSpeaking) {
        grad.addColorStop(0, 'rgba(99, 102, 241, 0.85)');
        grad.addColorStop(0.5, 'rgba(79, 70, 229, 0.5)');
        grad.addColorStop(1, 'rgba(67, 56, 202, 0.1)');
      } else {
        grad.addColorStop(0, 'rgba(30, 41, 59, 0.8)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.1)');
      }

      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = isListening ? '#38bdf8' : '#818cf8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner pulsating glowing node
      ctx.beginPath();
      ctx.arc(centerX, centerY, 22 + Math.sin(angle * 3) * 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = isListening ? '#06b6d4' : '#6366f1';
      ctx.shadowBlur = 18;
      ctx.fill();
      ctx.shadowBlur = 0;
    };

    renderVisualizer();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen, isListening, isSpeaking]);

  const startMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      if (recognitionRef.current) {
        recognitionRef.current.start();
        setIsListening(true);
      }
    } catch (err) {
      console.warn('[Microphone init error]:', err);
      // Still allow simulated interaction
      setIsListening(true);
    }
  };

  const stopVoice = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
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
    if (!queryText.trim() || isProcessing) return;

    // Temporarily pause listening while AI is thinking and replying
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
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
      if (autoListen) startMicrophone();
      return;
    }

    window.speechSynthesis.cancel();
    const clean = text
      .replace(/```[\s\S]*?```/g, 'Code block omitted.')
      .replace(/[#*`_]/g, '');

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = speechRate;
    utterance.pitch = speechPitch;

    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(
      v => v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')
    );
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      if (autoListen) {
        startMicrophone();
      }
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      if (autoListen) startMicrophone();
    };

    window.speechSynthesis.speak(utterance);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl animate-fadeIn select-none">
      {/* Modal Container */}
      <div className="relative w-full max-w-2xl bg-neutral-950 border border-neutral-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col items-center">
        {/* Top Header Bar */}
        <div className="w-full flex items-center justify-between p-4 px-6 border-b border-neutral-850">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            <span className="font-extrabold text-sm tracking-wider text-neutral-100 font-mono">
              ELYA VOICE ENGINE
            </span>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/40 text-cyan-300">
              J.A.R.V.I.S. Mode
            </span>
          </div>

          <button
            onClick={() => {
              stopVoice();
              onClose();
            }}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-850 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cybernetic Audio Wave Orb Chamber */}
        <div className="relative w-full py-8 flex flex-col items-center justify-center">
          <canvas
            ref={canvasRef}
            width={380}
            height={280}
            className="w-[380px] h-[280px] cursor-pointer"
            onClick={() => (isListening ? stopVoice() : startMicrophone())}
            title="Click orb to toggle microphone"
          />

          {/* Wake Word Detected Indicator */}
          {wakeWordDetected && (
            <div className="absolute top-6 px-4 py-1.5 rounded-full bg-cyan-500/20 border border-cyan-400 text-cyan-300 text-xs font-mono font-semibold animate-bounce shadow-lg shadow-cyan-500/30">
              ✨ Wake Word Detected: &quot;Hey Elya&quot;
            </div>
          )}

          {/* Status Label */}
          <div className="mt-2 text-center space-y-1">
            <p className="text-xs font-mono font-medium text-neutral-400">
              {isProcessing ? (
                <span className="text-cyan-400 animate-pulse">Consulting {activeModel}...</span>
              ) : isSpeaking ? (
                <span className="text-indigo-400 animate-pulse">ELYA is speaking...</span>
              ) : isListening ? (
                <span className="text-emerald-400">Listening to voice... (Say &quot;Hey Elya&quot;)</span>
              ) : (
                <span className="text-neutral-500">Microphone standby</span>
              )}
            </p>
          </div>
        </div>

        {/* Live Conversation Transcript Ticker */}
        <div className="w-full px-6 py-4 bg-neutral-900/60 border-t border-neutral-850 min-h-[110px] max-h-[180px] overflow-y-auto space-y-2 text-xs">
          {transcript && (
            <div className="flex items-start gap-2 text-neutral-300 font-sans">
              <span className="text-cyan-400 font-mono font-semibold text-[11px] shrink-0">YOU:</span>
              <p className="leading-relaxed">&ldquo;{transcript}&rdquo;</p>
            </div>
          )}

          {assistantReply && (
            <div className="flex items-start gap-2 text-neutral-200 font-sans">
              <span className="text-indigo-400 font-mono font-semibold text-[11px] shrink-0">ELYA:</span>
              <p className="leading-relaxed">{assistantReply}</p>
            </div>
          )}

          {!transcript && !assistantReply && (
            <div className="text-center text-neutral-500 py-3 text-xs italic">
              Speak naturally into your microphone or say &ldquo;Hey Elya, review my code architecture&rdquo;.
            </div>
          )}
        </div>

        {/* Bottom Interactive Controls */}
        <div className="w-full p-4 px-6 border-t border-neutral-800 bg-neutral-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => (isListening ? stopVoice() : startMicrophone())}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-lg ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/40'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-neutral-950 shadow-cyan-950/40'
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
              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 text-neutral-400 hover:text-white transition-colors cursor-pointer"
              title="Stop current speech synthesis"
            >
              <VolumeX className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs text-neutral-400">
            {/* Speed selector */}
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <span>Speed:</span>
              <select
                value={speechRate}
                onChange={e => setSpeechRate(parseFloat(e.target.value))}
                className="bg-neutral-900 border border-neutral-800 rounded px-1.5 py-0.5 text-neutral-200 focus:outline-none"
              >
                <option value="0.85">0.85x</option>
                <option value="1.0">1.0x</option>
                <option value="1.05">1.05x (Optimal)</option>
                <option value="1.2">1.2x</option>
              </select>
            </div>

            {/* Continuous Conversation Toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoListen}
                onChange={e => setAutoListen(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-900 text-cyan-500 focus:ring-0"
              />
              <span className="text-[11px]">Continuous Loop</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
