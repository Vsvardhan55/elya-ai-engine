import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

export const ACCESS_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function isValidAccessId(value: string): boolean {
  const normalized = value.trim().toUpperCase();
  if (!/^[A-Z0-9]{8}$/.test(normalized)) return false;
  return new Set(normalized.split('')).size === 8;
}

export function generateUniqueAccessId(existingUsers: Array<{ accessId?: string }>): string {
  const existing = new Set(existingUsers.map(u => (u.accessId || '').toUpperCase()).filter(Boolean));
  for (let attempt = 0; attempt < 50; attempt++) {
    const pool = ACCESS_ID_ALPHABET.split('');
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const candidate = pool.slice(0, 8).join('');
    if (!existing.has(candidate)) return candidate;
  }
  return 'ELYA47K9';
}

export interface UserSettings {
  language?: string;
  responseStyle?: 'balanced' | 'concise' | 'detailed';
  voiceSpeed?: number;
  autoSpeak?: boolean;
  useMemory?: boolean;
}

export interface User {
  id: string;
  email: string;
  accessId?: string;
  name: string;
  passwordHash: string;
  avatar?: string;
  companionId?: string;
  companionName?: string;
  createdAt: string;
  customInstructions?: string;
  settings?: UserSettings;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  metadata?: {
    feedback?: 'like' | 'dislike';
  };
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  mode: string;
  systemPrompt?: string;
  attachedDocumentIds?: string[];
}

export interface MemoryItem {
  id: string;
  userId: string;
  fact: string;
  category: 'preference' | 'personal' | 'technical' | 'work';
  createdAt: string;
}

export interface DocumentItem {
  id: string;
  userId: string;
  name: string;
  fileSize: number;
  mimeType: string;
  textContent: string;
  uploadedAt: string;
  chunksCount: number;
}

interface DatabaseSchema {
  users: User[];
  conversations: Conversation[];
  messages: Message[];
  memories: MemoryItem[];
  documents: DocumentItem[];
}

const DATA_DIR = process.env.ELYA_DATA_DIR
  ? path.resolve(process.env.ELYA_DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'elya_db.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let dbCache: DatabaseSchema = {
  users: [],
  conversations: [],
  messages: [],
  memories: [],
  documents: [],
};

const LEGACY_LOCAL_TEXT_RE = /\b(ollama|11434|llama3\.1|mistral:7b|gemma2:9b|phi3:mini|faster-whisper|pyttsx3)\b/i;

function seedWelcomeConversation(userId: string) {
  const convId = 'conv_welcome_001';
  dbCache.conversations.push({
    id: convId,
    userId,
    title: 'Welcome to ELYA AI',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date().toISOString(),
    mode: 'chat',
  });

  dbCache.messages.push(
    {
      id: 'msg_001',
      conversationId: convId,
      role: 'user',
      content: 'Hi ELYA! What can we do together today?',
      createdAt: new Date(Date.now() - 3500000).toISOString(),
    },
    {
      id: 'msg_002',
      conversationId: convId,
      role: 'assistant',
      content: `Hey! Welcome back 💜 I'm **ELYA**, your little AI companion.\n\nHere are a few things we can do together:\n\n- **Chat & Brainstorm**: Ask anything, explore ideas, or talk through problems.\n- **AI Tools**: Write, polish grammar, translate languages, summarize, or create study notes.\n- **Document Understanding**: Upload TXT, Markdown, CSV, or PDF files and ask questions about them.\n- **Voice Conversations**: Tap the microphone whenever you want to speak out loud.\n\nWhat would you like to do today?`,
      createdAt: new Date(Date.now() - 3400000).toISOString(),
    }
  );
}

