import React, { useState } from 'react';
import { User as UserIcon, Lock, Mail, X, ArrowRight, KeyRound } from 'lucide-react';
import { User } from '../types';
import { api } from '../services/api';
import { ElyaMascot } from './ElyaMascot';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
}) => {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) throw new Error('Full name is required');
        if (password.length < 6) throw new Error('Password must be at least 6 characters');
        const res = await api.register(name.trim(), email.trim(), password);
        onAuthSuccess(res.user);
        onClose();
      } else {
        const res = await api.login(email.trim(), password);
        onAuthSuccess(res.user);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.login('demo@elya.ai', 'password123');
      onAuthSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Demo sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#40334F]/40 dark:bg-black/75 backdrop-blur-md animate-fadeIn select-none">
      <div className="relative w-full max-w-md bg-surface border border-edge rounded-3xl shadow-2xl overflow-hidden p-6 space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Heading */}
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-1">
            <ElyaMascot
              expression={error ? 'crying' : isRegister ? 'excited' : 'waving'}
              size={84}
              animated
              priority
            />
          </div>
          <h2 className="text-xl font-extrabold text-ink">
            {isRegister ? 'Create Your ELYA Account' : 'Welcome Back to ELYA'}
          </h2>
          <p className="text-xs text-ink-muted">
            {isRegister
              ? 'Save your personal chats, memories, and documents in one place.'
              : 'Sign in to access your saved chats, memories, and documents.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex p-1 bg-elevated border border-edge rounded-2xl text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setError('');
            }}
            className={`flex-1 py-2 rounded-xl transition-all cursor-pointer ${
              !isRegister
                ? 'bg-gradient-to-r from-[#B8A1E3] to-[#F6C6D8] text-[#40334F] shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setError('');
            }}
            className={`flex-1 py-2 rounded-xl transition-all cursor-pointer ${
              isRegister
                ? 'bg-gradient-to-r from-[#B8A1E3] to-[#F6C6D8] text-[#40334F] shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-200 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isRegister && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-ink">Name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name"
                  required
                  className="w-full bg-elevated border border-edge rounded-xl pl-9 pr-3 py-2 text-xs text-ink placeholder-ink-muted focus:outline-none focus:border-cta"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-ink">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@domain.com"
                required
                className="w-full bg-elevated border border-edge rounded-xl pl-9 pr-3 py-2 text-xs text-ink placeholder-ink-muted focus:outline-none focus:border-cta"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-ink">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full bg-elevated border border-edge rounded-xl pl-9 pr-3 py-2 text-xs text-ink placeholder-ink-muted focus:outline-none focus:border-cta"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cta hover:bg-cta-hover text-white font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50 mt-1"
          >
            <span>{loading ? 'Signing in...' : isRegister ? 'Create Account' : 'Sign In'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="pt-2 border-t border-edge">
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-elevated hover:bg-hover border border-edge text-ink text-xs font-semibold transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-cta" />
            <span>Continue with Demo Profile (Alex Vance)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
