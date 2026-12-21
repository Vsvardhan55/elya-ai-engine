import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  Bot,
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudMoon,
  Compass,
  Copy,
  Cpu,
  Dices,
  Diamond,
  Eye,
  EyeOff,
  Flower2,
  Gem,
  Heart,
  Infinity as InfinityIcon,
  KeyRound,
  Lock,
  Mail,
  MessageSquareHeart,
  Moon,
  Orbit,
  Palette,
  Radio,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Target,
  User as UserIcon,
  Wand2,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ThemeMode, User } from '../types';
import { api } from '../services/api';
import { BrandLogo } from './BrandLogo';
import { ElyaMascot } from './ElyaMascot';
import {
  COMPANION_CATEGORIES,
  COMPANION_CHARACTERS,
  CompanionCategory,
  CompanionCharacter,
  CosmicIconKey,
  DEFAULT_COMPANION,
} from '../data/companions';
import {
  CosmicBackground,
  CosmicButton,
  CosmicCard,
  CosmicInput,
  CosmicTabs,
} from './cosmic';

const ACCESS_ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateDistinctAccessId(): string {
  const pool = ACCESS_ID_CHARS.split('');
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 8).join('');
}

export function validateDistinctAccessId(raw: string): {
  normalized: string;
  validLength: boolean;
  validFormat: boolean;
  allUnique: boolean;
  isValid: boolean;
} {
  const normalized = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const validLength = normalized.length === 8;
  const validFormat = /^[A-Z0-9]{8}$/.test(normalized);
  const allUnique = new Set(normalized.split('')).size === normalized.length && normalized.length > 0;
  return {
    normalized,
    validLength,
    validFormat,
    allUnique,
    isValid: validLength && validFormat && allUnique,
  };
}

const COSMIC_ICON_MAP: Record<CosmicIconKey, React.ComponentType<{ className?: string }>> = {
  sparkles: Sparkles,
  sun: Sun,
  zap: Zap,
  star: Star,
  moon: Moon,
  heart: Heart,
  brain: Brain,
  atom: Atom,
  compass: Compass,
  target: Target,
  eye: Eye,
  palette: Palette,
  cpu: Cpu,
  bot: Bot,
  prism: Diamond,
  radio: Radio,
  orbit: Orbit,
  infinity: InfinityIcon,
  flare: Sparkles,
  cloudmoon: CloudMoon,
  flower: Flower2,
  gem: Gem,
  shield: Shield,
  wand: Wand2,
};

const CosmicIcon: React.FC<{ icon: CosmicIconKey; className?: string }> = ({
  icon,
  className = 'w-3.5 h-3.5',
}) => {
  const IconComp = COSMIC_ICON_MAP[icon] || Sparkles;
  return <IconComp className={className} />;
};

interface AuthPageShellProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToApp: () => void;
  showPlanets?: boolean;
  children: React.ReactNode;
}

