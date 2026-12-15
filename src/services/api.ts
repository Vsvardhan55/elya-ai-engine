import { User, Conversation, Message, MemoryItem, DocumentItem, AiStatus, AssistantMode } from '../types';

let inMemoryAuthToken: string | null = null;

if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem('elya_auth_token');
  } catch {
    // Ignore storage access restrictions
  }
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setAuthToken(token: string) {
  inMemoryAuthToken = token;
}

export function clearAuthToken() {
  inMemoryAuthToken = null;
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
    throw new Error(errorBody.error || `Request failed (${response.status})`);
  }

  return response.json();
}

export const api = {
  // Auth
  async login(identifier: string, password: string): Promise<{ token: string; user: User }> {
    const res = await request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, email: identifier, password }),
    });
    setAuthToken(res.token);
    return res;
  },

  async register(
    name: string,
    email: string,
    password: string,
    accessId?: string,
    avatar?: string,
    companionId?: string,
    companionName?: string
  ): Promise<{ token: string; user: User }> {
    const res = await request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, accessId, avatar, companionId, companionName }),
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

  // Cloud AI Status
  async getAiStatus(verify = false): Promise<AiStatus> {
    return request<AiStatus>(verify ? '/api/ai/status?verify=1' : '/api/ai/status');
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

  async updateMessage(id: string, content: string): Promise<Message> {
    const res = await request<{ message: Message }>(`/api/messages/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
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

  // Stream Gemini Cloud Chat & Actions via SSE
  async streamChat(
    payload: {
      messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
      mode?: AssistantMode;
      documentContext?: string;
    },
    onChunk: (text: string) => void,
    onDone: () => void,
    onError: (err: Error) => void,
    abortSignal?: AbortSignal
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
        const errBody = await response.json().catch(() => null);
        throw new Error(errBody?.error || 'ELYA is taking a little break. Please try again soon. 💜');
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
            if (data.error && !doneCalled) {
              doneCalled = true;
              onError(new Error(data.error));
              return;
            }
            if (data.text) {
              onChunk(data.text);
            }
            if (data.done && !doneCalled) {
              doneCalled = true;
              onDone();
            }
          } catch {
            // Ignore partial JSON frames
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
        onDone();
      }
    } catch (err: unknown) {
      if ((err as Error)?.name !== 'AbortError') {
        onError(
          err instanceof Error
            ? err
            : new Error('ELYA is taking a little break. Please try again soon. 💜')
        );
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

  async updateMemory(id: string, updates: { fact?: string; category?: string }): Promise<MemoryItem> {
    const res = await request<{ memory: MemoryItem }>(`/api/memories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return res.memory;
  },

  async deleteMemory(id: string): Promise<void> {
    await request(`/api/memories/${id}`, { method: 'DELETE' });
  },

  async clearAllMemories(): Promise<void> {
    await request('/api/memories', { method: 'DELETE' });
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
};
