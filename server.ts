import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import {
  db,
  User,
  Conversation,
  Message,
  MemoryItem,
  DocumentItem,
  isValidAccessId,
  generateUniqueAccessId,
} from './src/server/db.js';
import {
  buildSystemPrompt,
  classifyGeminiError,
  ElyaMode,
  streamGeminiChat,
  verifyGeminiConnection,
} from './src/server/ai.js';

if (process.env.ELYA_ENV_PATH && fs.existsSync(process.env.ELYA_ENV_PATH)) {
  dotenv.config({ path: process.env.ELYA_ENV_PATH });
}
dotenv.config();

let currentDir = process.cwd();
try {
  if (typeof __dirname !== 'undefined') {
    currentDir = __dirname;
  } else if (import.meta && import.meta.url) {
    currentDir = path.dirname(fileURLToPath(import.meta.url));
  }
} catch {
  currentDir = process.cwd();
}

function getArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const prefix = `${flag}=`;
  const eqArg = process.argv.find(a => a.startsWith(prefix));
  return eqArg ? eqArg.slice(prefix.length) : undefined;
}

const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const isProd = process.env.NODE_ENV === 'production';
const cliPort = getArgValue('--port');
const cliHost = getArgValue('--host') || (process.env.ELYA_ELECTRON === '1' ? '127.0.0.1' : '0.0.0.0');
const PORT = parseInt(
  cliPort || process.env.ELYA_PORT || (isProd ? process.env.PORT : process.env.APP_PORT) || '3000',
  10
);

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_DOC_EXTENSIONS = new Set([
  '.pdf',
  '.txt',
  '.md',
  '.markdown',
  '.csv',
  '.json',
  '.ts',
  '.js',
  '.py',
  '.html',
]);

function isSafeAvatarUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/')) return true;
  if (trimmed.startsWith('https://')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return trimmed.length < 300000;
  return false;
}

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

export interface AuthRequest extends Request {
  user?: User;
}

function getDefaultWorkspaceUser(): User | undefined {
  return db.users.find(u => u.email === 'demo@elya.ai') || db.users[0];
}

function authMiddleware(req: AuthRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = getDefaultWorkspaceUser();
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
    const foundUser = db.users.find(u => u.id === decoded.id);
    req.user = foundUser || getDefaultWorkspaceUser();
  } catch {
    req.user = getDefaultWorkspaceUser();
  }
  next();
}

// ==================== AUTH ROUTES ====================
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { name, email, password, accessId, avatar, companionId, companionName } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string' || !email.trim() || !password || !name.trim()) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (db.users.some(u => u.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({ error: 'Email is already registered' });
  }

  let resolvedAccessId = '';
  if (typeof accessId === 'string' && accessId.trim()) {
    resolvedAccessId = accessId.trim().toUpperCase();
    if (!isValidAccessId(resolvedAccessId)) {
      return res.status(400).json({
        error: 'Access ID must contain 8 different characters (letters A-Z or numbers 0-9, no repeats).',
      });
    }
    if (db.users.some(u => (u.accessId || '').toUpperCase() === resolvedAccessId)) {
      return res.status(409).json({ error: 'This 8-character Access ID is already in use. Please generate another.' });
    }
  } else {
    resolvedAccessId = generateUniqueAccessId(db.users);
  }

  const safeCompanionId =
    typeof companionId === 'string' && /^[a-z0-9_-]{2,32}$/i.test(companionId.trim())
      ? companionId.trim().toLowerCase()
      : 'waving';
  const safeCompanionName =
    typeof companionName === 'string' && companionName.trim()
      ? companionName.trim().slice(0, 40)
      : safeCompanionId.charAt(0).toUpperCase() + safeCompanionId.slice(1);
  const resolvedAvatar =
    typeof avatar === 'string' && isSafeAvatarUrl(avatar)
      ? avatar.trim()
      : `/assets/mascot/${safeCompanionId}.png`;

  const passwordHash = bcrypt.hashSync(password, 10);
  const newUser: User = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    email: normalizedEmail,
    accessId: resolvedAccessId,
    name: name.trim().slice(0, 80),
    passwordHash,
    createdAt: new Date().toISOString(),
    avatar: resolvedAvatar,
    companionId: safeCompanionId,
    companionName: safeCompanionName,
    customInstructions: '',
    settings: {
      language: 'English',
      responseStyle: 'balanced',
      voiceSpeed: 1.0,
      autoSpeak: false,
      useMemory: true,
    },
  };

  db.users.push(newUser);
  db.save();

  const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: '30d' });
  const { passwordHash: _, ...safeUser } = newUser;
  res.json({ token, user: safeUser });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { identifier, email, password } = req.body;
  const rawLogin = typeof identifier === 'string' && identifier.trim() ? identifier : email;
  if (typeof rawLogin !== 'string' || typeof password !== 'string' || !rawLogin.trim() || !password) {
    return res.status(400).json({ error: 'Email or 8-character Access ID and password are required' });
  }

  const trimmed = rawLogin.trim();
  const normalizedEmail = trimmed.toLowerCase();
  const normalizedAccessId = trimmed.toUpperCase();

  const foundUser = db.users.find(
    u =>
      u.email.toLowerCase() === normalizedEmail ||
      (u.accessId && u.accessId.toUpperCase() === normalizedAccessId)
  );
  if (!foundUser || !bcrypt.compareSync(password, foundUser.passwordHash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: foundUser.id, email: foundUser.email }, JWT_SECRET, { expiresIn: '30d' });
  const { passwordHash: _, ...safeUser } = foundUser;
  res.json({ token, user: safeUser });
});

