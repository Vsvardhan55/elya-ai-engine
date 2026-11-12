import React, { useState } from 'react';
import {
  Laptop,
  X,
  Terminal,
  Copy,
  Check,
  Cpu,
  Mic,
  Shield,
  Layers,
  ExternalLink,
} from 'lucide-react';

interface DesktopGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DesktopGuideModal: React.FC<DesktopGuideModalProps> = ({ isOpen, onClose }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn select-none">
      <div className="relative w-full max-w-3xl bg-neutral-950 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-neutral-850">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-950/60 border border-cyan-800/40 text-cyan-400">
              <Laptop className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-100">
                Desktop PC App (Windows/macOS) & Voice Service Guide
              </h2>
              <p className="text-xs text-neutral-400">
                Run ELYA AI natively on your workstation with local Ollama acceleration.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-850 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-neutral-300">
          {/* Section 1: Electron Desktop App */}
          <div className="p-4 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
              <Layers className="w-4 h-4" />
              <span>1. Cross-Platform Desktop App (Electron)</span>
            </div>
            <p className="text-neutral-400 leading-relaxed">
              ELYA AI is packaged with a dedicated Electron shell for Windows (.exe installer) and macOS (.dmg / Universal). Features include system tray quick-actions, acrylic/vibrancy window design, and the global summon shortcut (<code className="px-1 py-0.5 bg-neutral-800 text-cyan-300 rounded font-mono">Cmd/Ctrl + Shift + E</code>).
            </p>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono">
                <span>Run Electron in development:</span>
                <button
                  onClick={() => copyToClipboard('electron-dev', 'npm run electron')}
                  className="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'electron-dev' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'electron-dev' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-2.5 rounded-lg bg-neutral-950 border border-neutral-800 text-neutral-200 font-mono text-[11px]">
                npm run electron
              </pre>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono">
                <span>Package Windows & macOS installers:</span>
                <button
                  onClick={() => copyToClipboard('electron-build', 'npm run build && npx electron-builder')}
                  className="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'electron-build' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'electron-build' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-2.5 rounded-lg bg-neutral-950 border border-neutral-800 text-neutral-200 font-mono text-[11px]">
                npm run build && npx electron-builder
              </pre>
            </div>
          </div>

          {/* Section 2: Local Ollama Setup */}
          <div className="p-4 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
              <Cpu className="w-4 h-4" />
              <span>2. Local Ollama LLM Engine (Llama 3.1:8b)</span>
            </div>
            <p className="text-neutral-400 leading-relaxed">
              Ollama runs open-weights AI models directly on your hardware GPU/CPU with 100% data confidentiality and zero external API dependencies.
            </p>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono">
                <span>Install & launch Meta Llama 3.1 (8B):</span>
                <button
                  onClick={() => copyToClipboard('ollama-run', 'ollama run llama3.1:8b')}
                  className="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'ollama-run' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'ollama-run' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-2.5 rounded-lg bg-neutral-950 border border-neutral-800 text-neutral-200 font-mono text-[11px]">
                ollama run llama3.1:8b
              </pre>
            </div>
            <p className="text-[11px] text-neutral-500">
              ELYA AI detects Ollama automatically at <code className="text-cyan-400">http://127.0.0.1:11434</code>.
            </p>
          </div>

          {/* Section 3: Python Voice Service */}
          <div className="p-4 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
              <Mic className="w-4 h-4" />
              <span>3. Python Voice Engine (Faster-Whisper + pyttsx3)</span>
            </div>
            <p className="text-neutral-400 leading-relaxed">
              The companion Python service located in <code className="text-cyan-300 font-mono">/voice_service</code> provides state-of-the-art speech-to-text with Faster-Whisper, wake-word detection for &ldquo;Hey Elya&rdquo;, and offline speech synthesis.
            </p>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono">
                <span>Install & launch Python Voice Service:</span>
                <button
                  onClick={() =>
                    copyToClipboard(
                      'python-voice',
                      'python -m venv venv && source venv/bin/activate && pip install -r voice_service/requirements.txt && python voice_service/elya_voice.py'
                    )
                  }
                  className="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'python-voice' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'python-voice' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-2.5 rounded-lg bg-neutral-950 border border-neutral-800 text-neutral-200 font-mono text-[11px] overflow-x-auto">
                pip install -r voice_service/requirements.txt{'\n'}python voice_service/elya_voice.py --server http://localhost:3000
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
