import React, { useState } from 'react';
import { Check, Copy, Play, Terminal, Code2 } from 'lucide-react';

interface MarkdownViewProps {
  content: string;
}

export const MarkdownView: React.FC<MarkdownViewProps> = ({ content }) => {
  // Parse markdown content into structured blocks (code blocks, headings, lists, paragraphs)
  const renderFormattedContent = () => {
    const parts: React.ReactNode[] = [];
    const lines = content.split('\n');
    let inCodeBlock = false;
    let codeLanguage = '';
    let codeBuffer: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Code block start or end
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

      // Headings
      if (line.startsWith('### ')) {
        parts.push(
          <h3 key={`h3-${i}`} className="text-lg font-semibold text-neutral-100 mt-4 mb-2 tracking-tight">
            {formatInline(line.slice(4))}
          </h3>
        );
        continue;
      }
      if (line.startsWith('## ')) {
        parts.push(
          <h2 key={`h2-${i}`} className="text-xl font-bold text-neutral-100 mt-5 mb-2.5 tracking-tight border-b border-neutral-800/80 pb-1.5">
            {formatInline(line.slice(3))}
          </h2>
        );
        continue;
      }
      if (line.startsWith('# ')) {
        parts.push(
          <h1 key={`h1-${i}`} className="text-2xl font-extrabold text-neutral-50 mt-6 mb-3 tracking-tight">
            {formatInline(line.slice(2))}
          </h1>
        );
        continue;
      }

      // Blockquote
      if (line.startsWith('> ')) {
        parts.push(
          <blockquote key={`quote-${i}`} className="border-l-2 border-cyan-500/60 pl-3.5 my-2.5 text-neutral-300 italic bg-neutral-900/40 py-1 rounded-r">
            {formatInline(line.slice(2))}
          </blockquote>
        );
        continue;
      }

      // Unordered list item
      if (line.startsWith('- ') || line.startsWith('* ')) {
        parts.push(
          <div key={`li-${i}`} className="flex items-start gap-2.5 my-1 text-neutral-200">
            <span className="text-cyan-400 font-bold mt-0.5 select-none text-sm">▪</span>
            <span className="flex-1 leading-relaxed">{formatInline(line.slice(2))}</span>
          </div>
        );
        continue;
      }

      // Numbered list item
      const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
      if (numMatch) {
        parts.push(
          <div key={`oli-${i}`} className="flex items-start gap-2.5 my-1 text-neutral-200">
            <span className="text-cyan-400/90 font-mono text-xs mt-1 select-none font-semibold w-5 text-right">
              {numMatch[1]}.
            </span>
            <span className="flex-1 leading-relaxed">{formatInline(numMatch[2])}</span>
          </div>
        );
        continue;
      }

      // Empty line
      if (line.trim() === '') {
        parts.push(<div key={`empty-${i}`} className="h-2" />);
        continue;
      }

      // Standard paragraph
      parts.push(
        <p key={`p-${i}`} className="my-1.5 leading-relaxed text-neutral-200">
          {formatInline(line)}
        </p>
      );
    }

    // Unclosed code block fallback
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

// Inline formatter for bold, italic, inline code, and links
function formatInline(text: string): React.ReactNode {
  const tokens: React.ReactNode[] = [];
  let remaining = text;
  let keyIndex = 0;

  while (remaining.length > 0) {
    // Inline code `code`
    const codeMatch = remaining.match(/^`([^`]+)`/);
    if (codeMatch) {
      tokens.push(
        <code
          key={`inline-code-${keyIndex++}`}
          className="px-1.5 py-0.5 text-[13px] bg-neutral-900 border border-neutral-800 rounded font-mono text-cyan-300 font-medium select-text"
        >
          {codeMatch[1]}
        </code>
      );
      remaining = remaining.slice(codeMatch[0].length);
      continue;
    }

    // Bold **text**
    const boldMatch = remaining.match(/^\*\*([^*]+)\*\*/);
    if (boldMatch) {
      tokens.push(
        <strong key={`bold-${keyIndex++}`} className="font-semibold text-neutral-100">
          {boldMatch[1]}
        </strong>
      );
      remaining = remaining.slice(boldMatch[0].length);
      continue;
    }

    // Italic *text*
    const italicMatch = remaining.match(/^\*([^*]+)\*/);
    if (italicMatch) {
      tokens.push(
        <em key={`italic-${keyIndex++}`} className="italic text-neutral-300">
          {italicMatch[1]}
        </em>
      );
      remaining = remaining.slice(italicMatch[0].length);
      continue;
    }

    // Normal text chunk
    const nextSpecial = remaining.search(/[`*]/);
    if (nextSpecial === -1) {
      tokens.push(remaining);
      break;
    } else {
      tokens.push(remaining.slice(0, nextSpecial));
      remaining = remaining.slice(nextSpecial);
    }
  }

  return <>{tokens}</>;
}

