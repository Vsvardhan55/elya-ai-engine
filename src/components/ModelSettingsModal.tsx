import React, { useState } from 'react';
import {
  Cpu,
  X,
  Check,
  RefreshCw,
  Terminal,
  Copy,
  Zap,
  Globe,
  HardDrive,
  Sliders,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { ModelInfo, OllamaStatus } from '../types';
import { api } from '../services/api';

interface ModelSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeModel: string;
  onSelectModel: (modelId: string) => void;
  models: ModelInfo[];
  ollamaOnline: boolean;
  ollamaHost: string;
  onUpdateOllamaHost: (newHost: string) => void;
  temperature: number;
  onUpdateTemperature: (temp: number) => void;
}

export const ModelSettingsModal: React.FC<ModelSettingsModalProps> = ({
  isOpen,
  onClose,
  activeModel,
  onSelectModel,
  models,
  ollamaOnline,
  ollamaHost,
  onUpdateOllamaHost,
  temperature,
  onUpdateTemperature,
}) => {
  const [hostInput, setHostInput] = useState(ollamaHost);
  const [isChecking, setIsChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<OllamaStatus | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setIsChecking(true);
    setCheckResult(null);
    try {
      const status = await api.getOllamaStatus(hostInput);
      setCheckResult(status);
      if (status.online) {
        onUpdateOllamaHost(hostInput);
      }
    } catch {
      setCheckResult({
        online: false,
        latencyMs: 0,
        host: hostInput,
        models: [],
        error: 'Failed to connect',
      });
    } finally {
      setIsChecking(false);
    }
  };

  const handleCopyPull = (modelId: string) => {
    const cmd = `ollama run ${modelId}`;
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(modelId);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn select-none">
      <div className="relative w-full max-w-3xl bg-neutral-950 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-neutral-850">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-950/60 border border-cyan-800/40 text-cyan-400">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-100">AI Engine & Ollama Configuration</h2>
              <p className="text-xs text-neutral-400">
                Configure your local Ollama daemon connection, select models, or tune inference parameters.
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Host Endpoint & Connectivity Tester */}
          <div className="p-4 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-300 flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span>Ollama Endpoint Host</span>
              </label>
              <div className="flex items-center gap-1.5 text-xs font-mono">
                <span
                  className={`w-2 h-2 rounded-full ${
                    ollamaOnline ? 'bg-emerald-400' : 'bg-cyan-400'
                  }`}
                />
                <span className={ollamaOnline ? 'text-emerald-400' : 'text-neutral-400'}>
                  {ollamaOnline ? 'Local Connected' : 'Cloud Fallback Ready'}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={hostInput}
                onChange={e => setHostInput(e.target.value)}
                placeholder="http://127.0.0.1:11434"
                className="flex-1 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs font-mono text-neutral-200 focus:outline-none focus:border-cyan-500"
              />
              <button
                onClick={handleTestConnection}
                disabled={isChecking}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                <span>{isChecking ? 'Testing...' : 'Test Ping'}</span>
              </button>
            </div>

            {/* Test result feedback */}
            {checkResult && (
              <div
                className={`p-2.5 rounded-lg text-xs font-mono flex items-center justify-between ${
                  checkResult.online
                    ? 'bg-emerald-950/40 border border-emerald-800/40 text-emerald-300'
                    : 'bg-amber-950/30 border border-amber-800/30 text-amber-300'
                }`}
              >
                <span>
                  {checkResult.online
                    ? `✓ Ollama online at ${checkResult.host} (${checkResult.latencyMs}ms)`
                    : `Notice: Local Ollama daemon unreachable. Automated failover to ELYA Cloud Engine is active.`}
                </span>
                {checkResult.online && (
                  <span className="text-[11px] text-emerald-400">
                    {checkResult.models.length} model{checkResult.models.length !== 1 ? 's' : ''} installed
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Model Catalog Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider font-mono">
                Available Intelligence Models
              </h3>
              <span className="text-[11px] text-neutral-500 font-mono">
                Active: <strong className="text-cyan-400">{activeModel}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {models.map(m => {
                const isSelected = activeModel === m.id;
                const isLocal = m.provider === 'ollama';

                return (
                  <div
                    key={m.id}
                    onClick={() => onSelectModel(m.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative group ${
                      isSelected
                        ? 'bg-neutral-900 border-cyan-500 shadow-lg shadow-cyan-950/30'
                        : 'bg-neutral-900/60 hover:bg-neutral-850 border-neutral-800'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isLocal ? 'bg-emerald-400' : 'bg-cyan-400'
                          }`}
                        />
                        <span className="text-xs font-bold text-neutral-200">{m.name}</span>
                      </div>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400">
                        {m.size}
                      </span>
                    </div>

                    <p className="text-[11px] text-neutral-400 leading-relaxed line-clamp-2 mb-2">
                      {m.description}
                    </p>

                    <div className="flex items-center justify-between pt-1 border-t border-neutral-800/80 text-[10px] font-mono">
                      <span className="text-neutral-500">{m.id}</span>

                      {isLocal && (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleCopyPull(m.id);
                          }}
                          className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition-colors"
                          title="Copy command to pull model via terminal"
                        >
                          <Terminal className="w-3 h-3" />
                          <span>{copiedCmd === m.id ? 'Copied' : 'pull cmd'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inference Parameters (Temperature) */}
          <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                <span>Model Temperature (Creativity vs Determinism)</span>
              </label>
              <span className="text-xs font-mono text-cyan-400 font-bold">{temperature.toFixed(2)}</span>
            </div>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={temperature}
              onChange={e => onUpdateTemperature(parseFloat(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />

            <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
              <span>0.0 (Precise / Code Analysis)</span>
              <span>0.7 (Balanced / Recommended)</span>
              <span>1.0 (Creative / Exploratory)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