function initDatabase() {
  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      dbCache = JSON.parse(content);
    } catch (err) {
      console.warn('[DB] Failed reading db file, resetting cache:', err);
    }
  }

  let dirty = false;

  if (!dbCache.users.some(u => u.email === 'demo@elya.ai')) {
    const demoPasswordHash = bcrypt.hashSync('password123', 8);
    const demoUser: User = {
      id: 'usr_demo_001',
      email: 'demo@elya.ai',
      accessId: 'ELYA47K9',
      name: 'Alex Vance',
      passwordHash: demoPasswordHash,
      avatar: '/assets/mascot/happy.png',
      createdAt: new Date().toISOString(),
      customInstructions: 'Be warm, clear, concise, and helpful.',
      settings: {
        language: 'English',
        responseStyle: 'balanced',
        voiceSpeed: 1.0,
        autoSpeak: false,
        useMemory: true,
      },
    };
    dbCache.users.push(demoUser);
    seedWelcomeConversation(demoUser.id);

    dbCache.memories.push({
      id: 'mem_001',
      userId: demoUser.id,
      fact: 'Prefers clear, practical explanations with friendly structure.',
      category: 'preference',
      createdAt: new Date().toISOString(),
    });

    dirty = true;
  }

  // Safely migrate existing accounts & remove obsolete local-engine metadata/seed data while preserving user data
  for (const user of dbCache.users) {
    const rawUser = user as unknown as Record<string, unknown>;
    if ('preferredModel' in rawUser || 'temperature' in rawUser) {
      delete rawUser.preferredModel;
      delete rawUser.temperature;
      dirty = true;
    }
    if (!user.settings) {
      user.settings = {
        language: 'English',
        responseStyle: 'balanced',
        voiceSpeed: 1.0,
        autoSpeak: false,
        useMemory: true,
      };
      dirty = true;
    }
    if (user.avatar && user.avatar.includes('c5cdd587-fd43-48ae-af48-dc9a543199d0')) {
      user.avatar = '/assets/mascot/happy.png';
      dirty = true;
    }
    if (!user.accessId || !isValidAccessId(user.accessId)) {
      if (user.email === 'demo@elya.ai' && !dbCache.users.some(u => u.accessId === 'ELYA47K9')) {
        user.accessId = 'ELYA47K9';
      } else {
        user.accessId = generateUniqueAccessId(dbCache.users);
      }
      dirty = true;
    }
  }

  // Remove only outdated seeded conversations/messages describing legacy local engines
  const obsoleteConvIds = new Set<string>();
  for (const conv of dbCache.conversations) {
    const rawConv = conv as unknown as Record<string, unknown>;
    if ('model' in rawConv) {
      delete rawConv.model;
      dirty = true;
    }
    if (LEGACY_LOCAL_TEXT_RE.test(conv.title || '')) {
      obsoleteConvIds.add(conv.id);
    }
  }

  for (const msg of dbCache.messages) {
    if (msg.id === 'msg_002' && LEGACY_LOCAL_TEXT_RE.test(msg.content || '')) {
      obsoleteConvIds.add(msg.conversationId);
    }
  }

  if (obsoleteConvIds.size > 0) {
    dbCache.conversations = dbCache.conversations.filter(c => !obsoleteConvIds.has(c.id));
    dbCache.messages = dbCache.messages.filter(m => !obsoleteConvIds.has(m.conversationId));
    dirty = true;
  }

  // Strip obsolete inference-speed metadata from preserved messages
  for (const msg of dbCache.messages) {
    if (msg.metadata) {
      const meta = msg.metadata as Record<string, unknown>;
      for (const obsoleteKey of ['model', 'tokensPerSecond', 'tokensCount', 'inferenceTimeMs', 'thoughtProcess', 'sources']) {
        if (obsoleteKey in meta) {
          delete meta[obsoleteKey];
          dirty = true;
        }
      }
      if (Object.keys(meta).length === 0) {
        delete msg.metadata;
        dirty = true;
      }
    }
  }

  // Ensure demo user has a clean welcome conversation if the obsolete seeded one was removed
  const demoUser = dbCache.users.find(u => u.email === 'demo@elya.ai');
  if (demoUser && !dbCache.conversations.some(c => c.userId === demoUser.id)) {
    seedWelcomeConversation(demoUser.id);
    dirty = true;
  }

  if (dirty) {
    saveDatabase();
  }
}

export function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(dbCache, null, 2), 'utf-8');
  } catch (err) {
    console.error('[DB] Failed saving database:', err);
  }
}

initDatabase();

export const db = {
  get users() { return dbCache.users; },
  get conversations() { return dbCache.conversations; },
  get messages() { return dbCache.messages; },
  get memories() { return dbCache.memories; },
  get documents() { return dbCache.documents; },
  save: saveDatabase,
};
