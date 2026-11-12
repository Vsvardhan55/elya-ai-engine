export type AssistantMode = 'chat' | 'coding' | 'writing' | 'learning' | 'document' | 'creative';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: string;
  customInstructions?: string;
  preferredModel?: string;
  temperature?: number;
}

export interface MessageMetadata {
  model?: string;
  tokensPerSecond?: number;
  tokensCount?: number;
  inferenceTimeMs?: number;
  thoughtProcess?: string;
  sources?: string[];
  feedback?: 'like' | 'dislike';
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  metadata?: MessageMetadata;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  model: string;
  mode: AssistantMode;
  systemPrompt?: string;
  attachedDocumentIds?: string[];
}

export interface ModelInfo {
  id: string;
  name: string;
  provider: 'ollama' | 'cloud';
  size: string;
  description: string;
  recommended?: boolean;
  isInstalled?: boolean;
  isOnline?: boolean;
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

export interface OllamaStatus {
  online: boolean;
  latencyMs: number;
  host: string;
  models: Array<{ name: string; size: number }>;
  error?: string;
}
