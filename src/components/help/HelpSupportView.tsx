import React, { useState } from 'react';
import {
  FileText,
  KeyRound,
  Keyboard,
  Mic,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { AiStatus } from '../../types';
import { Badge, Button, Card } from '../ui';

interface HelpSupportViewProps {
  aiStatus: AiStatus;
  onCheckAiStatus: () => Promise<void>;
}

const SHORTCUTS = [
  { keys: 'Ctrl / Cmd + K', label: 'Start a new conversation' },
  { keys: 'Ctrl / Cmd + Shift + E', label: 'Toggle quick voice assistant' },
  { keys: 'Enter', label: 'Send message in chat composer' },
  { keys: 'Shift + Enter', label: 'Insert a new line' },
  { keys: 'Esc', label: 'Close open dialogs or dropdowns' },
];

export const HelpSupportView: React.FC<HelpSupportViewProps> = ({
  aiStatus,
  onCheckAiStatus,
}) => {
  const [checking, setChecking] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    try {
      await onCheckAiStatus();
    } finally {
      setChecking(false);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-[#FFFFFF]">Help & Support</h2>
          <p className="text-sm text-[#B8C6D9]">
            Quick guides, keyboard shortcuts, and connection troubleshooting for ELYA AI.
          </p>
        </div>

        <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-[#FFFFFF]">Cloud AI Connection</p>
              <Badge variant={aiStatus.online ? 'success' : 'danger'}>
                {aiStatus.online ? 'Online' : 'Unavailable'}
              </Badge>
            </div>
            <p className="text-xs text-[#B8C6D9]">{aiStatus.statusText}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={handleCheck} disabled={checking}>
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking...' : 'Check Connection'}</span>
          </Button>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-[#08C7D6]">
              <KeyRound className="w-4 h-4" />
              <h3 className="text-sm font-semibold text-[#FFFFFF]">8-Character Access ID</h3>
            </div>
            <p className="text-xs text-[#B8C6D9] leading-relaxed">
              Your Access ID contains 8 unique characters (letters A–Z and digits 0–9 with no repeats). You can sign in using either your email address or your Access ID along with your password.
            </p>
          </Card>

          <Card className="p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-[#08C7D6]">
              <Sparkles className="w-4 h-4" />
              <h3 className="text-sm font-semibold text-[#FFFFFF]">25 AI Tools</h3>
            </div>
            <p className="text-xs text-[#B8C6D9] leading-relaxed">
              Browse Writing, Learning, Productivity, Code & Tech, and Daily Life tools. Pin your favorites and continue any tool output directly inside an active conversation.
            </p>
          </Card>

          <Card className="p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-[#08C7D6]">
              <Mic className="w-4 h-4" />
              <h3 className="text-sm font-semibold text-[#FFFFFF]">Voice Studio</h3>
            </div>
            <p className="text-xs text-[#B8C6D9] leading-relaxed">
              Use browser speech recognition to dictate prompts hands-free, pick from available system voices, adjust rate and pitch, or type messages for spoken playback.
            </p>
          </Card>

          <Card className="p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-[#08C7D6]">
              <FileText className="w-4 h-4" />
              <h3 className="text-sm font-semibold text-[#FFFFFF]">Documents</h3>
            </div>
            <p className="text-xs text-[#B8C6D9] leading-relaxed">
              Upload PDF, TXT, Markdown, CSV, JSON, or source code files up to 5 MB. Attach any document in Chat or use Analyze Documents inside AI Tools.
            </p>
          </Card>
        </div>

        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#08C7D6]" />
            <h3 className="text-sm font-semibold text-[#FFFFFF]">Keyboard Shortcuts</h3>
          </div>
          <div className="divide-y divide-[rgba(184,198,217,0.10)]">
            {SHORTCUTS.map(s => (
              <div key={s.keys} className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-xs text-[#B8C6D9]">{s.label}</span>
                <kbd className="px-2 py-1 rounded-md bg-[#0A1233] border border-[rgba(8,199,214,0.2)] text-[11px] font-mono text-[#FFFFFF] whitespace-nowrap">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </main>
  );
};
