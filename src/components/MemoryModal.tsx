import React, { useState, useEffect } from 'react';
import {
  Brain,
  Plus,
  Trash2,
  X,
  Save,
  Check,
  Shield,
  Sliders,
} from 'lucide-react';
import { MemoryItem, User } from '../types';
import { api } from '../services/api';

interface MemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  memories: MemoryItem[];
  onMemoryAdded: (memory: MemoryItem) => void;
  onMemoryDeleted: (id: string) => void;
  onUpdateProfile: (updates: Partial<User>) => void;
}

export const MemoryModal: React.FC<MemoryModalProps> = ({
  isOpen,
  onClose,
  user,
  memories,
  onMemoryAdded,
  onMemoryDeleted,
  onUpdateProfile,
}) => {
  const [newFact, setNewFact] = useState('');
  const [newCategory, setNewCategory] = useState<'preference' | 'personal' | 'technical' | 'work'>('technical');
  const [customInstructions, setCustomInstructions] = useState(user?.customInstructions || '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Sync customInstructions when user loads or modal opens
  useEffect(() => {
    setCustomInstructions(user?.customInstructions || '');
  }, [user?.customInstructions, isOpen]);

  if (!isOpen) return null;

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFact.trim()) return;

    try {
      const created = await api.addMemory(newFact.trim(), newCategory);
      onMemoryAdded(created);
      setNewFact('');
    } catch (err) {
      console.error('Failed adding memory:', err);
    }
  };

  const handleSaveInstructions = () => {
    onUpdateProfile({ customInstructions });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn select-none">
      <div className="relative w-full max-w-2xl bg-surface border border-edge rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-edge">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-violet-500/15 border border-violet-400/35 text-violet-300">
              <Brain className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-100">AI Memory & Personalization</h2>
              <p className="text-xs text-slate-400">
                Manage what ELYA remembers about your preferences, coding style, and workflows.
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
          {/* Custom System Instructions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-blue-400" />
                <span>Custom System Instructions for ELYA</span>
              </label>
              <button
                onClick={handleSaveInstructions}
                className="flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {savedSuccess ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3 h-3" />
                    <span>Save Instructions</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              value={customInstructions}
              onChange={e => setCustomInstructions(e.target.value)}
              placeholder="e.g. 'Act as a principal engineer. Always prioritize TypeScript, strict null checks, and provide brief architectural explanations before code.'"
              rows={3}
              className="w-full bg-elevated border border-edge rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-400 leading-relaxed resize-none"
            />
          </div>

          {/* Add New Memory Fact */}
          <div className="space-y-2 border-t border-edge pt-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
              Add Learned Context
            </h3>
            <form onSubmit={handleAddMemory} className="flex gap-2">
              <input
                type="text"
                value={newFact}
                onChange={e => setNewFact(e.target.value)}
                placeholder="e.g. 'Prefers Nunito typography and JetBrains Mono monospace font'"
                className="flex-1 bg-elevated border border-edge rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-400"
              />
              <select
                value={newCategory}
                onChange={e => setNewCategory(e.target.value as any)}
                className="bg-elevated border border-edge rounded-xl px-2.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-400"
              >
                <option value="technical">Technical</option>
                <option value="preference">Preference</option>
                <option value="work">Work/Project</option>
                <option value="personal">Personal</option>
              </select>
              <button
                type="submit"
                disabled={!newFact.trim()}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* Learned Facts List */}
          <div className="space-y-2 border-t border-edge pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Active Memory Bank ({memories.length})
              </h3>
              <div className="flex items-center gap-1 text-[11px] text-emerald-300 font-mono">
                <Shield className="w-3 h-3 text-emerald-400" />
                <span>Private & Air-gapped</span>
              </div>
            </div>

            {memories.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 border border-edge rounded-xl">
                No memories recorded yet. Add facts to personalize your assistant.
              </div>
            ) : (
              <div className="space-y-2">
                {memories.map(item => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-elevated border border-edge flex items-center justify-between text-xs group hover:border-blue-400/55 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 mr-3">
                      <span className="font-mono text-[10px] uppercase text-violet-300 font-bold shrink-0 mt-0.5">
                        {item.category}
                      </span>
                      <p className="text-slate-200 leading-relaxed">{item.fact}</p>
                    </div>

                    <button
                      onClick={() => onMemoryDeleted(item.id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-surface transition-colors opacity-0 group-hover:opacity-100 shrink-0 cursor-pointer"
                      title="Forget this memory"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