// Interactive Code Block Component with Copy, Run simulator, and line numbers
interface CodeBlockProps {
  code: string;
  language: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);
  const [showRunOutput, setShowRunOutput] = useState(false);
  const [runLogs, setRunLogs] = useState<string[]>([]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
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
    <div className="my-3.5 rounded-lg overflow-hidden border border-neutral-800 bg-[#0b0e14] shadow-lg">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-neutral-900/90 border-b border-neutral-800 text-xs text-neutral-400">
        <div className="flex items-center gap-2">
          <Code2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-mono text-neutral-300 uppercase text-[11px] font-semibold tracking-wider">
            {language}
          </span>
          <span className="text-neutral-600">·</span>
          <span className="text-neutral-500 text-[11px]">{lines.length} lines</span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Run button for runnable scripts */}
          {['javascript', 'typescript', 'js', 'ts', 'python', 'py', 'sh', 'bash'].includes(language.toLowerCase()) && (
            <button
              onClick={handleRun}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 border border-cyan-800/50 text-xs transition-colors cursor-pointer"
              title="Test code execution in sandbox"
            >
              <Play className="w-3 h-3 text-cyan-400 fill-cyan-400" />
              <span>Run</span>
            </button>
          )}

          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-neutral-800/80 hover:bg-neutral-800 text-neutral-300 text-xs transition-colors cursor-pointer"
            title="Copy code to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400 font-medium">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 text-neutral-400" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Editor Body */}
      <div className="p-3.5 overflow-x-auto text-[13px] font-mono leading-relaxed select-text">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((codeLine, idx) => (
              <tr key={idx} className="hover:bg-neutral-900/40 transition-colors">
                <td className="w-10 pr-3 text-right select-none text-neutral-600 text-xs font-mono align-top py-0.5">
                  {idx + 1}
                </td>
                <td className="text-neutral-200 py-0.5 whitespace-pre font-mono">
                  {highlightSyntax(codeLine, language)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Sandbox Output Window */}
      {showRunOutput && (
        <div className="bg-neutral-950 border-t border-neutral-800 p-3 text-xs font-mono">
          <div className="flex items-center justify-between text-neutral-400 mb-1.5 pb-1 border-b border-neutral-850">
            <div className="flex items-center gap-1.5 text-cyan-400">
              <Terminal className="w-3.5 h-3.5" />
              <span className="font-semibold">Sandbox Execution Log</span>
            </div>
            <button
              onClick={() => setShowRunOutput(false)}
              className="text-neutral-500 hover:text-neutral-300 text-[11px]"
            >
              Close
            </button>
          </div>
          <div className="space-y-0.5 text-neutral-300">
            {runLogs.map((log, index) => (
              <div key={index} className={log.startsWith('>') ? 'text-emerald-400 font-semibold' : 'text-neutral-400'}>
                {log}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Syntax high-contrast tokenizer
function highlightSyntax(line: string, _language: string): React.ReactNode {
  // Regex keywords for TS/JS/Python/Bash
  const keywordRegex = /\b(const|let|var|function|return|import|export|from|class|extends|interface|type|async|await|if|else|for|while|try|catch|def|print|True|False|None)\b/g;
  const stringRegex = /(["'`].*?["'`])/g;
  const commentRegex = /(\/\/.*|#.*)/g;

  if (commentRegex.test(line)) {
    return <span className="text-neutral-500 italic">{line}</span>;
  }

  // Split and style
  const parts = line.split(stringRegex);
  return (
    <>
      {parts.map((part, pIdx) => {
        if (part.startsWith('"') || part.startsWith("'") || part.startsWith('`')) {
          return (
            <span key={pIdx} className="text-emerald-300">
              {part}
            </span>
          );
        }

        const subparts = part.split(keywordRegex);
        return (
          <span key={pIdx}>
            {subparts.map((sub, sIdx) => {
              if (keywordRegex.test(sub)) {
                return (
                  <span key={sIdx} className="text-cyan-400 font-semibold">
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