app.get('/api/auth/me', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const { passwordHash: _, ...safeUser } = req.user;
  res.json({ user: safeUser });
});

app.put('/api/auth/profile', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

  const { name, avatar, companionId, companionName, customInstructions, settings } = req.body;
  const user = db.users.find(u => u.id === req.user!.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (typeof name === 'string' && name.trim()) user.name = name.trim().slice(0, 80);
  if (typeof avatar === 'string' && isSafeAvatarUrl(avatar)) user.avatar = avatar.trim();
  if (typeof companionId === 'string' && /^[a-z0-9_-]{2,32}$/i.test(companionId.trim())) {
    user.companionId = companionId.trim().toLowerCase();
  }
  if (typeof companionName === 'string' && companionName.trim()) {
    user.companionName = companionName.trim().slice(0, 40);
  }
  if (typeof customInstructions === 'string') user.customInstructions = customInstructions.slice(0, 4000);

  if (settings && typeof settings === 'object') {
    const cur = user.settings || {};
    const next = { ...cur };
    if (typeof settings.language === 'string' && settings.language.trim()) {
      next.language = settings.language.trim().slice(0, 40);
    }
    if (settings.responseStyle === 'balanced' || settings.responseStyle === 'concise' || settings.responseStyle === 'detailed') {
      next.responseStyle = settings.responseStyle;
    }
    if (typeof settings.voiceSpeed === 'number' && Number.isFinite(settings.voiceSpeed)) {
      next.voiceSpeed = Math.min(1.5, Math.max(0.75, settings.voiceSpeed));
    }
    if (typeof settings.autoSpeak === 'boolean') {
      next.autoSpeak = settings.autoSpeak;
    }
    if (typeof settings.useMemory === 'boolean') {
      next.useMemory = settings.useMemory;
    }
    user.settings = next;
  }

  db.save();
  const { passwordHash: _, ...safeUser } = user;
  res.json({ user: safeUser });
});

// ==================== CLOUD AI STATUS ====================
app.get('/api/ai/status', async (req: Request, res: Response) => {
  const deepCheck = req.query.verify === '1';
  if (deepCheck) {
    const result = await verifyGeminiConnection();
    return res.json(result);
  }

  const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
  res.json({
    online: configured,
    statusText: configured ? 'ELYA is online 💜' : 'Connection unavailable. Please try again.',
    ...(configured ? {} : { message: 'Cloud AI API key is not configured on the server.' }),
  });
});

// ==================== CONVERSATIONS ====================
app.get('/api/conversations', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const userId = req.user.id;
  const list = db.conversations
    .filter(c => c.userId === userId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  res.json({ conversations: list });
});

