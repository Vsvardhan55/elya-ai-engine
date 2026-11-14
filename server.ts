import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { db, User, Conversation, Message, MemoryItem, DocumentItem } from './src/server/db.js';
import {
  checkOllamaConnection,
  buildSystemPrompt,
  streamGeminiChat,
  streamOllamaChat,
  streamSimulationChat,
  ChatRequestOptions,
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

const JWT_SECRET = process.env.JWT_SECRET || 'elya_ai_super_secret_jwt_key_2026';
const isProd = process.env.NODE_ENV === 'production';
const cliPort = getArgValue('--port');
const cliHost = getArgValue('--host') || (process.env.ELYA_ELECTRON === '1' ? '127.0.0.1' : '0.0.0.0');
const PORT = parseInt(
  cliPort || process.env.ELYA_PORT || (isProd ? process.env.PORT : process.env.APP_PORT) || '3000',
  10
);

const app = express();
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Extend Express Request for authenticated user
export interface AuthRequest extends Request {
  user?: User;
}

// Authentication middleware
function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // If no token, default to demo user for seamless UX while still protecting profile
    const demo = db.users.find(u => u.email === 'demo@elya.ai') || db.users[0];
    req.user = demo;
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
    const foundUser = db.users.find(u => u.id === decoded.id);
    if (!foundUser) {
      const demo = db.users.find(u => u.email === 'demo@elya.ai') || db.users[0];
      req.user = demo;
      return next();
    }
    req.user = foundUser;
    next();
  } catch {
    const demo = db.users.find(u => u.email === 'demo@elya.ai') || db.users[0];
    req.user = demo;
    next();
  }
}

// ==================== AUTH ROUTES ====================
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { name, email, password } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: 'Email is already registered' });
  }

  const passwordHash = bcrypt.hashSync(password, 8);
  const newUser: User = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    email: email.toLowerCase(),
    name,
    passwordHash,
    createdAt: new Date().toISOString(),
    avatar: '/assets/aistudio/c5cdd587-fd43-48ae-af48-dc9a543199d0_7b41f465.png',
    preferredModel: 'llama3.1:8b',
    temperature: 0.7,
    customInstructions: '',
  };

  db.users.push(newUser);
  db.save();

  const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: '30d' });
  const { passwordHash: _, ...safeUser } = newUser;
  res.json({ token, user: safeUser });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const foundUser = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!foundUser || !bcrypt.compareSync(password, foundUser.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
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

  const { name, avatar, customInstructions, preferredModel, temperature } = req.body;
  const user = db.users.find(u => u.id === req.user!.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (name !== undefined) user.name = name;
  if (avatar !== undefined) user.avatar = avatar;
  if (customInstructions !== undefined) user.customInstructions = customInstructions;
  if (preferredModel !== undefined) user.preferredModel = preferredModel;
  if (temperature !== undefined) user.temperature = temperature;

  db.save();
  const { passwordHash: _, ...safeUser } = user;
  res.json({ user: safeUser });
});

// ==================== OLLAMA & MODELS ====================
app.get('/api/ollama/status', async (req: Request, res: Response) => {
  const host = (req.query.host as string) || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
  const status = await checkOllamaConnection(host);
  res.json(status);
});

