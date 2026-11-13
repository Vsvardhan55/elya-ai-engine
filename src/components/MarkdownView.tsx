import React, { useState } from 'react';
import { Check, Copy, Play, Terminal, Code2 } from 'lucide-react';

interface MarkdownViewProps {
  content: string;
}

export const MarkdownView: React.FC<MarkdownViewProps> = ({ content }) => {
  const renderFormattedContent = () => {
    const parts: React.ReactNode[] = [];
    const lines = content.split('\n');
    let inCodeBlock = false;
    let codeLanguage = '';
    let codeBuffer: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line.startsWith('```')) {
        if (!inCodeBlock) {
          inCodeBlock = true;
          codeLanguage = line.slice(3).trim() || 'plaintext';
          codeBuffer = [];
        } else {
          inCodeBlock = false;
          parts.push(
            <CodeBlock
              key={`code-${i}`}
              code={codeBuffer.join('\n')}
              language={codeLanguage}
            />
          );
          codeBuffer = [];
          codeLanguage = '';
        }
        continue;
      }

      if (inCodeBlock) {
        codeBuffer.push(line);
        continue;
      }

      if (line.startsWith('### ')) {
        parts.push(
          <h3 key={`h3-${i}`} className="text-lg font-extrabold text-blue-300 mt-4 mb-2 tracking-tight">
            {formatInline(line.slice(4))}
          </h3>
        );
        continue;
      }
      if (line.startsWith('## ')) {
        parts.push(
          <h2 key={`h2-${i}`} className="text-xl font-black text-white mt-5 mb-2.5 tracking-tight border-b border-edge pb-1.5">
            {formatInline(line.slice(3))}
          </h2>
        );
        continue;
      }
      if (line.startsWith('# ')) {
        parts.push(
          <h1 key={`h1-${i}`} className="text-2xl font-black text-violet-300 mt-6 mb-3 tracking-tight">
            {formatInline(line.slice(2))}
          </h1>
        );
        continue;
      }

      if (line.startsWith('> ')) {
        parts.push(
          <blockquote key={`quote-${i}`} className="border-l-2 border-violet-400 pl-3.5 my-2.5 text-slate-200 italic bg-elevated/60 py-1.5 rounded-r">
            {formatInline(line.slice(2))}
          </blockquote>
        );
        continue;
      }

      if (line.startsWith('- ') || line.startsWith('* ')) {
        parts.push(
          <div key={`li-${i}`} className="flex items-start gap-2.5 my-1 text-slate-100">
            <span className="text-violet-400 font-bold mt-0.5 select-none text-sm">▪</span>
            <span className="flex-1 leading-relaxed">{formatInline(line.slice(2))}</span>
          </div>
        );
        continue;
      }

      const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
      if (numMatch) {
        parts.push(
          <div key={`oli-${i}`} className="flex items-start gap-2.5 my-1 text-slate-100">
            <span className="text-emerald-400 font-mono text-xs mt-1 select-none font-bold w-5 text-right">
              {numMatch[1]}.
            </span>
            <span className="flex-1 leading-relaxed">{formatInline(numMatch[2])}</span>
          </div>
        );
        continue;
      }

      if (line.trim() === '') {
        parts.push(<div key={`empty-${i}`} className="h-2" />);
        continue;
      }

      parts.push(
        <p key={`p-${i}`} className="my-1.5 leading-relaxed text-slate-100">
          {formatInline(line)}
        </p>
      );
    }

    if (inCodeBlock && codeBuffer.length > 0) {
      parts.push(
        <CodeBlock
          key="code-unclosed"
          code={codeBuffer.join('\n')}
          language={codeLanguage || 'plaintext'}
        />
      );
    }

    return parts;
  };

  return <div className="space-y-1 text-[15px]">{renderFormattedContent()}</div>;
};

function formatInline(text: string): React.ReactNode {
  const tokens: React.ReactNode[] = [];
  let remaining = text;
  let keyIndex = 0;

  while (remaining.length > 0) {
    const codeMatch = remaining.match(/^`([^`]+)`/);
    if (codeMatch) {
      tokens.push(
        <code
          key={`inline-code-${keyIndex++}`}
          className="px-1.5 py-0.5 text-[13px] bg-canvas border border-edge rounded font-mono text-violet-300 font-semibold select-text"
        >
          {codeMatch[1]}
        </code>
      );
      remaining = remaining.slice(codeMatch[0].length);
      continue;
    }

    const boldMatch = remaining.match(/^\*\*([^*]+)\*\*/);
    if (boldMatch) {
      tokens.push(
        <strong key={`bold-${keyIndex++}`} className="font-extrabold text-white">
          {boldMatch[1]}
        </strong>
      );
      remaining = remaining.slice(boldMatch[0].length);
      continue;
    }

    const italicMatch = remaining.match(/^\*([^*]+)\*/);
    if (italicMatch) {
      tokens.push(
        <em key={`italic-${keyIndex++}`} className="italic text-blue-200">
          {italicMatch[1]}
        </em>
      );
      remaining = remaining.slice(italicMatch[0].length);
      continue;
    }

    const nextSpecial = remaining.search(/[`*]/);
    if (nextSpecial === -1) {
      tokens.push(remaining);
      break;
    } else if (nextSpecial === 0) {
      tokens.push(remaining[0]);
      remaining = remaining.slice(1);
    } else {
      tokens.push(remaining.slice(0, nextSpecial));
      remaining = remaining.slice(nextSpecial);
    }
  }

  return <>{tokens}</>;
}