app.post('/api/conversations', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const userId = req.user.id;
  const { title, mode, systemPrompt } = req.body;

  const newConv: Conversation = {
    id: `conv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    userId,
    title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : 'New Conversation',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    mode: typeof mode === 'string' ? mode : 'chat',
    systemPrompt: typeof systemPrompt === 'string' ? systemPrompt : '',
  };

  db.conversations.push(newConv);
  db.save();
  res.status(201).json({ conversation: newConv });
});

app.get('/api/conversations/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id } = req.params;
  const conv = db.conversations.find(c => c.id === id && c.userId === req.user!.id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  const messages = db.messages
    .filter(m => m.conversationId === id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  res.json({ conversation: conv, messages });
});

app.put('/api/conversations/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id } = req.params;
  const conv = db.conversations.find(c => c.id === id && c.userId === req.user!.id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  const { title, mode, systemPrompt } = req.body;
  if (typeof title === 'string' && title.trim()) conv.title = title.trim().slice(0, 80);
  if (typeof mode === 'string') conv.mode = mode;
  if (typeof systemPrompt === 'string') conv.systemPrompt = systemPrompt;
  conv.updatedAt = new Date().toISOString();

  db.save();
  res.json({ conversation: conv });
});

app.delete('/api/conversations/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id } = req.params;
  const convIndex = db.conversations.findIndex(c => c.id === id && c.userId === req.user!.id);
  if (convIndex === -1) return res.status(404).json({ error: 'Conversation not found' });

  db.conversations.splice(convIndex, 1);
  const remainingMessages = db.messages.filter(m => m.conversationId !== id);
  db.messages.length = 0;
  db.messages.push(...remainingMessages);

  db.save();
  res.json({ success: true, message: 'Conversation deleted' });
});

app.delete('/api/conversations', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const userId = req.user.id;
  const userConvIds = new Set(db.conversations.filter(c => c.userId === userId).map(c => c.id));

  const remainingConvs = db.conversations.filter(c => c.userId !== userId);
  db.conversations.length = 0;
  db.conversations.push(...remainingConvs);

  const remainingMessages = db.messages.filter(m => !userConvIds.has(m.conversationId));
  db.messages.length = 0;
  db.messages.push(...remainingMessages);

  db.save();
  res.json({ success: true, message: 'All conversations cleared' });
});

// ==================== MESSAGES ====================
app.post('/api/messages', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { conversationId, role, content, metadata } = req.body;
  if (
    typeof conversationId !== 'string' ||
    (role !== 'user' && role !== 'assistant' && role !== 'system') ||
    typeof content !== 'string' ||
    !content.trim()
  ) {
    return res.status(400).json({ error: 'Valid conversationId, role, and content are required' });
  }

  const conv = db.conversations.find(c => c.id === conversationId && c.userId === req.user!.id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  const newMsg: Message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    conversationId,
    role,
    content,
    createdAt: new Date().toISOString(),
    metadata: metadata && typeof metadata === 'object' ? { feedback: metadata.feedback } : undefined,
  };

  db.messages.push(newMsg);
  conv.updatedAt = new Date().toISOString();

  if (conv.title === 'New Conversation' && role === 'user') {
    const cleanSnippet = content.trim().replace(/\n/g, ' ').substring(0, 42);
    conv.title = cleanSnippet.length >= 40 ? `${cleanSnippet}...` : cleanSnippet;
  }

  db.save();
  res.status(201).json({ message: newMsg });
});

app.put('/api/messages/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id } = req.params;
  const { content } = req.body;
  if (typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ error: 'Message content is required' });
  }

  const msg = db.messages.find(m => m.id === id);
  if (!msg) return res.status(404).json({ error: 'Message not found' });

  const conv = db.conversations.find(c => c.id === msg.conversationId && c.userId === req.user!.id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  msg.content = content.trim();
  conv.updatedAt = new Date().toISOString();
  db.save();
  res.json({ message: msg });
});

app.patch('/api/messages/:id/feedback', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id } = req.params;
  const { feedback } = req.body as { feedback?: 'like' | 'dislike' };
  const msg = db.messages.find(m => m.id === id);
  if (!msg) return res.status(404).json({ error: 'Message not found' });

  const conv = db.conversations.find(c => c.id === msg.conversationId && c.userId === req.user!.id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  msg.metadata = { ...msg.metadata, feedback };
  db.save();
  res.json({ message: msg });
});

app.delete('/api/conversations/:id/messages-after/:messageId', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id, messageId } = req.params;
  const conv = db.conversations.find(c => c.id === id && c.userId === req.user!.id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  const convMessages = db.messages
    .filter(m => m.conversationId === id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const targetIndex = convMessages.findIndex(m => m.id === messageId);
  if (targetIndex === -1) return res.json({ success: true });

  const idsToRemove = new Set(convMessages.slice(targetIndex + 1).map(m => m.id));
  if (idsToRemove.size > 0) {
    const remaining = db.messages.filter(m => !idsToRemove.has(m.id));
    db.messages.length = 0;
    db.messages.push(...remaining);
    db.save();
  }

  res.json({ success: true });
});

// ==================== STREAMING GEMINI CHAT (SSE) ====================
app.post('/api/chat', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { messages, mode = 'chat', documentContext } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Please enter a message before sending.' });
  }

  const sanitizedMessages = messages
    .filter(
      (m): m is { role: 'user' | 'assistant' | 'system'; content: string } =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'assistant' || m.role === 'system') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-40);

  if (sanitizedMessages.length === 0) {
    return res.status(400).json({ error: 'Please enter a message before sending.' });
  }

  const user = req.user;
  const allowMemory = user?.settings?.useMemory !== false;
  const userMemories =
    user && allowMemory
      ? db.memories.filter(m => m.userId === user.id).map(m => m.fact)
      : [];
  const userInstructions = user?.customInstructions || '';
  const language = user?.settings?.language || 'English';
  const responseStyle = user?.settings?.responseStyle || 'balanced';

  const systemInstruction = buildSystemPrompt({
    messages: sanitizedMessages,
    mode: mode as ElyaMode,
    userInstructions,
    memories: userMemories,
    documentContext: typeof documentContext === 'string' ? documentContext : undefined,
    language,
    responseStyle,
  });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  try {
    await streamGeminiChat(
      {
        messages: sanitizedMessages,
        mode: mode as ElyaMode,
        userInstructions,
        memories: userMemories,
        documentContext: typeof documentContext === 'string' ? documentContext : undefined,
        language,
        responseStyle,
      },
      res,
      systemInstruction
    );
  } catch (err: unknown) {
    const friendly = classifyGeminiError(err);
    console.warn(`[ELYA Gemini Error - ${friendly.code}]:`, err instanceof Error ? err.message : err);
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: friendly.message, errorCode: friendly.code })}\n\n`);
      res.end();
    }
  }
});

