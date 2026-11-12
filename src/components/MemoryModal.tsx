import React, { useState } from 'react';
import {
  Brain,
  Plus,
  Trash2,
  X,
  Sparkles,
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
      <div className="relative w-full max-w-2xl bg-neutral-950 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-neutral-850">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-950/60 border border-cyan-800/40 text-cyan-400">
              <Brain className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-100">AI Memory & Personalization</h2>
              <p className="text-xs text-neutral-400">
                Manage what ELYA remembers about your preferences, coding style, and workflows.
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
          {/* Custom System Instructions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                <span>Custom System Instructions for ELYA</span>
              </label>
              <button
                onClick={handleSaveInstructions}
                className="flex items-center gap-1 px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                {savedSuccess ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-300" />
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
              className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-3 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-cyan-500/70 leading-relaxed resize-none"
            />
          </div>

          {/* Add New Memory Fact */}
          <div className="space-y-2 border-t border-neutral-850 pt-4">
            <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider font-mono">
              Add Learned Context
            </h3>
            <form onSubmit={handleAddMemory} className="flex gap-2">
              <input
                type="text"
                value={newFact}
                onChange={e => setNewFact(e.target.value)}
                placeholder="e.g. 'Prefers dark themes and JetBrains Mono monospace font'"
                className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-cyan-500/70"
              />
              <select
                value={newCategory}
                onChange={e => setNewCategory(e.target.value as any)}
                className="bg-neutral-900 border border-neutral-800 rounded-xl px-2.5 py-2 text-xs text-neutral-300 focus:outline-none"
              >
                <option value="technical">Technical</option>
                <option value="preference">Preference</option>
                <option value="work">Work/Project</option>
                <option value="personal">Personal</option>
              </select>
              <button
                type="submit"
                disabled={!newFact.trim()}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* Learned Facts List */}
          <div className="space-y-2 border-t border-neutral-850 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider font-mono">
                Active Memory Bank ({memories.length})
              </h3>
              <div className="flex items-center gap-1 text-[11px] text-neutral-500 font-mono">
                <Shield className="w-3 h-3 text-cyan-400" />
                <span>Private & Air-gapped</span>
              </div>
            </div>

            {memories.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-500 border border-neutral-850 rounded-xl">
                No memories recorded yet. Add facts to personalize your assistant.
              </div>
            ) : (
              <div className="space-y-2">
                {memories.map(item => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-neutral-900/80 border border-neutral-800/80 flex items-center justify-between text-xs group hover:border-neutral-700 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 mr-3">
                      <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-neutral-400 shrink-0 mt-0.5">
                        {item.category}
                      </span>
                      <p className="text-neutral-200 leading-relaxed">{item.fact}</p>
                    </div>

                    <button
                      onClick={() => onMemoryDeleted(item.id)}
                      className="p-1 rounded text-neutral-500 hover:text-rose-400 hover:bg-neutral-800 transition-colors opacity-0 group-hover:opacity-100 shrink-0 cursor-pointer"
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
