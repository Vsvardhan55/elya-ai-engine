import React, { useState, useEffect } from 'react';
import {
  Cpu,
  X,
  RefreshCw,
  Terminal,
  Globe,
  Sliders,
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

  useEffect(() => {
    setHostInput(ollamaHost);
    if (isOpen) setCheckResult(null);
  }, [ollamaHost, isOpen]);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    const trimmedHost = hostInput.trim() || 'http://127.0.0.1:11434';
    setHostInput(trimmedHost);
    setIsChecking(true);
    setCheckResult(null);
    try {
      const status = await api.getOllamaStatus(trimmedHost);
      setCheckResult(status);
      if (status.online) {
        onUpdateOllamaHost(trimmedHost);
      }
    } catch {
      setCheckResult({
        online: false,
        latencyMs: 0,
        host: trimmedHost,
        models: [],
        error: 'Failed to connect',
      });
    } finally {
      setIsChecking(false);
    }
  };

  const handleCopyPull = (modelId: string) => {
    const cmd = `ollama run ${modelId}`;
    navigator.clipboard?.writeText(cmd).catch(() => {});
    setCopiedCmd(modelId);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn select-none">
      <div className="relative w-full max-w-3xl bg-surface border border-edge rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-edge">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-500/15 border border-blue-400/35 text-blue-300">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-100">AI Engine & Ollama Configuration</h2>
              <p className="text-xs text-slate-400">
                Configure your local Ollama daemon connection, select models, or tune inference parameters.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-hover transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Host Endpoint & Connectivity Tester */}
          <div className="p-4 rounded-xl bg-elevated border border-edge space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-blue-400" />
                <span>Ollama Endpoint Host</span>
              </label>
              <div className="flex items-center gap-1.5 text-xs font-mono">
                <span
                  className={`w-2 h-2 rounded-full ${
                    ollamaOnline ? 'bg-emerald-400' : 'bg-violet-400'
                  }`}
                />
                <span className={ollamaOnline ? 'text-emerald-400' : 'text-violet-300'}>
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
                className="flex-1 bg-canvas border border-edge rounded-lg px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-blue-400"
              />
              <button
                onClick={handleTestConnection}
                disabled={isChecking}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                <span>{isChecking ? 'Testing...' : 'Test Ping'}</span>
              </button>
            </div>

            {checkResult && (
              <div
                className={`p-2.5 rounded-lg text-xs font-mono flex items-center justify-between ${
                  checkResult.online
                    ? 'bg-emerald-950/40 border border-emerald-700/50 text-emerald-300'
                    : 'bg-violet-500/10 border border-violet-400/35 text-violet-300'
                }`}
              >
                <span>
                  {checkResult.online
                    ? `✓ Ollama online at ${checkResult.host} (${checkResult.latencyMs}ms)`
                    : 'Notice: Local Ollama daemon unreachable. Automated failover to ELYA Cloud Engine is active.'}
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
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Available Intelligence Models
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">
                Active: <strong className="text-violet-300">{activeModel}</strong>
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
                        ? 'bg-elevated border-blue-400 shadow-lg'
                        : 'bg-elevated/60 hover:bg-hover border-edge'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isLocal ? 'bg-emerald-400' : 'bg-blue-400'
                          }`}
                        />
                        <span className="text-xs font-bold text-slate-100">{m.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {m.size}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2 mb-2">
                      {m.description}
                    </p>

                    <div className="flex items-center justify-between pt-1.5 border-t border-edge text-[10px] font-mono">
                      <span className="text-blue-300">{m.id}</span>

                      {isLocal && (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleCopyPull(m.id);
                          }}
                          className="flex items-center gap-1 text-violet-300 hover:underline transition-colors cursor-pointer"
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
          <div className="p-4 rounded-xl bg-elevated border border-edge space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                <span>Model Temperature (Creativity vs Determinism)</span>
              </label>
              <span className="text-xs font-mono text-violet-300 font-bold">{temperature.toFixed(2)}</span>
            </div>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={temperature}
              onChange={e => onUpdateTemperature(parseFloat(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />

            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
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
