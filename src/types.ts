export type PrimaryTab = 'home' | 'use' | 'manage';

export type WorkspaceView =
  | 'home'
  | 'chat'
  | 'history'
  | 'tools'
  | 'companions'
  | 'documents'
  | 'voice'
  | 'projects'
  | 'profile'
  | 'settings'
  | 'help';

export interface WorkspaceProject {
  id: string;
  name: string;
  description: string;
  conversationIds: string[];
  documentIds: string[];
  createdAt: string;
}

export type ActionId =
  | 'write'
  | 'grammar'
  | 'rewrite'
  | 'email'
  | 'captions'
  | 'story'
  | 'tone_shift'
  | 'explain'
  | 'summarize'
  | 'translate'
  | 'study_notes'
  | 'quiz'
  | 'eli5'
  | 'ideas'
  | 'document'
  | 'extract'
  | 'organize'
  | 'meeting_notes'
  | 'pros_cons'
  | 'code_helper'
  | 'debug_code'
  | 'explain_code'
  | 'daily_planner'
  | 'recipe_meal'
  | 'workout_wellness';

export type AssistantMode = 'chat' | ActionId;

export type ThemeMode = 'light' | 'dark';

export type ResponseStyle = 'balanced' | 'concise' | 'detailed';

export interface UserSettings {
  language?: string;
  responseStyle?: ResponseStyle;
  voiceSpeed?: number;
  autoSpeak?: boolean;
  useMemory?: boolean;
}

export interface User {
  id: string;
  email: string;
  accessId?: string;
  name: string;
  avatar?: string;
  companionId?: string;
  companionName?: string;
  createdAt: string;
  customInstructions?: string;
  settings?: UserSettings;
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