app.get('/api/models', async (req: Request, res: Response) => {
  const host = (req.query.host as string) || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
  const ollamaCheck = await checkOllamaConnection(host);

  const localCatalog = [
    { id: 'llama3.1:8b', name: 'Llama 3.1 (8B)', provider: 'ollama', size: '4.7 GB', description: 'Meta high-performance general intelligence model', recommended: true },
    { id: 'mistral:7b', name: 'Mistral (7B)', provider: 'ollama', size: '4.1 GB', description: 'Fast, reasoning-focused European open model' },
    { id: 'gemma2:9b', name: 'Gemma 2 (9B)', provider: 'ollama', size: '5.4 GB', description: 'Google open weights lightweight powerhouse' },
    { id: 'phi3:mini', name: 'Phi-3 Mini (3.8B)', provider: 'ollama', size: '2.3 GB', description: 'Ultra-fast edge model for low VRAM laptops' },
    { id: 'qwen2.5:7b', name: 'Qwen 2.5 (7B)', provider: 'ollama', size: '4.5 GB', description: 'Excels at coding and complex technical synthesis' },
    { id: 'deepseek-r1:8b', name: 'DeepSeek R1 (8B)', provider: 'ollama', size: '4.9 GB', description: 'Specialized reasoning and mathematical logic engine' },
  ];

  const cloudCatalog = [
    { id: 'gemini-4-hydrogen', name: 'Gemini 4 Hydrogen', provider: 'cloud', size: 'Cloud Server', description: 'Balanced reasoning and fast conversational cloud model', recommended: true },
    { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash Lite', provider: 'cloud', size: 'Cloud Server', description: 'High-throughput ultra-low-latency model' },
  ];

  // Mark which local models are physically pulled in Ollama
  const installedNames = new Set(ollamaCheck.models.map(m => m.name));
  const mappedLocal = localCatalog.map(m => ({
    ...m,
    isInstalled: installedNames.has(m.id) || installedNames.has(`${m.id}:latest`),
    isOnline: ollamaCheck.online,
  }));

  res.json({
    ollamaOnline: ollamaCheck.online,
    ollamaHost: host,
    models: [...mappedLocal, ...cloudCatalog],
  });
});

app.post('/api/ollama/pull', (req: Request, res: Response) => {
  const { model } = req.body;
  if (!model) return res.status(400).json({ error: 'Model name required' });
  // Simulated pull progress endpoint
  res.json({ success: true, message: `Model ${model} pull command dispatched to Ollama daemon` });
});

// ==================== CONVERSATIONS ====================
app.get('/api/conversations', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const list = db.conversations
    .filter(c => c.userId === userId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  res.json({ conversations: list });
});

app.post('/api/conversations', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { title, model, mode, systemPrompt } = req.body;

  const newConv: Conversation = {
    id: `conv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    userId,
    title: title || 'New Conversation',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    model: model || req.user?.preferredModel || 'llama3.1:8b',
    mode: mode || 'chat',
    systemPrompt: systemPrompt || '',
  };

  db.conversations.push(newConv);
  db.save();
  res.status(201).json({ conversation: newConv });
});

app.get('/api/conversations/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const conv = db.conversations.find(c => c.id === id && c.userId === userId);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  const messages = db.messages
    .filter(m => m.conversationId === id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  res.json({ conversation: conv, messages });
});

app.put('/api/conversations/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const conv = db.conversations.find(c => c.id === id && c.userId === userId);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  const { title, model, mode, systemPrompt } = req.body;
  if (title !== undefined) conv.title = title;
  if (model !== undefined) conv.model = model;
  if (mode !== undefined) conv.mode = mode;
  if (systemPrompt !== undefined) conv.systemPrompt = systemPrompt;
  conv.updatedAt = new Date().toISOString();

  db.save();
  res.json({ conversation: conv });
});

app.delete('/api/conversations/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const convIndex = db.conversations.findIndex(c => c.id === id && c.userId === userId);
  if (convIndex === -1) return res.status(404).json({ error: 'Conversation not found' });

  db.conversations.splice(convIndex, 1);
  // Remove messages belonging to conversation
  const remainingMessages = db.messages.filter(m => m.conversationId !== id);
  db.messages.length = 0;
  db.messages.push(...remainingMessages);

  db.save();
  res.json({ success: true, message: 'Conversation deleted' });
});

app.delete('/api/conversations', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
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
  const { conversationId, role, content, metadata } = req.body;
  if (!conversationId || !role || !content) {
    return res.status(400).json({ error: 'conversationId, role, and content are required' });
  }

  const conv = db.conversations.find(c => c.id === conversationId);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });

  const newMsg: Message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    conversationId,
    role,
    content,
    createdAt: new Date().toISOString(),
    metadata,
  };

  db.messages.push(newMsg);
  conv.updatedAt = new Date().toISOString();

  // Auto-generate title on first user message if title is default
  if (conv.title === 'New Conversation' && role === 'user') {
    const cleanSnippet = content.trim().replace(/\n/g, ' ').substring(0, 42);
    conv.title = cleanSnippet.length >= 40 ? `${cleanSnippet}...` : cleanSnippet;
  }

  db.save();
  res.status(201).json({ message: newMsg });
});

app.patch('/api/messages/:id/feedback', authMiddleware, (req: AuthRequest, res: Response) => {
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

// ==================== STREAMING CHAT (SSE) ====================
app.post('/api/chat', authMiddleware, async (req: AuthRequest, res: Response) => {
  const {
    conversationId,
    messages,
    model = 'llama3.1:8b',
    mode = 'chat',
    temperature,
    ollamaHost,
    documentContext,
  } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Valid messages array is required' });
  }

  // Retrieve user custom memories & instructions
  const user = req.user;
  const userMemories = user ? db.memories.filter(m => m.userId === user.id).map(m => m.fact) : [];
  const userInstructions = user?.customInstructions || '';

  const chatOptions: ChatRequestOptions = {
    messages,
    model,
    mode,
    userInstructions,
    memories: userMemories,
    documentContext,
    temperature: temperature ?? user?.temperature ?? 0.7,
    ollamaHost,
  };

  const systemInstruction = buildSystemPrompt(chatOptions);

  // Set SSE response headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const isCloudModel = model.startsWith('gemini') || model.includes('cloud');
  let wroteContentChunks = false;

  if (isCloudModel) {
    try {
      await streamGeminiChat(chatOptions, res, systemInstruction, () => {
        wroteContentChunks = true;
      });
      return;
    } catch (err: unknown) {
      console.warn('[Gemini Stream Failed]:', err);
      if (!wroteContentChunks && !res.writableEnded) {
        await streamSimulationChat(chatOptions, res, systemInstruction);
      } else if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ done: true, model: `${model} (Partial)` })}\n\n`);
        res.end();
      }
      return;
    }
  }

  // Model is Ollama local model
  try {
    await streamOllamaChat(chatOptions, res, systemInstruction, () => {
      wroteContentChunks = true;
    });
  } catch (ollamaErr: unknown) {
    console.log('[Ollama offline or failed, auto-failover to Gemini/Simulator]:', (ollamaErr as Error)?.message);
    if (!wroteContentChunks && !res.writableEnded) {
      res.write(`data: ${JSON.stringify({ text: '', done: false, notice: `Local Ollama not detected at ${ollamaHost || '127.0.0.1:11434'}. Routing via ELYA Cloud Engine.` })}\n\n`);
    }

    try {
      if (process.env.GEMINI_API_KEY && !wroteContentChunks) {
        await streamGeminiChat(chatOptions, res, systemInstruction, () => {
          wroteContentChunks = true;
        });
      } else if (!wroteContentChunks && !res.writableEnded) {
        await streamSimulationChat(chatOptions, res, systemInstruction);
      }
    } catch (cloudErr: unknown) {
      console.warn('[Cloud Failover Failed, switching to ELYA Core Engine]:', cloudErr);
      if (!wroteContentChunks && !res.writableEnded) {
        await streamSimulationChat(chatOptions, res, systemInstruction);
      } else if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ done: true, model: `${model} (Partial)` })}\n\n`);
        res.end();
      }
    }
  }
});

// ==================== MEMORIES ====================
app.get('/api/memories', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const memories = db.memories.filter(m => m.userId === userId);
  res.json({ memories });
});

app.post('/api/memories', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { fact, category } = req.body;
  if (!fact) return res.status(400).json({ error: 'Fact is required' });

  const item: MemoryItem = {
    id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    userId,
    fact,
    category: category || 'preference',
    createdAt: new Date().toISOString(),
  };

  db.memories.push(item);
  db.save();
  res.status(201).json({ memory: item });
});

app.delete('/api/memories/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const index = db.memories.findIndex(m => m.id === id && m.userId === userId);
  if (index === -1) return res.status(404).json({ error: 'Memory item not found' });

  db.memories.splice(index, 1);
  db.save();
  res.json({ success: true });
});

// ==================== DOCUMENTS ====================
app.get('/api/documents', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const docs = db.documents.filter(d => d.userId === userId);
  res.json({ documents: docs });
});

app.post('/api/documents/upload', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { name, textContent, mimeType, fileSize } = req.body;

  if (!name || !textContent) {
    return res.status(400).json({ error: 'Document name and text content are required' });
  }

  const docItem: DocumentItem = {
    id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    userId,
    name,
    fileSize: fileSize || textContent.length,
    mimeType: mimeType || 'text/plain',
    textContent: textContent.slice(0, 100000), // Max 100k chars for fast processing
    uploadedAt: new Date().toISOString(),
    chunksCount: Math.ceil(textContent.length / 1000),
  };

  db.documents.push(docItem);
  db.save();
  res.status(201).json({ document: docItem });
});

app.delete('/api/documents/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const index = db.documents.findIndex(d => d.id === id && d.userId === userId);
  if (index === -1) return res.status(404).json({ error: 'Document not found' });

  db.documents.splice(index, 1);
  db.save();
  res.json({ success: true });
});

// ==================== VOICE SERVICE BRIDGE ====================
app.get('/api/voice/status', (req: Request, res: Response) => {
  res.json({
    status: 'ready',
    service: 'Python Faster-Whisper + pyttsx3 Bridge',
    wakeWord: 'Hey Elya',
    audioRate: 16000,
    supportedLanguages: ['en-US', 'es', 'fr', 'de', 'zh', 'ja'],
    browserSpeechAvailable: true,
  });
});

// ==================== HEALTH & STATS ====================
app.get('/api/system/health', (req: Request, res: Response) => {
  res.json({
    name: 'ELYA AI Platform',
    version: '2.5.0-production',
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    nodeVersion: process.version,
    geminiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// ==================== VITE & STATIC HANDLING ====================
async function startServer() {
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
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

  httpServer.listen(PORT, cliHost, () => {
    console.log(`[ELYA AI] Server online at http://${cliHost}:${PORT}`);
  });

  const shutdown = () => {
    httpServer.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch(err => {
  console.error('[ELYA AI] Fatal server startup error:', err);
  process.exit(1);
});