const AuthPageShell: React.FC<AuthPageShellProps> = ({
  theme,
  onToggleTheme,
  onBackToApp,
  showPlanets = false,
  children,
}) => (
  <div className="relative min-h-screen w-screen overflow-x-hidden overflow-y-auto elya-canvas-bg text-[#FFFFFF] font-sans flex flex-col">
    <CosmicBackground variant="workspace" showPlanets={showPlanets} />

    {/* Top Bar */}
    <header className="relative z-20 h-14 border-b border-[rgba(8,199,214,0.16)] bg-[#050A24]/85 backdrop-blur-xl px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
      <button
        type="button"
        onClick={onBackToApp}
        className="flex items-center gap-2 text-xs font-medium text-[#B8C6D9] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <ArrowLeft className="w-4 h-4 text-[#08C7D6]" />
        <span>Back to ELYA</span>
      </button>

      <div className="flex items-center whitespace-nowrap shrink-0">
        <BrandLogo variant="horizontal-white" size={26} priority />
      </div>

      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Switch to Ocean Cyan palette' : 'Switch to Deep Navy palette'}
        className="p-2 rounded-lg bg-[#101B3D] hover:bg-[#17264D] border border-[rgba(8,199,214,0.2)] text-[#FFFFFF] transition-colors cursor-pointer shrink-0"
      >
        {theme === 'dark' ? (
          <Sun className="w-4 h-4 text-[#08C7D6]" />
        ) : (
          <Moon className="w-4 h-4 text-[#08C7D6]" />
        )}
      </button>
    </header>

    {/* Main Content */}
    <main className="relative z-10 flex-1 flex items-start justify-center px-4 sm:px-6 lg:px-8 py-6 sm:py-9">
      {children}
    </main>
  </div>
);

interface LoginPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToApp: () => void;
  onGoRegister: () => void;
  onGoForgotPassword?: () => void;
  onAuthSuccess: (user: User) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  theme,
  onToggleTheme,
  onBackToApp,
  onGoRegister,
  onGoForgotPassword,
  onAuthSuccess,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const looksLikeAccessId = !identifier.includes('@') && identifier.trim().length > 0;
  const normalizedPreview = identifier.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;
    setError('');
    setLoading(true);
    try {
      const res = await api.login(identifier.trim(), password);
      onAuthSuccess(res.user);
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in. Check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.login('ELYA47K9', 'password123');
      onAuthSuccess(res.user);
    } catch (err: any) {
      setError(err?.message || 'Demo sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      theme={theme}
      onToggleTheme={onToggleTheme}
      onBackToApp={onBackToApp}
    >
      <CosmicCard glow="violet" className="w-full max-w-md my-auto p-6 sm:p-8 space-y-6 animate-fadeIn">
        {/* Official Brand Logo + Title */}
        <div className="text-center space-y-2.5">
          <div className="flex justify-center">
            <BrandLogo variant="stacked-white" size={92} priority />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#FFFFFF]">
            Sign in to ELYA
          </h1>
          <p className="text-xs sm:text-sm text-[#B8C6D9]">
            Use your email or 8-character Access ID to open your workspace.
          </p>
        </div>

        {/* Navigation Toggle */}
        <CosmicTabs
          tabs={[
            { id: 'login', label: 'Sign In' },
            { id: 'register', label: 'Create Account' },
          ]}
          activeTab="login"
          onChange={id => {
            if (id === 'register') onGoRegister();
          }}
          className="w-full grid grid-cols-2"
        />

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-950/75 border border-rose-500/45 text-xs font-semibold text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-identifier" className="text-xs font-bold text-[#FFFFFF]">
              Email or 8-Character Access ID
            </label>
            <CosmicInput
              id="login-identifier"
              type="text"
              value={identifier}
              onChange={e => setIdentifier(e.target.value)}
              placeholder="you@domain.com or ELYA47K9"
              autoComplete="username"
              required
              leftIcon={
                looksLikeAccessId ? (
                  <KeyRound className="w-4 h-4 text-[#08C7D6]" />
                ) : (
                  <Mail className="w-4 h-4 text-[#7F93B0]" />
                )
              }
            />

            {looksLikeAccessId && (
              <div className="grid grid-cols-8 gap-1.5 pt-1" aria-hidden="true">
                {Array.from({ length: 8 }).map((_, idx) => {
                  const char = normalizedPreview[idx] || '';
                  return (
                    <div
                      key={idx}
                      className={`h-7 rounded-lg border flex items-center justify-center font-mono text-xs font-black transition-colors ${
                        char
                          ? 'bg-[#121638] border-[#08C7D6]/60 text-[#08C7D6]'
                          : 'bg-[#0A1233]/60 border-[rgba(8,199,214,0.2)] text-[#7F93B0]/50'
                      }`}
                    >
                      {char || '•'}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="text-xs font-bold text-[#FFFFFF]">
                Password
              </label>
              {onGoForgotPassword && (
                <button
                  type="button"
                  onClick={onGoForgotPassword}
                  className="text-[11px] font-bold text-[#08C7D6] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <CosmicInput
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              leftIcon={<Lock className="w-4 h-4 text-[#7F93B0]" />}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="p-1 text-[#B8C6D9] hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
          </div>

          <CosmicButton
            type="submit"
            variant="primary"
            size="lg"
            disabled={loading || !identifier.trim() || !password}
            className="w-full"
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </CosmicButton>
        </form>

        <div className="pt-4 border-t border-[rgba(8,199,214,0.22)] space-y-2.5">
          <CosmicButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#08C7D6] shrink-0" />
            <span>Quick Demo Sign In (Access ID: ELYA47K9)</span>
          </CosmicButton>

          <p className="text-center text-xs text-[#B8C6D9]">
            New to ELYA?{' '}
            <button
              type="button"
              onClick={onGoRegister}
              className="font-extrabold text-[#08C7D6] hover:underline cursor-pointer"
            >
              Create an account with an 8-character Access ID
            </button>
          </p>
        </div>
      </CosmicCard>
    </AuthPageShell>
  );
};

interface ForgotPasswordPageProps {
  mode: 'forgot' | 'reset';
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToApp: () => void;
  onGoLogin: () => void;
  onGoRegister: () => void;
}

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  mode,
  theme,
  onToggleTheme,
  onBackToApp,
  onGoLogin,
  onGoRegister,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <AuthPageShell
      theme={theme}
      onToggleTheme={onToggleTheme}
      onBackToApp={onBackToApp}
    >
      <CosmicCard glow="cyan" className="w-full max-w-md my-auto p-6 sm:p-8 space-y-5 animate-fadeIn">
        <div className="text-center space-y-2.5">
          <div className="flex justify-center">
            <BrandLogo variant="stacked-white" size={82} priority />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#FFFFFF]">
            {mode === 'reset' ? 'Password Reset' : 'Account & Access Recovery'}
          </h1>
          <p className="text-xs sm:text-sm text-[#B8C6D9] leading-relaxed">
            {mode === 'reset'
              ? 'Verify your account email or 8-character Access ID to restore workspace access.'
              : 'Enter your registered email or 8-character Access ID for recovery guidance.'}
          </p>
        </div>

        {submitted ? (
          <div className="p-4 rounded-xl bg-[#0A1233]/90 border border-[rgba(8,199,214,0.28)] space-y-2 text-xs text-[#FFFFFF]">
            <p className="font-semibold text-[#08C7D6]">Recovery guidance ready</p>
            <p className="text-[#B8C6D9] leading-relaxed">
              Your local ELYA workspace uses your 8-character Access ID and password stored locally on your server instance. Sign in using your saved Access ID, use the Demo account (<code className="font-mono text-[#08C7D6]">ELYA47K9</code>), or create a new profile anytime.
            </p>
          </div>
        ) : (
          <form
            onSubmit={e => {
              e.preventDefault();
              setSubmitted(true);
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label htmlFor="recovery-id" className="text-xs font-bold text-[#FFFFFF]">
                Email or 8-Character Access ID
              </label>
              <CosmicInput
                id="recovery-id"
                type="text"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                placeholder="you@domain.com or ELYA47K9"
                required
                leftIcon={<KeyRound className="w-4 h-4 text-[#08C7D6]" />}
              />
            </div>

            {mode === 'reset' && (
              <div className="space-y-1.5">
                <label htmlFor="recovery-pw" className="text-xs font-bold text-[#FFFFFF]">
                  New Password
                </label>
                <CosmicInput
                  id="recovery-pw"
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  minLength={6}
                  required
                  leftIcon={<Lock className="w-4 h-4 text-[#7F93B0]" />}
                />
              </div>
            )}

            <CosmicButton type="submit" variant="primary" size="lg" className="w-full">
              <span>{mode === 'reset' ? 'Confirm Reset Details' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4" />
            </CosmicButton>
          </form>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-[rgba(8,199,214,0.22)] text-xs">
          <button
            type="button"
            onClick={onGoLogin}
            className="font-bold text-[#08C7D6] hover:underline cursor-pointer"
          >
            Back to Sign In
          </button>
          <button
            type="button"
            onClick={onGoRegister}
            className="font-bold text-[#B8C6D9] hover:text-[#FFFFFF] hover:underline cursor-pointer"
          >
            Create Account
          </button>
        </div>
      </CosmicCard>
    </AuthPageShell>
  );
};

interface RegisterPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToApp: () => void;
  onGoLogin: () => void;
  onAuthSuccess: (user: User) => void;
}

const CATEGORY_FILTER_TABS: Array<{
  id: 'All' | CompanionCategory;
  label: string;
}> = [
  { id: 'All', label: 'All Companions' },
  { id: 'Friendly', label: 'Friendly' },
  { id: 'Intelligent', label: 'Intelligent' },
  { id: 'Futuristic', label: 'Futuristic' },
  { id: 'Emotional', label: 'Emotional' },
];

export const RegisterPage: React.FC<RegisterPageProps> = ({
  theme,
  onToggleTheme,
  onBackToApp,
  onGoLogin,
  onAuthSuccess,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accessId, setAccessId] = useState(() => generateDistinctAccessId());
  const [selectedCompanionId, setSelectedCompanionId] = useState<string>(DEFAULT_COMPANION.id);
  const [activeCategory, setActiveCategory] = useState<'All' | CompanionCategory>('All');
  const [copiedId, setCopiedId] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const accessCheck = validateDistinctAccessId(accessId);

  const selectedCompanion: CompanionCharacter = useMemo(
    () =>
      COMPANION_CHARACTERS.find(c => c.id === selectedCompanionId) ||
      DEFAULT_COMPANION,
    [selectedCompanionId]
  );

  const visibleCompanions = useMemo(
    () =>
      activeCategory === 'All'
        ? COMPANION_CHARACTERS
        : COMPANION_CHARACTERS.filter(c => c.category === activeCategory),
    [activeCategory]
  );

  const handleStepCompanion = (dir: -1 | 1) => {
    const idx = COMPANION_CHARACTERS.findIndex(c => c.id === selectedCompanion.id);
    const nextIdx =
      (idx + dir + COMPANION_CHARACTERS.length) % COMPANION_CHARACTERS.length;
    setSelectedCompanionId(COMPANION_CHARACTERS[nextIdx].id);
  };

  const handleRegenerateId = () => {
    setAccessId(generateDistinctAccessId());
    setCopiedId(false);
  };

  const handleCopyId = () => {
    if (!accessCheck.normalized) return;
    navigator.clipboard?.writeText(accessCheck.normalized).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter your display name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!accessCheck.isValid) {
      setError('Access ID must be 8 different letters or numbers (no repeated characters).');
      return;
    }

    setLoading(true);
    try {
      const res = await api.register(
        name.trim(),
        email.trim(),
        password,
        accessCheck.normalized,
        selectedCompanion.image,
        selectedCompanion.id,
        selectedCompanion.name
      );
      onAuthSuccess(res.user);
    } catch (err: any) {
      setError(err?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      theme={theme}
      onToggleTheme={onToggleTheme}
      onBackToApp={onBackToApp}
    >
      <div className="w-full max-w-6xl space-y-8">
        {/* COSMIC GALAXY HERO SECTION */}
        <motion.section
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="text-center space-y-3 pt-1 sm:pt-2"
        >
          <div className="flex justify-center pb-1">
            <BrandLogo variant="stacked-white" size={88} priority />
          </div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#08C7D6]">
            <Orbit className="w-3.5 h-3.5 text-[#08C7D6]" />
            <span>ELYA AI Companion Gallery</span>
          </p>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#FFFFFF]">
            Choose Your Companion
          </h1>

          <p className="text-sm sm:text-base text-[#B8C6D9] max-w-2xl mx-auto leading-relaxed">
            Create your account, get an 8-character Access ID, and pair one of 24 AI companion characters.
          </p>
        </motion.section>

        {/* TOP WORKSPACE: ACCOUNT REGISTRATION (LEFT) + LARGE 3D INTERACTIVE COMPANION STAGE (RIGHT) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Account Form */}
          <CosmicCard className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#FFFFFF]">
                  Create Your Account
                </h2>
                <p className="text-xs sm:text-sm text-[#B8C6D9] leading-relaxed">
                  Register with your 8-character Access ID and pair your personal companion.
                </p>
              </div>

              <CosmicTabs
                tabs={[
                  { id: 'login', label: 'Sign In' },
                  { id: 'register', label: 'Create Account' },
                ]}
                activeTab="register"
                onChange={id => {
                  if (id === 'login') onGoLogin();
                }}
                className="w-full grid grid-cols-2"
              />

              {error && (
                <div className="p-3.5 rounded-2xl bg-rose-950/75 border border-rose-500/45 text-xs font-semibold text-rose-200">
                  {error}
                </div>
              )}

              <form id="register-account-form" onSubmit={handleSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="reg-name" className="text-xs font-bold text-[#FFFFFF]">
                      Name
                    </label>
                    <CosmicInput
                      id="reg-name"
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Your name"
                      required
                      leftIcon={<UserIcon className="w-4 h-4 text-[#7F93B0]" />}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="reg-email" className="text-xs font-bold text-[#FFFFFF]">
                      Email
                    </label>
                    <CosmicInput
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      required
                      leftIcon={<Mail className="w-4 h-4 text-[#7F93B0]" />}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-password" className="text-xs font-bold text-[#FFFFFF]">
                    Password <span className="font-normal text-[#B8C6D9]">(6+ characters)</span>
                  </label>
                  <CosmicInput
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Choose a password"
                    minLength={6}
                    required
                    leftIcon={<Lock className="w-4 h-4 text-[#7F93B0]" />}
                    rightSlot={
                      <button
                        type="button"
                        onClick={() => setShowPassword(prev => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="p-1 text-[#B8C6D9] hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                  />
                </div>

                {/* Preserved 8 Different Characters Access ID */}
                <div className="p-4 rounded-2xl bg-[#0A1233]/90 border border-[rgba(8,199,214,0.28)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="reg-access-id"
                      className="text-xs font-extrabold text-[#FFFFFF] flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#08C7D6]" />
                      <span>8-Character Access ID</span>
                    </label>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleRegenerateId}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#101B3D] hover:bg-[#17264D] border border-[rgba(8,199,214,0.3)] text-[11px] font-bold text-[#FFFFFF] cursor-pointer transition-colors"
                      >
                        <Dices className="w-3.5 h-3.5 text-[#08C7D6]" />
                        <span>New ID</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyId}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#101B3D] hover:bg-[#17264D] border border-[rgba(8,199,214,0.3)] text-[11px] font-bold text-[#FFFFFF] cursor-pointer transition-colors"
                      >
                        {copiedId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#08C7D6]" />
                        )}
                        <span>{copiedId ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <input
                    id="reg-access-id"
                    type="text"
                    value={accessId}
                    maxLength={8}
                    onChange={e =>
                      setAccessId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))
                    }
                    className="w-full bg-[#0A1233] border border-[rgba(8,199,214,0.28)] focus:border-[#08C7D6] rounded-xl px-3.5 py-2 font-mono text-sm font-black tracking-[0.28em] text-center text-[#FFFFFF] focus:outline-none"
                  />

                  <div className="grid grid-cols-8 gap-1.5" aria-hidden="true">
                    {Array.from({ length: 8 }).map((_, idx) => {
                      const ch = accessCheck.normalized[idx] || '';
                      const hasDuplicate =
                        ch !== '' && accessCheck.normalized.split('').filter(c => c === ch).length > 1;
                      return (
                        <div
                          key={idx}
                          className={`h-8 rounded-lg border flex items-center justify-center font-mono text-xs font-black tabular-nums ${
                            hasDuplicate
                              ? 'bg-rose-950/70 border-rose-400 text-rose-200'
                              : ch
                                ? 'bg-[#121638] border-[#08C7D6]/60 text-[#08C7D6]'
                                : 'bg-[#0B0C22]/60 border-[rgba(8,199,214,0.18)] text-[#7F93B0]'
                          }`}
                        >
                          {ch || '•'}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#B8C6D9]">
                    <span className="flex items-center gap-1">
                      <ShieldCheck
                        className={`w-3.5 h-3.5 ${
                          accessCheck.isValid ? 'text-emerald-400' : 'text-[#7F93B0]'
                        }`}
                      />
                      <span>
                        {accessCheck.isValid
                          ? 'Ready: 8 different characters'
                          : !accessCheck.validLength
                            ? `${accessCheck.normalized.length}/8 characters`
                            : 'All 8 characters must be different'}
                      </span>
                    </span>
                    <span className="text-[#B8C6D9]">Saved for sign-in</span>
                  </div>
                </div>

                {/* Selected Companion Summary Strip */}
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-[#0A1233]/90 border border-[rgba(8,199,214,0.28)]">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={selectedCompanion.image}
                      alt={selectedCompanion.name}
                      className="w-9 h-9 rounded-xl object-contain shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#FFFFFF] truncate">
                        Companion: {selectedCompanion.name}
                      </p>
                      <p className="text-[11px] text-[#B8C6D9] truncate">
                        {selectedCompanion.category} · {selectedCompanion.starTag}
                      </p>
                    </div>
                  </div>
                  <a
                    href="#companion-gallery"
                    className="text-xs font-bold text-[#08C7D6] hover:text-cyan-300 whitespace-nowrap shrink-0"
                  >
                    Browse 24
                  </a>
                </div>

                <CosmicButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={
                    loading ||
                    !accessCheck.isValid ||
                    !name.trim() ||
                    !email.trim() ||
                    password.length < 6
                  }
                  className="w-full"
                >
                  <span>{loading ? 'Creating account...' : 'Create Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </CosmicButton>
              </form>
            </div>

            <p className="text-center text-xs text-[#B8C6D9] pt-1">
              Already have an account?{' '}
              <button
                type="button"
                onClick={onGoLogin}
                className="font-extrabold text-[#08C7D6] hover:underline cursor-pointer"
              >
                Sign in here
              </button>
            </p>
          </CosmicCard>

          {/* Right: Large Interactive Cosmic Companion Preview + Holographic Platform */}
          <CosmicCard glow="cyan" className="lg:col-span-7 relative overflow-hidden p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[460px] h-[300px] rounded-full bg-gradient-to-tr ${selectedCompanion.accent} blur-3xl opacity-80 transition-all duration-500`}
            />

            <div className="relative flex items-center justify-between gap-3">
              <div className="text-xs text-[#B8C6D9] flex items-center gap-2">
                <CosmicIcon icon={selectedCompanion.cosmicIcon} className="w-4 h-4 text-[#08C7D6]" />
                <span className="font-bold text-[#08C7D6]">{selectedCompanion.starTag}</span>
                <span aria-hidden="true" className="text-[#7F93B0]">·</span>
                <span>{selectedCompanion.category}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStepCompanion(-1)}
                  aria-label="Previous companion"
                  className="p-2 rounded-xl bg-[#0A1233]/90 hover:bg-[#17264D] border border-[rgba(8,199,214,0.3)] text-[#B8C6D9] hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepCompanion(1)}
                  aria-label="Next companion"
                  className="p-2 rounded-xl bg-[#0A1233]/90 hover:bg-[#17264D] border border-[rgba(8,199,214,0.3)] text-[#B8C6D9] hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Centerpiece Floating 3D Mascot & Animated Cosmic Circular Platform */}
            <div className="relative flex flex-col items-center text-center space-y-5 my-auto pt-2 pb-1">
              <div className="relative w-52 h-56 sm:w-60 sm:h-60 flex flex-col items-center justify-center">
                <div
                  aria-hidden="true"
                  className={`absolute top-4 w-44 h-44 rounded-full bg-gradient-to-tr ${selectedCompanion.accent} blur-2xl opacity-90 transition-all duration-500`}
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedCompanion.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.86, y: 10 }}
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1, scale: 1 }
                        : {
                            opacity: 1,
                            scale: 1,
                            y: [0, -10, 0],
                          }
                    }
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: -8 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.15 }
                        : {
                            opacity: { duration: 0.22 },
                            scale: { duration: 0.22 },
                            y: { duration: 3.8, repeat: Infinity, ease: 'easeInOut' },
                          }
                    }
                    className="relative z-10 w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center"
                  >
                    <img
                      src={selectedCompanion.image}
                      alt={`${selectedCompanion.name} cosmic AI companion`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain drop-shadow-[0_22px_38px_rgba(8,199,214,0.32)] select-none"
                      draggable={false}
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Animated Cosmic Circular Platform Beneath Character */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none relative -mt-6 w-52 sm:w-60 h-14 flex items-center justify-center"
                  style={{ transform: 'perspective(540px) rotateX(68deg)' }}
                >
                  <div className="cosmic-holo-pulse absolute inset-0 rounded-full border-2 border-[#08C7D6]/55 bg-gradient-to-r from-[#08C7D6]/15 via-[#08C7D6]/20 to-[#0696C8]/15 shadow-[0_0_32px_rgba(8,199,214,0.45),inset_0_0_22px_rgba(8,199,214,0.4)]" />
                  <div className="cosmic-holo-spin absolute inset-2 rounded-full border border-dashed border-cyan-300/65" />
                  <div className="cosmic-holo-spin absolute inset-6 rounded-full border-2 border-t-[#08C7D6] border-r-transparent border-b-[#0696C8] border-l-transparent" />
                </div>
              </div>

              <div className="space-y-1.5 max-w-md pt-1">
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#FFFFFF]">
                  {selectedCompanion.name}
                </h2>
                <p className="text-sm text-[#B8C6D9] leading-relaxed">
                  {selectedCompanion.description}
                </p>
              </div>

              {/* Cosmic Welcome Message Card */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`welcome-${selectedCompanion.id}`}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="w-full max-w-lg rounded-2xl bg-[#0A1233]/90 border border-[#08C7D6]/35 px-5 py-4 shadow-[0_8px_32px_rgba(8,199,214,0.16)]"
                >
                  <div className="flex items-start gap-3 text-left">
                    <MessageSquareHeart className="w-4 h-4 text-[#08C7D6] shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-[#08C7D6]">
                        {selectedCompanion.name} transmits
                      </p>
                      <p className="text-sm sm:text-base font-bold text-[#FFFFFF] leading-snug">
                        &ldquo;{selectedCompanion.welcomeMessage}&rdquo;
                      </p>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="relative flex flex-wrap items-center justify-between gap-2 text-xs text-[#B8C6D9] border-t border-[rgba(8,199,214,0.2)] pt-4">
              <span>24 cosmic companions across 4 constellations</span>
              <span className="tabular-nums text-[#08C7D6] font-semibold">
                {COMPANION_CHARACTERS.findIndex(c => c.id === selectedCompanion.id) + 1} / {COMPANION_CHARACTERS.length}
              </span>
            </div>
          </CosmicCard>
        </div>

        {/* FULL-WIDTH 24-COMPANION GALAXY GRID */}
        <CosmicCard id="companion-gallery" className="p-5 sm:p-7 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#FFFFFF]">
                Choose Your Companion Character
              </h2>
              <p className="text-sm text-[#B8C6D9] max-w-2xl">
                Select any of the 24 cosmic avatars below to preview their aura, greeting, and personality.
              </p>
            </div>

            <CosmicTabs
              tabs={CATEGORY_FILTER_TABS}
              activeTab={activeCategory}
              onChange={setActiveCategory}
              variant="pill"
              ariaLabel="Filter cosmic companion categories"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {visibleCompanions.map(char => {
              const isSelected = selectedCompanion.id === char.id;
              return (
                <motion.button
                  key={char.id}
                  type="button"
                  onClick={() => setSelectedCompanionId(char.id)}
                  whileHover={prefersReducedMotion ? undefined : { y: -5 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  aria-pressed={isSelected}
                  className={`group relative h-full flex flex-col items-center text-center rounded-2xl p-4 border backdrop-blur-lg transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08C7D6] ${
                    isSelected
                      ? 'bg-[#101B3D]/95 border-[#08C7D6] ring-2 ring-[#08C7D6]/80 shadow-[0_0_28px_rgba(8,199,214,0.35),0_0_18px_rgba(8,199,214,0.45)]'
                      : 'bg-[#101B3D]/75 hover:bg-[#17264D]/90 border-[rgba(8,199,214,0.24)] hover:border-cyan-400/60 hover:shadow-[0_12px_28px_rgba(8,199,214,0.18)]'
                  }`}
                >
                  <div className="w-full flex items-center justify-between mb-1.5">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-lg border transition-colors ${
                        isSelected
                          ? 'bg-[#08C7D6]/20 border-[#08C7D6]/60 text-[#08C7D6]'
                          : 'bg-[#0A1233]/80 border-[rgba(8,199,214,0.26)] text-[#08C7D6] group-hover:text-[#08C7D6] group-hover:border-cyan-400/40'
                      }`}
                      title={char.starTag}
                    >
                      <CosmicIcon icon={char.cosmicIcon} className="w-3.5 h-3.5" />
                    </span>

                    {isSelected ? (
                      <motion.span
                        initial={prefersReducedMotion ? false : { scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.16 }}
                        aria-label="Selected"
                        className="w-6 h-6 rounded-full bg-gradient-to-br from-[#08C7D6] to-[#0696C8] text-[#02023E] flex items-center justify-center shadow-[0_0_14px_rgba(8,199,214,0.65)]"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </motion.span>
                    ) : (
                      <span className="w-6 h-6" aria-hidden="true" />
                    )}
                  </div>

                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 mb-2.5 flex items-center justify-center shrink-0">
                    {isSelected && (
                      <div
                        aria-hidden="true"
                        className="cosmic-holo-spin absolute inset-0 rounded-full border-2 border-dashed border-[#08C7D6]/75 shadow-[0_0_18px_rgba(8,199,214,0.45)]"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-1.5 rounded-full bg-gradient-to-tr ${char.accent} blur-md transition-opacity duration-200 ${
                        isSelected ? 'opacity-95' : 'opacity-30 group-hover:opacity-75'
                      }`}
                    />
                    <img
                      src={char.image}
                      alt={`${char.name} companion avatar`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="relative w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(7,7,22,0.7)] group-hover:scale-110 transition-transform duration-200"
                    />
                  </div>

                  <div className="w-full space-y-1 flex-1 flex flex-col justify-start">
                    <p className="text-sm font-extrabold text-[#FFFFFF] truncate">
                      {char.name}
                    </p>
                    <p className="text-[11px] text-[#B8C6D9] leading-snug line-clamp-2">
                      {char.description}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </CosmicCard>
      </div>
    </AuthPageShell>
  );
};
