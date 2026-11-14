import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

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
  mode: 'chat' | 'coding' | 'writing' | 'learning' | 'document' | 'creative';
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

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// In-memory cache synced to disk
let dbCache: DatabaseSchema = {
  users: [],
  conversations: [],
  messages: [],
  memories: [],
  documents: [],
};

// Initialize DB with seed user and sample conversation
function initDatabase() {
  if (fs.existsSync(DB_FILE)) {
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      dbCache = JSON.parse(content);
    } catch (err) {
      console.warn('[DB] Failed reading db file, resetting cache:', err);
    }
  }

  // Ensure default demo user exists
  if (!dbCache.users.some(u => u.email === 'demo@elya.ai')) {
    const demoPasswordHash = bcrypt.hashSync('password123', 8);
    const demoUser: User = {
      id: 'usr_demo_001',
      email: 'demo@elya.ai',
      name: 'Alex Vance',
      passwordHash: demoPasswordHash,
      avatar: '/assets/aistudio/c5cdd587-fd43-48ae-af48-dc9a543199d0_7b41f465.png',
      createdAt: new Date().toISOString(),
      customInstructions: 'Act as a senior software architect and tech executive. Provide concise, clean, well-formatted answers with production-grade code examples.',
      preferredModel: 'llama3.1:8b',
      temperature: 0.7,
    };
    dbCache.users.push(demoUser);

    // Initial conversation
    const convId = 'conv_welcome_001';
    dbCache.conversations.push({
      id: convId,
      userId: demoUser.id,
      title: 'Getting Started with ELYA AI & Local Ollama',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date().toISOString(),
      model: 'llama3.1:8b',
      mode: 'coding',
    });

    dbCache.messages.push(
      {
        id: 'msg_001',
        conversationId: convId,
        role: 'user',
        content: 'Hi Elya! Can you explain your architecture and how you work with local Ollama models and voice?',
        createdAt: new Date(Date.now() - 3500000).toISOString(),
      },
      {
        id: 'msg_002',
        conversationId: convId,
        role: 'assistant',
        content: `Greetings! I am **ELYA AI**, your private, high-performance personal AI platform.\n\n### ⚡ Core Architecture\n\n1. **Local AI Engine**: Connected directly to your local **Ollama** runtime (\`http://localhost:11434\`), powering models like \`llama3.1:8b\`, \`mistral:7b\`, \`gemma2:9b\`, and \`phi3:mini\` with 100% data privacy.\n2. **Cloud Fallback**: Automated failover to Google Gemini (\`gemini-4-hydrogen\`) when you require hyperspeed inference or when local hardware is offline.\n3. **ELYA Voice**: J.A.R.V.I.S.-inspired voice assistant with live audio visualizer, Faster-Whisper transcription, and pyttsx3 speech synthesis.\n4. **Document Intelligence**: Upload PDFs, code files, and Markdown notes for instant semantic retrieval.\n5. **AI Memory**: Persistent user preferences with privacy control.\n\nHow may I assist your engineering workflow today?`,
        createdAt: new Date(Date.now() - 3400000).toISOString(),
        metadata: {
          model: 'llama3.1:8b (Ollama Local)',
          tokensPerSecond: 42.5,
          tokensCount: 168,
          inferenceTimeMs: 820,
        },
      }
    );

    // Sample initial memories
    dbCache.memories.push(
      {
        id: 'mem_001',
        userId: demoUser.id,
        fact: 'Prefers TypeScript, Tailwind CSS, and strict type safety in all examples.',
        category: 'technical',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'mem_002',
        userId: demoUser.id,
        fact: 'Working on full-stack AI native applications and cross-platform desktop software.',
        category: 'work',
        createdAt: new Date().toISOString(),
      }
    );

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