// ==================== MEMORIES ====================
app.get('/api/memories', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const memories = db.memories.filter(m => m.userId === req.user!.id);
  res.json({ memories });
});

app.post('/api/memories', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { fact, category } = req.body;
  if (typeof fact !== 'string' || !fact.trim()) {
    return res.status(400).json({ error: 'Memory detail is required' });
  }

  const allowedCategories = new Set(['preference', 'personal', 'technical', 'work']);
  const safeCategory =
    typeof category === 'string' && allowedCategories.has(category)
      ? (category as MemoryItem['category'])
      : 'preference';

  const item: MemoryItem = {
    id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    userId: req.user.id,
    fact: fact.trim().slice(0, 500),
    category: safeCategory,
    createdAt: new Date().toISOString(),
  };

  db.memories.push(item);
  db.save();
  res.status(201).json({ memory: item });
});

app.put('/api/memories/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id } = req.params;
  const { fact, category } = req.body;
  const mem = db.memories.find(m => m.id === id && m.userId === req.user!.id);
  if (!mem) return res.status(404).json({ error: 'Memory item not found' });

  if (typeof fact === 'string' && fact.trim()) {
    mem.fact = fact.trim().slice(0, 500);
  }
  const allowedCategories = new Set(['preference', 'personal', 'technical', 'work']);
  if (typeof category === 'string' && allowedCategories.has(category)) {
    mem.category = category as MemoryItem['category'];
  }

  db.save();
  res.json({ memory: mem });
});

app.delete('/api/memories/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id } = req.params;
  const index = db.memories.findIndex(m => m.id === id && m.userId === req.user!.id);
  if (index === -1) return res.status(404).json({ error: 'Memory item not found' });

  db.memories.splice(index, 1);
  db.save();
  res.json({ success: true });
});