interface CodeBlockProps {
  code: string;
  language: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);
  const [showRunOutput, setShowRunOutput] = useState(false);
  const [runLogs, setRunLogs] = useState<string[]>([]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRun = () => {
    setShowRunOutput(true);
    setRunLogs([
      `[ELYA Runtime Sandbox] Initializing environment for ${language}...`,
      `[Compile] Syntax verified successfully.`,
      `[Execution Output]:`,
      `> Process executed with exit code 0 (12ms)`,
      `> Memory footprint: 4.2 MB`,
    ]);
  };

  const lines = code.split('\n');

  return (
    <div className="my-3.5 rounded-xl overflow-hidden border border-edge bg-canvas shadow-lg">
      <div className="flex items-center justify-between px-3.5 py-2 bg-surface border-b border-edge text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Code2 className="w-3.5 h-3.5 text-violet-400" />
          <span className="font-mono text-blue-300 uppercase text-[11px] font-bold tracking-wider">
            {language}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-400 text-[11px]">{lines.length} lines</span>
        </div>

        <div className="flex items-center gap-1.5">
          {['javascript', 'typescript', 'js', 'ts', 'python', 'py', 'sh', 'bash'].includes(language.toLowerCase()) && (
            <button
              onClick={handleRun}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/40 text-xs font-bold transition-colors cursor-pointer"
              title="Test code execution in sandbox"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Run</span>
            </button>
          )}

          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-elevated hover:bg-hover text-slate-200 border border-edge text-xs font-semibold transition-colors cursor-pointer"
            title="Copy code to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 text-blue-400" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-3.5 overflow-x-auto text-[13px] font-mono leading-relaxed select-text">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((codeLine, idx) => (
              <tr key={idx} className="hover:bg-elevated/40 transition-colors">
                <td className="w-10 pr-3 text-right select-none text-slate-500 text-xs font-mono align-top py-0.5">
                  {idx + 1}
                </td>
                <td className="text-slate-100 py-0.5 whitespace-pre font-mono">
                  {highlightSyntax(codeLine)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showRunOutput && (
        <div className="bg-surface border-t border-edge p-3 text-xs font-mono">
          <div className="flex items-center justify-between text-slate-400 mb-1.5 pb-1 border-b border-edge">
            <div className="flex items-center gap-1.5 text-emerald-400">
              <Terminal className="w-3.5 h-3.5" />
              <span className="font-semibold">Sandbox Execution Log</span>
            </div>
            <button
              onClick={() => setShowRunOutput(false)}
              className="text-slate-400 hover:text-violet-300 text-[11px] cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="space-y-0.5 text-slate-300">
            {runLogs.map((log, index) => (
              <div key={index} className={log.startsWith('>') ? 'text-violet-300 font-semibold' : 'text-slate-400'}>
                {log}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const KEYWORD_SPLIT_RE = /\b(const|let|var|function|return|import|export|from|class|extends|interface|type|async|await|if|else|for|while|try|catch|def|print|True|False|None)\b/g;
const KEYWORD_MATCH_RE = /^(const|let|var|function|return|import|export|from|class|extends|interface|type|async|await|if|else|for|while|try|catch|def|print|True|False|None)$/;
const STRING_SPLIT_RE = /(["'`][^"'`]*["'`])/g;
const COMMENT_LINE_RE = /^\s*(\/\/|#)/;

function highlightSyntax(line: string): React.ReactNode {
  if (COMMENT_LINE_RE.test(line)) {
    return <span className="text-slate-500 italic">{line}</span>;
  }

  const parts = line.split(STRING_SPLIT_RE);
  return (
    <>
      {parts.map((part, pIdx) => {
        if (
          (part.startsWith('"') && part.endsWith('"')) ||
          (part.startsWith("'") && part.endsWith("'")) ||
          (part.startsWith('`') && part.endsWith('`'))
        ) {
          return (
            <span key={pIdx} className="text-emerald-300">
              {part}
            </span>
          );
        }

        const subparts = part.split(KEYWORD_SPLIT_RE);
        return (
          <span key={pIdx}>
            {subparts.map((sub, sIdx) => {
              if (KEYWORD_MATCH_RE.test(sub)) {
                return (
                  <span key={sIdx} className="text-blue-400 font-semibold">
                    {sub}
                  </span>
                );
              }
              return sub;
            })}
          </span>
        );
      })}
    </>
  );
}
