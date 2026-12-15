import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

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
  name: string;
  passwordHash: string;
  avatar?: string;
  createdAt: string;
  customInstructions?: string;
  preferredModel?: string;
  temperature?: number;
  settings?: UserSettings;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  metadata?: {
    model?: string;
    tokensPerSecond?: number;
    tokensCount?: number;
    inferenceTimeMs?: number;
    thoughtProcess?: string;
    sources?: string[];
    feedback?: 'like' | 'dislike';
  };
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  model: string;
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

function initDatabase() {
  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      dbCache = JSON.parse(content);
    } catch (err) {
      console.warn('[DB] Failed reading db file, resetting cache:', err);
    }
  }

  if (!dbCache.users.some(u => u.email === 'demo@elya.ai')) {
    const demoPasswordHash = bcrypt.hashSync('password123', 8);
    const demoUser: User = {
      id: 'usr_demo_001',
      email: 'demo@elya.ai',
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

    const convId = 'conv_welcome_001';
    dbCache.conversations.push({
      id: convId,
      userId: demoUser.id,
      title: 'Welcome to ELYA AI',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date().toISOString(),
      model: 'gemini-3.5-flash-lite',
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
        content: `Hey! Welcome back 💜 I'm **ELYA**, your personal AI companion.\n\nHere are a few things we can work on together:\n\n- **Chat & Brainstorm**: Ask anything, explore ideas, or talk through problems.\n- **Quick AI Tools**: Write, polish grammar, translate, summarize, or build study notes.\n- **Document Understanding**: Upload TXT, Markdown, CSV, or PDF files and ask questions about them.\n- **Voice Conversations**: Tap the microphone whenever you want to speak out loud.\n\nWhat shall we create today?`,
        createdAt: new Date(Date.now() - 3400000).toISOString(),
      }
    );

    dbCache.memories.push({
      id: 'mem_001',
      userId: demoUser.id,
      fact: 'Prefers clear, practical explanations with friendly structure.',
      category: 'preference',
      createdAt: new Date().toISOString(),
    });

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
