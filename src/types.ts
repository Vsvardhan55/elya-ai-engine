export type PrimaryTab = 'use' | 'actions' | 'manage';

export type ActionId =
  | 'summarize'
  | 'explain'
  | 'translate'
  | 'write'
  | 'grammar'
  | 'ideas'
  | 'document';

export type AssistantMode = 'chat' | ActionId;

export type ThemeMode = 'light' | 'dark';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: string;
  customInstructions?: string;
}

export interface MessageMetadata {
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
  model?: string;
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

export interface AiStatus {
  online: boolean;
  statusText: string;
  message?: string;
}
