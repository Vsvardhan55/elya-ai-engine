import { User, Conversation, Message, ModelInfo, MemoryItem, DocumentItem, OllamaStatus } from '../types';

const TOKEN_KEY = 'elya_auth_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(errorBody.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const res = await request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(res.token);
    return res;
  },

  async register(name: string, email: string, password: string): Promise<{ token: string; user: User }> {
    const res = await request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setAuthToken(res.token);
    return res;
  },

  async getCurrentUser(): Promise<User> {
    const res = await request<{ user: User }>('/api/auth/me');
    return res.user;
  },

  async updateProfile(updates: Partial<User>): Promise<User> {
    const res = await request<{ user: User }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return res.user;
  },

  // Ollama & Models
  async getModels(host?: string): Promise<{ models: ModelInfo[]; ollamaOnline: boolean; ollamaHost: string }> {
    const query = host ? `?host=${encodeURIComponent(host)}` : '';
    return request<{ models: ModelInfo[]; ollamaOnline: boolean; ollamaHost: string }>(`/api/models${query}`);
  },

  async getOllamaStatus(host?: string): Promise<OllamaStatus> {
    const query = host ? `?host=${encodeURIComponent(host)}` : '';
    return request<OllamaStatus>(`/api/ollama/status${query}`);
  },

  // Conversations
  async getConversations(): Promise<Conversation[]> {
    const res = await request<{ conversations: Conversation[] }>('/api/conversations');
    return res.conversations;
  },

  async createConversation(data: Partial<Conversation>): Promise<Conversation> {
    const res = await request<{ conversation: Conversation }>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.conversation;
  },

  async getConversation(id: string): Promise<{ conversation: Conversation; messages: Message[] }> {
    return request<{ conversation: Conversation; messages: Message[] }>(`/api/conversations/${id}`);
  },

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation> {
    const res = await request<{ conversation: Conversation }>(`/api/conversations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return res.conversation;
  },

  async deleteConversation(id: string): Promise<void> {
    await request(`/api/conversations/${id}`, { method: 'DELETE' });
  },

  async clearAllConversations(): Promise<void> {
    await request('/api/conversations', { method: 'DELETE' });
  },

  async saveMessage(data: {
    conversationId: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    metadata?: Record<string, unknown>;
  }): Promise<Message> {
    const res = await request<{ message: Message }>('/api/messages', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.message;
  },

  async saveMessageFeedback(messageId: string, feedback: 'like' | 'dislike'): Promise<Message> {
    const res = await request<{ message: Message }>(`/api/messages/${messageId}/feedback`, {
      method: 'PATCH',
      body: JSON.stringify({ feedback }),
    });
    return res.message;
  },

  async truncateMessagesAfter(conversationId: string, messageId: string): Promise<void> {
    await request(`/api/conversations/${conversationId}/messages-after/${messageId}`, {
      method: 'DELETE',
    });
  },

  // Stream Chat SSE
  async streamChat(
    payload: {
      conversationId: string;
      messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
      model: string;
      mode?: string;
      temperature?: number;
      ollamaHost?: string;
      documentContext?: string;
    },
    onChunk: (text: string) => void,
    onDone: (metadata: {
      model?: string;
      tokensCount?: number;
      tokensPerSecond?: number;
      inferenceTimeMs?: number;
    }) => void,
    onError: (err: Error) => void,
    abortSignal?: AbortSignal,
    onNotice?: (notice: string) => void
  ) {
    const token = getAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: abortSignal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Chat stream failed with status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let doneCalled = false;

      const handleEventBlock = (block: string) => {
        for (const rawLine of block.split('\n')) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const dataStr = line.slice(5).trim();
          if (!dataStr) continue;
          try {
            const data = JSON.parse(dataStr);
            if (data.error) {
              onError(new Error(data.error));
              doneCalled = true;
              return;
            }
            if (data.notice && onNotice) {
              onNotice(data.notice);
            }
            if (data.text) {
              onChunk(data.text);
            }
            if (data.done && !doneCalled) {
              doneCalled = true;
              onDone({
                model: data.model,
                tokensCount: data.tokensCount,
                tokensPerSecond: data.tokensPerSecond,
                inferenceTimeMs: data.inferenceTimeMs,
              });
            }
          } catch {
            // Ignore partial JSON parsing errors
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() || '';

        for (const block of blocks) {
          handleEventBlock(block);
        }
      }

      const trailing = (buffer + decoder.decode()).trim();
      if (trailing) {
        handleEventBlock(trailing);
      }

      if (!doneCalled) {
        onDone({});
      }
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') {
        console.log('[StreamChat] Request aborted by user.');
      } else {
        onError(err as Error);
      }
    }
  },

  // Memories
  async getMemories(): Promise<MemoryItem[]> {
    const res = await request<{ memories: MemoryItem[] }>('/api/memories');
    return res.memories;
  },

  async addMemory(fact: string, category?: string): Promise<MemoryItem> {
    const res = await request<{ memory: MemoryItem }>('/api/memories', {
      method: 'POST',
      body: JSON.stringify({ fact, category }),
    });
    return res.memory;
  },

  async deleteMemory(id: string): Promise<void> {
    await request(`/api/memories/${id}`, { method: 'DELETE' });
  },

  // Documents
  async getDocuments(): Promise<DocumentItem[]> {
    const res = await request<{ documents: DocumentItem[] }>('/api/documents');
    return res.documents;
  },

  async uploadDocument(data: { name: string; textContent: string; mimeType?: string; fileSize?: number }): Promise<DocumentItem> {
    const res = await request<{ document: DocumentItem }>('/api/documents/upload', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.document;
  },

  async deleteDocument(id: string): Promise<void> {
    await request(`/api/documents/${id}`, { method: 'DELETE' });
  },

  // Voice Status
  async getVoiceStatus(): Promise<{ status: string; service: string; wakeWord: string }> {
    return request<{ status: string; service: string; wakeWord: string }>('/api/voice/status');
  },
};
