import { GoogleGenAI } from '@google/genai';
import { Response } from 'express';

export type ElyaMode =
  | 'chat'
  | 'write'
  | 'grammar'
  | 'rewrite'
  | 'email'
  | 'captions'
  | 'explain'
  | 'summarize'
  | 'translate'
  | 'study_notes'
  | 'ideas'
  | 'document'
  | 'extract'
  | 'organize';

export interface ChatRequestOptions {
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  mode?: ElyaMode;
  userInstructions?: string;
  memories?: string[];
  documentContext?: string;
  language?: string;
  responseStyle?: 'balanced' | 'concise' | 'detailed';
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
        'ELYA cannot connect right now because the server API key is missing. Ask the site administrator to set GEMINI_API_KEY in the server environment or Settings > Secrets.',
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
        'ELYA could not sign in to the cloud AI key. Ask the administrator to verify GEMINI_API_KEY on the server.',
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

  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('aborted')) {
    return {
      code: 'UNAVAILABLE',
      message: 'ELYA is taking a little break. Please try again soon. 💜',
    };
  }

  return {
    code: 'UNAVAILABLE',
    message: 'ELYA is taking a little break. Please try again soon. 💜',
  };
}

export function buildSystemPrompt(options: ChatRequestOptions): string {
  const personality = `You are ELYA 💜 — a warm, friendly, intelligent, patient, and slightly playful personal AI companion.
Communicate naturally and clearly using helpful Markdown (headings, lists, tables, links, and code blocks when relevant).
Use emojis naturally and moderately—never overdo them or sound childish.
Give clear, helpful answers without unnecessary long filler unless depth is requested, and explain technical concepts simply when asked.`;

  const modePrompts: Record<ElyaMode, string> = {
    chat: `${personality}
Remember helpful context from the conversation and respond thoughtfully like a caring companion.`,

    write: `${personality}
Write polished, engaging, well-structured content tailored to the user's goal and tone.`,

    grammar: `${personality}
Correct grammar, spelling, punctuation, and awkward phrasing while preserving the user's natural voice. Present the polished version first, then briefly list the main improvements.`,

    rewrite: `${personality}
Rewrite the user's text to sound clearer, smoother, and more impactful while keeping the core message intact.`,

    email: `${personality}
Draft a clear, natural, well-structured email with a helpful subject line and polite opening/closing appropriate to the situation.`,

    captions: `${personality}
Create catchy, natural, creative social captions with a few varied tone options for the user to choose from.`,

    explain: `${personality}
Explain the topic clearly from the basics using simple language, relatable everyday examples, and clean structure.`,

    summarize: `${personality}
Summarize the provided text into clear, easy-to-scan key takeaways and a short overview.`,

    translate: `${personality}
Translate the provided text accurately and naturally, preserving tone, idioms, and meaning.`,

    study_notes: `${personality}
Turn the topic or material into organized study notes with key concepts, quick bullet takeaways, and memorable summaries.`,

    ideas: `${personality}
Brainstorm fresh, practical, and creative ideas organized cleanly so the user can pick favorites easily.`,

    document: `${personality}
Analyze the uploaded document carefully and answer the user's question accurately based strictly on its content. Do not invent facts that are not in the document.`,

    extract: `${personality}
Extract the most important facts, action items, dates, names, or key points into a clean, scannable structured format (lists or a Markdown table).`,

    organize: `${personality}
Organize the user's scattered notes, tasks, or ideas into clean categories, clear headings, and actionable structure.`,
  };

  const basePrompt = modePrompts[options.mode || 'chat'] || modePrompts.chat;
  const sections: string[] = [basePrompt];

  if (options.language && options.language !== 'English') {
    sections.push(
      `[Language Preference]: Respond in ${options.language} unless the user asks for another language.`
    );
  }

  if (options.responseStyle === 'concise') {
    sections.push(`[Response Style]: Keep replies extra concise, direct, and scannable.`);
  } else if (options.responseStyle === 'detailed') {
    sections.push(`[Response Style]: Provide thorough, well-explained, detailed answers with helpful examples.`);
  }

  if (options.userInstructions?.trim()) {
    sections.push(`[Personal Instructions from User]:\n${options.userInstructions.trim()}`);
  }

  if (options.memories && options.memories.length > 0) {
    sections.push(`[Saved User Preferences & Context]:\n${options.memories.map(m => `- ${m}`).join('\n')}`);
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

const GEMINI_TIMEOUT_MS = 45000;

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

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const responseStream = await ai.models.generateContentStream({
      model: GEMINI_MODEL,
      contents,
      config: {
        systemInstruction,
        abortSignal: controller.signal,
      },
    });

    for await (const chunk of responseStream) {
      if (res.writableEnded || controller.signal.aborted) break;
      const text = chunk.text;
      if (text) {
        safeWriteSSE(res, { text, done: false });
      }
    }

    safeWriteSSE(res, { done: true });
    if (!res.writableEnded) {
      res.end();
    }
  } finally {
    clearTimeout(timer);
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
      statusText: 'Connection unavailable. Please try again.',
      message: 'API key is not configured on the server.',
    };
  }

  try {
    const ai = createGeminiClient();
    await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: 'Reply with OK.',
      config: {
        abortSignal: AbortSignal.timeout(12000),
      },
    });
    return {
      online: true,
      statusText: 'ELYA is online 💜',
    };
  } catch (err) {
    const classified = classifyGeminiError(err);
    return {
      online: false,
      statusText: 'Connection unavailable. Please try again.',
      message: classified.message,
    };
  }
}