app.delete('/api/memories', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const userId = req.user.id;
  const remaining = db.memories.filter(m => m.userId !== userId);
  db.memories.length = 0;
  db.memories.push(...remaining);
  db.save();
  res.json({ success: true });
});

// ==================== DOCUMENTS ====================
app.get('/api/documents', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const docs = db.documents.filter(d => d.userId === req.user!.id);
  res.json({ documents: docs });
});

app.post('/api/documents/upload', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { name, textContent, mimeType, fileSize } = req.body;

  if (typeof name !== 'string' || typeof textContent !== 'string' || !name.trim() || !textContent.trim()) {
    return res.status(400).json({ error: 'Document name and text content are required' });
  }

  const ext = path.extname(name.trim().toLowerCase());
  if (ext && !ALLOWED_DOC_EXTENSIONS.has(ext)) {
    return res.status(400).json({
      error: 'Unsupported file type. Supported formats: PDF, TXT, Markdown, CSV, JSON, and code files.',
    });
  }

  if (typeof fileSize === 'number' && fileSize > MAX_DOCUMENT_BYTES) {
    return res.status(400).json({
      error: 'File is too large. Please upload a document up to 5 MB.',
    });
  }

  const docItem: DocumentItem = {
    id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    userId: req.user.id,
    name: name.trim().slice(0, 160),
    fileSize: typeof fileSize === 'number' ? fileSize : textContent.length,
    mimeType: typeof mimeType === 'string' ? mimeType.slice(0, 120) : 'text/plain',
    textContent: textContent.slice(0, 100000),
    uploadedAt: new Date().toISOString(),
    chunksCount: Math.ceil(textContent.length / 1000),
  };

  db.documents.push(docItem);
  db.save();
  res.status(201).json({ document: docItem });
});

app.delete('/api/documents/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
  const { id } = req.params;
  const index = db.documents.findIndex(d => d.id === id && d.userId === req.user!.id);
  if (index === -1) return res.status(404).json({ error: 'Document not found' });

  db.documents.splice(index, 1);
  db.save();
  res.json({ success: true });
});

// ==================== HEALTH ====================
app.get('/api/system/health', (_req: Request, res: Response) => {
  const aiOnline = Boolean(process.env.GEMINI_API_KEY?.trim());
  res.json({
    name: 'ELYA AI Platform',
    status: 'ok',
    aiOnline,
  });
});

// ==================== VITE & STATIC HANDLING ====================
async function startServer() {
  const httpServer = http.createServer(app);

  let viteClose: (() => Promise<void>) | null = null;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    let proxyWsConfig: { protocol?: 'ws' | 'wss'; clientPort?: number } = {};
    if (process.env.APP_URL) {
      try {
        const parsed = new URL(process.env.APP_URL);
        if (parsed.protocol === 'https:') {
          proxyWsConfig = {
            protocol: 'wss',
            clientPort: parsed.port ? parseInt(parsed.port, 10) : 443,
          };
        }
      } catch {
        // Ignore malformed APP_URL
      }
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { overlay: true },
        ws: disableHmr ? false : { server: httpServer, ...proxyWsConfig },
      },
      appType: 'spa',
    });
    viteClose = () => vite.close();
    app.use(vite.middlewares);
  } else {
    const distCandidates = [
      process.env.ELYA_DIST_DIR,
      process.resourcesPath ? path.resolve(process.resourcesPath, 'app.asar.unpacked', 'dist') : '',
      currentDir,
      path.resolve(currentDir, 'dist'),
      path.resolve(process.cwd(), 'dist'),
    ].filter((dir): dir is string => Boolean(dir));
    const distPath =
      distCandidates.find(dir => fs.existsSync(path.join(dir, 'index.html'))) ||
      path.resolve(process.cwd(), 'dist');

    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    console.error(`[ELYA AI] HTTP server error (${err.code || 'UNKNOWN'}):`, err.message);
  });

  httpServer.listen(PORT, cliHost, () => {
    console.log(`[ELYA AI] Server online at http://${cliHost}:${PORT} (${isProd ? 'production' : 'development'})`);
  });

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      if (viteClose) await viteClose();
    } catch {
      // Ignore Vite close errors on exit
    }
    httpServer.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
}

startServer().catch(err => {
  console.error('[ELYA AI] Fatal server startup error:', err);
  process.exit(1);
});
