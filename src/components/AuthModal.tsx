import React, { useState } from 'react';
import { User as UserIcon, Lock, Mail, ArrowRight, KeyRound, Dices, X } from 'lucide-react';
import { User } from '../types';
import { api } from '../services/api';
import { ElyaMascot } from './ElyaMascot';
import { generateDistinctAccessId, validateDistinctAccessId } from './AuthPages';
import { DEFAULT_COMPANION } from '../data/companions';
import { CosmicButton, CosmicInput, CosmicModal, CosmicTabs } from './cosmic';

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
  const [accessId, setAccessId] = useState(() => generateDistinctAccessId());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const accessCheck = validateDistinctAccessId(accessId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) throw new Error('Full name is required');
        if (password.length < 6) throw new Error('Password must be at least 6 characters');
        if (!accessCheck.isValid) {
          throw new Error('Access ID must contain 8 different letters or numbers');
        }
        const res = await api.register(
          name.trim(),
          email.trim(),
          password,
          accessCheck.normalized,
          DEFAULT_COMPANION.image,
          DEFAULT_COMPANION.id,
          DEFAULT_COMPANION.name
        );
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
      const res = await api.login('ELYA47K9', 'password123');
      onAuthSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Demo sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <CosmicModal isOpen={isOpen} onClose={onClose} maxWidthClass="max-w-md">
      <div className="relative p-6 space-y-5 overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 p-1.5 rounded-xl text-[#A5B4CC] hover:text-[#F8FAFC] hover:bg-[#231E46] transition-colors cursor-pointer"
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
          <h2 className="text-xl font-black cosmic-text-gradient">
            {isRegister ? 'Create Your ELYA Account' : 'Welcome Back to ELYA'}
          </h2>
          <p className="text-xs text-[#A5B4CC]">
            {isRegister
              ? 'Get your 8-character Access ID to save chats, memories, and documents.'
              : 'Sign in with your email or 8-character Access ID.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <CosmicTabs
          tabs={[
            { id: 'login', label: 'Sign In' },
            { id: 'register', label: 'Create Account' },
          ]}
          activeTab={isRegister ? 'register' : 'login'}
          onChange={tab => {
            setIsRegister(tab === 'register');
            setError('');
          }}
          className="w-full grid grid-cols-2"
        />

        {error && (
          <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/45 text-rose-200 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isRegister && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-bold text-[#F8FAFC]">Name</label>
                <CosmicInput
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name"
                  required
                  leftIcon={<UserIcon className="w-4 h-4 text-[#718096]" />}
                  className="py-2 text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#F8FAFC]">8-Character Access ID</label>
                  <button
                    type="button"
                    onClick={() => setAccessId(generateDistinctAccessId())}
                    className="flex items-center gap-1 text-[11px] font-bold text-[#22D3EE] hover:underline cursor-pointer"
                  >
                    <Dices className="w-3 h-3" />
                    <span>New ID</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={accessId}
                  maxLength={8}
                  onChange={e => setAccessId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                  className="w-full bg-[#090C20]/90 border border-[rgba(139,92,246,0.28)] focus:border-[#22D3EE] rounded-xl px-3 py-2 font-mono text-xs font-bold tracking-[0.22em] text-center text-[#F8FAFC] focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#F8FAFC]">
              {isRegister ? 'Email' : 'Email or 8-Character Access ID'}
            </label>
            <CosmicInput
              type={isRegister ? 'email' : 'text'}
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder={isRegister ? 'you@domain.com' : 'you@domain.com or ELYA47K9'}
              required
              leftIcon={<Mail className="w-4 h-4 text-[#718096]" />}
              className="py-2 text-xs rounded-xl"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#F8FAFC]">Password</label>
            <CosmicInput
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              leftIcon={<Lock className="w-4 h-4 text-[#718096]" />}
              className="py-2 text-xs rounded-xl"
            />
          </div>

          <CosmicButton
            type="submit"
            variant="primary"
            size="md"
            disabled={loading}
            className="w-full mt-1"
          >
            <span>{loading ? 'Signing in...' : isRegister ? 'Create Account' : 'Sign In'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </CosmicButton>
        </form>

        <div className="pt-2 border-t border-[rgba(139,92,246,0.22)]">
          <CosmicButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#22D3EE]" />
            <span>Demo Sign In (ELYA47K9)</span>
          </CosmicButton>
        </div>
      </div>
    </CosmicModal>
  );
};
