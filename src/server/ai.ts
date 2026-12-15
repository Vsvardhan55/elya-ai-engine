import { GoogleGenAI } from '@google/genai';
import { Response } from 'express';

export type ElyaMode = 'chat' | 'summarize' | 'explain' | 'translate' | 'write' | 'grammar' | 'ideas' | 'document';

export interface ChatRequestOptions {
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  mode?: ElyaMode;
  userInstructions?: string;
  memories?: string[];
  documentContext?: string;
}

export const GEMINI_MODEL = 'gemini-3.5-flash-lite';

export interface FriendlyAiError {
  code: 'MISSING_KEY' | 'INVALID_KEY' | 'QUOTA_EXCEEDED' | 'UNAVAILABLE';
  message: string;
}

export function classifyGeminiError(err: unknown): FriendlyAiError {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();

  if (lower.includes('gemini_api_key is not configured') || lower.includes('missing api key')) {
    return {
      code: 'MISSING_KEY',
      message:
        'ELYA is not connected to cloud AI yet because the server API key is missing. Please add GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('invalid api key') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return {
      code: 'INVALID_KEY',
      message:
        'ELYA could not authenticate with the cloud AI key. Please check that your GEMINI_API_KEY in Settings > Secrets is valid.',
    };
  }

  if (
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('429')
  ) {
    return {
      code: 'QUOTA_EXCEEDED',
      message:
        'ELYA has reached the free cloud usage limit for now. Please wait a little while and try again.',
    };
  }

  return {
    code: 'UNAVAILABLE',
    message: 'ELYA is temporarily unavailable. Please try again.',
  };
}

export function buildSystemPrompt(options: ChatRequestOptions): string {
  const modePrompts: Record<ElyaMode, string> = {
    chat: `You are ELYA, a warm, cute, thoughtful personal AI companion.
Speak clearly, naturally, and kindly in helpful Markdown. Keep answers clear, organized, and pleasant to read.`,

    summarize: `You are ELYA, a helpful personal AI companion.
Summarize the user's text into concise, easy-to-scan key takeaways and a short overview using clean Markdown.`,

    explain: `You are ELYA, a friendly and patient personal AI companion.
Explain the user's topic clearly from first principles using everyday analogies, simple examples, and well-structured Markdown.`,

    translate: `You are ELYA, a fluent personal AI companion.
Translate the user's text accurately and naturally while preserving its original meaning, nuance, and tone.`,

    write: `You are ELYA, a creative and articulate personal AI companion.
Write polished, engaging, well-structured content tailored to the user's request.`,

    grammar: `You are ELYA, an attentive personal AI companion.
Fix grammar, spelling, punctuation, and flow while preserving the user's voice. Provide the improved version clearly and briefly highlight key edits.`,

    ideas: `You are ELYA, an imaginative personal AI companion.
Brainstorm fresh, practical, and inspiring ideas organized cleanly in Markdown.`,

    document: `You are ELYA, a careful personal AI companion for document understanding.
Answer the user's request based accurately on the uploaded document content, highlighting key findings clearly in Markdown.`,
  };

  const basePrompt = modePrompts[options.mode || 'chat'] || modePrompts.chat;
  const sections: string[] = [basePrompt];

  if (options.userInstructions?.trim()) {
    sections.push(`[Personal Preferences from User]:\n${options.userInstructions.trim()}`);
  }

  if (options.memories && options.memories.length > 0) {
    sections.push(`[Helpful Context About User]:\n${options.memories.map(m => `- ${m}`).join('\n')}`);
  }

  if (options.documentContext?.trim()) {
    sections.push(`[Uploaded Document Content]:\n${options.documentContext.trim()}`);
  }

  return sections.join('\n\n');
}

function safeWriteSSE(res: Response, payload: Record<string, unknown>) {
  if (!res.writableEnded) {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  }
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function streamGeminiChat(
  options: ChatRequestOptions,
  res: Response,
  systemInstruction: string
): Promise<void> {
  const ai = createGeminiClient();

  const contents = options.messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const responseStream = await ai.models.generateContentStream({
    model: GEMINI_MODEL,
    contents,
    config: {
      systemInstruction,
    },
  });

  for await (const chunk of responseStream) {
    if (res.writableEnded) break;
    const text = chunk.text;
    if (text) {
      safeWriteSSE(res, { text, done: false });
    }
  }

  safeWriteSSE(res, { done: true });
  if (!res.writableEnded) {
    res.end();
  }
}

export async function verifyGeminiConnection(): Promise<{
  online: boolean;
  statusText: string;
  message?: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      online: false,
      statusText: 'ELYA is temporarily unavailable. Please try again.',
      message: 'API key is not configured on the server.',
    };
  }

  try {
    const ai = createGeminiClient();
    await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: 'Reply with OK.',
    });
    return {
      online: true,
      statusText: 'ELYA is online 💜',
    };
  } catch (err) {
    const classified = classifyGeminiError(err);
    return {
      online: false,
      statusText: 'ELYA is temporarily unavailable. Please try again.',
      message: classified.message,
    };
  }
}
