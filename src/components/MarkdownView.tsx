import React, { useState } from 'react';
import { Check, Copy, Code2 } from 'lucide-react';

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
          codeLanguage = line.slice(3).trim() || 'text';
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
          <h3 key={`h3-${i}`} className="text-base font-extrabold text-cta mt-4 mb-1.5 tracking-tight">
            {formatInline(line.slice(4))}
          </h3>
        );
        continue;
      }
      if (line.startsWith('## ')) {
        parts.push(
          <h2 key={`h2-${i}`} className="text-lg font-black text-ink mt-5 mb-2 tracking-tight border-b border-edge pb-1.5">
            {formatInline(line.slice(3))}
          </h2>
        );
        continue;
      }
      if (line.startsWith('# ')) {
        parts.push(
          <h1 key={`h1-${i}`} className="text-xl font-black text-ink mt-5 mb-2.5 tracking-tight">
            {formatInline(line.slice(2))}
          </h1>
        );
        continue;
      }

      if (line.startsWith('> ')) {
        parts.push(
          <blockquote key={`quote-${i}`} className="border border-edge bg-elevated/80 px-3.5 py-2 my-2.5 text-ink italic rounded-xl">
            {formatInline(line.slice(2))}
          </blockquote>
        );
        continue;
      }

      if (line.startsWith('- ') || line.startsWith('* ')) {
        parts.push(
          <div key={`li-${i}`} className="flex items-start gap-2.5 my-1 text-ink">
            <span className="text-cta font-bold mt-0.5 select-none text-sm">•</span>
            <span className="flex-1 leading-relaxed">{formatInline(line.slice(2))}</span>
          </div>
        );
        continue;
      }

      const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
      if (numMatch) {
        parts.push(
          <div key={`oli-${i}`} className="flex items-start gap-2.5 my-1 text-ink">
            <span className="text-cta font-mono text-xs mt-1 select-none font-bold w-5 text-right tabular-nums">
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
        <p key={`p-${i}`} className="my-1.5 leading-relaxed text-ink">
          {formatInline(line)}
        </p>
      );
    }

    if (inCodeBlock && codeBuffer.length > 0) {
      parts.push(
        <CodeBlock
          key="code-unclosed"
          code={codeBuffer.join('\n')}
          language={codeLanguage || 'text'}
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
          className="px-1.5 py-0.5 text-[13px] bg-elevated border border-edge rounded-md font-mono text-cta font-semibold select-text"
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
        <strong key={`bold-${keyIndex++}`} className="font-extrabold text-ink">
          {boldMatch[1]}
        </strong>
      );
      remaining = remaining.slice(boldMatch[0].length);
      continue;
    }

    const italicMatch = remaining.match(/^\*([^*]+)\*/);
    if (italicMatch) {
      tokens.push(
        <em key={`italic-${keyIndex++}`} className="italic text-ink-muted">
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

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lines = code.split('\n');

  return (
    <div className="my-3.5 rounded-2xl overflow-hidden border border-edge bg-canvas shadow-xs">
      <div className="flex items-center justify-between px-3.5 py-2 bg-elevated border-b border-edge text-xs text-ink-muted">
        <div className="flex items-center gap-2">
          <Code2 className="w-3.5 h-3.5 text-cta" />
          <span className="font-mono text-ink uppercase text-[11px] font-bold tracking-wider">
            {language}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[11px] tabular-nums">{lines.length} lines</span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface hover:bg-hover text-ink border border-edge text-xs font-semibold transition-colors cursor-pointer"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-700 dark:text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 text-cta" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <div className="p-3.5 overflow-x-auto text-[13px] font-mono leading-relaxed select-text">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((codeLine, idx) => (
              <tr key={idx} className="hover:bg-elevated/50 transition-colors">
                <td className="w-9 pr-3 text-right select-none text-ink-muted/70 text-xs font-mono align-top py-0.5 tabular-nums">
                  {idx + 1}
                </td>
                <td className="text-ink py-0.5 whitespace-pre font-mono">
                  {highlightSyntax(codeLine)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const KEYWORD_SPLIT_RE = /\b(const|let|var|function|return|import|export|from|class|extends|interface|type|async|await|if|else|for|while|try|catch|def|print|True|False|None)\b/g;
const KEYWORD_MATCH_RE = /^(const|let|var|function|return|import|export|from|class|extends|interface|type|async|await|if|else|for|while|try|catch|def|print|True|False|None)$/;
const STRING_SPLIT_RE = /(["'`][^"'`]*["'`])/g;
const COMMENT_LINE_RE = /^\s*(\/\/|#)/;

function highlightSyntax(line: string): React.ReactNode {
  if (COMMENT_LINE_RE.test(line)) {
    return <span className="text-ink-muted italic">{line}</span>;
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
            <span key={pIdx} className="text-teal-700 dark:text-emerald-300">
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
                  <span key={sIdx} className="text-cta font-semibold">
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
