import { useState, useEffect, useRef, useCallback } from 'react';
import {
  User,
  Conversation,
  Message,
  ModelInfo,
  MemoryItem,
  DocumentItem,
  AssistantMode,
} from './types';
import { api, clearAuthToken } from './services/api';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { DocumentModal } from './components/DocumentModal';
import { MemoryModal } from './components/MemoryModal';
import { ModelSettingsModal } from './components/ModelSettingsModal';
import { AuthModal } from './components/AuthModal';
import { DesktopGuideModal } from './components/DesktopGuideModal';
import { ElyaExpression } from './components/ElyaMascot';

export default function App() {
  // Authentication & User State
  const [user, setUser] = useState<User | null>(null);

  // Core Data
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [attachedDocument, setAttachedDocument] = useState<DocumentItem | null>(null);

  // AI & Models
  const [activeMode, setActiveMode] = useState<AssistantMode>('chat');
  const [activeModel, setActiveModel] = useState<string>('llama3.1:8b');
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [ollamaOnline, setOllamaOnline] = useState<boolean>(false);
  const [ollamaHost, setOllamaHost] = useState<string>('http://127.0.0.1:11434');
  const [temperature, setTemperature] = useState<number>(0.7);

  // Streaming & Mascot State
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamingContent, setStreamingContent] = useState<string>('');
  const [streamingNotice, setStreamingNotice] = useState<string>('');
  const [streamError, setStreamError] = useState<string>('');
  const [emptyViewKind, setEmptyViewKind] = useState<'welcome' | 'new-chat' | 'empty'>('welcome');
  const [isIdle, setIsIdle] = useState<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // UI & Modals State
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState<boolean>(false);
  const [isMemoryModalOpen, setIsMemoryModalOpen] = useState<boolean>(false);
  const [isModelSettingsModalOpen, setIsModelSettingsModalOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isDesktopGuideModalOpen, setIsDesktopGuideModalOpen] = useState<boolean>(false);

  // Lightweight user inactivity detection -> triggers Sleepy mascot after 45s idle
  useEffect(() => {
    if (isStreaming || isVoiceModalOpen) {
      setIsIdle(false);
      return;
    }

    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const resetIdle = () => {
      setIsIdle(false);
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        setIsIdle(true);
      }, 45000);
    };

    resetIdle();
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'mousemove', 'touchstart'];
    events.forEach(ev => window.addEventListener(ev, resetIdle, { passive: true }));

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      events.forEach(ev => window.removeEventListener(ev, resetIdle));
    };
  }, [isStreaming, isVoiceModalOpen]);

  // Initial Load: User, Conversations, Models, Memories, Docs
  useEffect(() => {
    async function initApp() {
      try {
        const currentUser = await api.getCurrentUser().catch(() => null);
        if (currentUser) {
          setUser(currentUser);
          if (currentUser.preferredModel) setActiveModel(currentUser.preferredModel);
          if (currentUser.temperature !== undefined) setTemperature(currentUser.temperature);
        }

        const convList = await api.getConversations().catch(() => []);
        setConversations(convList);
        if (convList.length > 0) {
          setActiveConversationId(convList[0].id);
          const fullConv = await api.getConversation(convList[0].id).catch(() => null);
          if (fullConv) {
            setMessages(fullConv.messages);
            if (fullConv.conversation.mode) setActiveMode(fullConv.conversation.mode);
          }
        }

        const modelsRes = await api.getModels().catch(() => ({
          models: [],
          ollamaOnline: false,
          ollamaHost: 'http://127.0.0.1:11434',
        }));
        setModels(modelsRes.models);
        setOllamaOnline(modelsRes.ollamaOnline);
        setOllamaHost(modelsRes.ollamaHost);

        const mems = await api.getMemories().catch(() => []);
        setMemories(mems);

        const docs = await api.getDocuments().catch(() => []);
        setDocuments(docs);
      } catch (err) {
        console.warn('[Init Error]:', err);
      }
    }

    initApp();
  }, []);

  // Stop Generation
  const handleStopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setStreamingContent(prevContent => {
      if (prevContent.trim() && activeConversationId) {
        api
          .saveMessage({
            conversationId: activeConversationId,
            role: 'assistant',
            content: prevContent + ' [Generation stopped by user]',
          })
          .then(msg => {
            setMessages(prev => [...prev, msg]);
          })
          .catch(() => {});
      }
      return '';
    });
  }, [activeConversationId]);

  // Handle creating new chat session
  const handleNewChat = useCallback(async () => {
    if (isStreaming) handleStopGeneration();
    setStreamError('');
    setStreamingNotice('');
    setEmptyViewKind('new-chat');
    try {
      const newConv = await api.createConversation({
        title: 'New Conversation',
        model: activeModel,
        mode: activeMode,
      });
      setConversations(prev => [newConv, ...prev]);
      setActiveConversationId(newConv.id);
      setMessages([]);
      setAttachedDocument(null);
    } catch (err: any) {
      console.error('Failed creating conversation:', err);
      setStreamError(err?.message || 'Unable to start a new conversation right now.');
    }
  }, [isStreaming, handleStopGeneration, activeModel, activeMode]);

  // Keyboard Shortcuts (Cmd+K for New Chat, Cmd+Shift+E for Voice)
  const newChatRef = useRef(handleNewChat);
  useEffect(() => {
    newChatRef.current = handleNewChat;
  }, [handleNewChat]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        newChatRef.current();
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setIsVoiceModalOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectConversation = async (id: string) => {
    if (isStreaming) handleStopGeneration();
    setStreamError('');
    setStreamingNotice('');
    setEmptyViewKind('empty');
    setActiveConversationId(id);
    try {
      const data = await api.getConversation(id);
      setMessages(data.messages);
      if (data.conversation.mode) setActiveMode(data.conversation.mode);
      if (data.conversation.model) setActiveModel(data.conversation.model);
    } catch (err: any) {
      console.error('Failed loading conversation:', err);
      setStreamError(err?.message || 'Failed loading conversation history.');
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await api.deleteConversation(id);
      const remaining = conversations.filter(c => c.id !== id);
      setConversations(remaining);

      if (activeConversationId === id) {
        if (remaining.length > 0) {
          handleSelectConversation(remaining[0].id);
        } else {
          setActiveConversationId(null);
          setMessages([]);
          setEmptyViewKind('welcome');
        }
      }
    } catch (err) {
      console.error('Failed deleting conversation:', err);
    }
  };

  const handleRenameConversation = async (id: string, newTitle: string) => {
    try {
      const updated = await api.updateConversation(id, { title: newTitle });
      setConversations(prev => prev.map(c => (c.id === id ? updated : c)));
    } catch (err) {
      console.error('Failed renaming conversation:', err);
    }
  };

  const handleClearAllConversations = async () => {
    try {
      await api.clearAllConversations();
      setConversations([]);
      setActiveConversationId(null);
      setMessages([]);
      setEmptyViewKind('empty');
    } catch (err) {
      console.error('Failed clearing history:', err);
    }
  };

  const handleExportConversation = async (conv: Conversation, format: 'json' | 'markdown' | 'txt') => {
    let convMessages = messages;
    if (conv.id !== activeConversationId) {
      try {
        const fetched = await api.getConversation(conv.id);
        convMessages = fetched.messages;
      } catch (err) {
        console.error('Failed fetching conversation messages for export:', err);
        return;
      }
    }

    let exportData = '';
    let mimeType = 'text/plain';
    let ext = 'txt';

    if (format === 'json') {
      exportData = JSON.stringify({ conversation: conv, messages: convMessages }, null, 2);
      mimeType = 'application/json';
      ext = 'json';
    } else if (format === 'markdown') {
      exportData = `# ${conv.title}\n*Exported from ELYA AI on ${new Date().toLocaleString()}*\n\n---\n\n`;
      convMessages.forEach(m => {
        const roleLabel = m.role === 'user' ? '### User' : '### ELYA AI';
        exportData += `${roleLabel} (${new Date(m.createdAt).toLocaleTimeString()}):\n\n${m.content}\n\n---\n\n`;
      });
      mimeType = 'text/markdown';
      ext = 'md';
    } else {
      exportData = `ELYA AI Conversation: ${conv.title}\n\n`;
      convMessages.forEach(m => {
        exportData += `[${m.role.toUpperCase()}]:\n${m.content}\n\n`;
      });
    }

    const blob = new Blob([exportData], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${conv.title.replace(/[^a-zA-Z0-9_-]/g, '_')}_elya.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Shared streaming helper
  const streamAssistantReply = async (convId: string, historyForPrompt: Message[]) => {
    setIsStreaming(true);
    setStreamingContent('');
    setStreamingNotice('');
    setStreamError('');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let docContext = '';
    if (attachedDocument) {
      docContext = `Attached File: ${attachedDocument.name}\n\nContent:\n${attachedDocument.textContent}`;
    }

    let accumulatedText = '';

    await api.streamChat(
      {
        conversationId: convId,
        messages: historyForPrompt.map(m => ({ role: m.role, content: m.content })),
        model: activeModel,
        mode: activeMode,
        temperature,
        ollamaHost,
        documentContext: docContext,
      },
      chunkText => {
        accumulatedText += chunkText;
        setStreamingContent(accumulatedText);
      },
      async metadata => {
        setIsStreaming(false);
        abortControllerRef.current = null;

        if (accumulatedText.trim()) {
          try {
            const assistantMsg = await api.saveMessage({
              conversationId: convId,
              role: 'assistant',
              content: accumulatedText,
              metadata: {
                model: metadata.model || activeModel,
                tokensCount: metadata.tokensCount,
                tokensPerSecond: metadata.tokensPerSecond,
                inferenceTimeMs: metadata.inferenceTimeMs,
              },
            });
            setMessages(prev => [...prev, assistantMsg]);
          } catch (saveErr) {
            console.error('Failed saving assistant message:', saveErr);
            setMessages(prev => [
              ...prev,
              {
                id: `local_${Date.now()}`,
                conversationId: convId,
                role: 'assistant',
                content: accumulatedText,
                createdAt: new Date().toISOString(),
                metadata: { model: metadata.model || activeModel },
              },
            ]);
          }
        }
        setStreamingContent('');
        api.getConversations().then(setConversations).catch(() => {});
      },
      error => {
        setIsStreaming(false);
        abortControllerRef.current = null;
        console.error('Stream error:', error);
        setStreamError(error.message || 'I ran into an unexpected hiccup generating that reply.');
      },
      controller.signal,
      notice => setStreamingNotice(notice)
    );
  };

  // Handle Sending a Message (Streaming SSE)
  const handleSendMessage = async (userPrompt: string) => {
    if (isStreaming) return;

    let convId = activeConversationId;
    let currentConv = conversations.find(c => c.id === convId);

    if (!convId || !currentConv) {
      try {
        currentConv = await api.createConversation({
          title: userPrompt.slice(0, 35) || 'New Chat',
          model: activeModel,
          mode: activeMode,
        });
        setConversations(prev => [currentConv!, ...prev]);
        setActiveConversationId(currentConv.id);
        convId = currentConv.id;
      } catch (err) {
        console.error('Failed creating conversation:', err);
        return;
      }
    }

    try {
      const userMsg = await api.saveMessage({
        conversationId: convId,
        role: 'user',
        content: userPrompt || `[Attached Document: ${attachedDocument?.name}]`,
      });

      const updatedMessages = [...messages, userMsg];
      setMessages(updatedMessages);
      await streamAssistantReply(convId, updatedMessages);
    } catch (err) {
      console.error('Failed sending message:', err);
    }
  };

  // Regenerate last assistant response without duplicating the user prompt
  const handleRegenerate = async () => {
    if (messages.length === 0 || isStreaming || !activeConversationId) return;
    const lastUserIndex = messages.map(m => m.role).lastIndexOf('user');
    if (lastUserIndex === -1) return;

    const lastUserMessage = messages[lastUserIndex];
    const historyUpToUser = messages.slice(0, lastUserIndex + 1);
    setMessages(historyUpToUser);
    await api.truncateMessagesAfter(activeConversationId, lastUserMessage.id).catch(() => {});
    await streamAssistantReply(activeConversationId, historyUpToUser);
  };

  const handleFeedback = (messageId: string, feedback: 'like' | 'dislike') => {
    setMessages(prev =>
      prev.map(m =>
        m.id === messageId
          ? { ...m, metadata: { ...m.metadata, feedback } }
          : m
      )
    );
    api.saveMessageFeedback(messageId, feedback).catch(() => {});
  };

  const handleSendVoiceQuery = async (query: string): Promise<string> => {
    return new Promise(resolve => {
      let replyAccumulator = '';
      api.streamChat(
        {
          conversationId: activeConversationId || 'voice_session',
          messages: [{ role: 'user', content: query }],
          model: activeModel,
          mode: 'chat',
          temperature,
          ollamaHost,
        },
        chunk => {
          replyAccumulator += chunk;
        },
        () => {
          resolve(replyAccumulator || 'I have completed processing your request.');
        },
        err => {
          resolve(`Error: ${err.message}`);
        }
      );
    });
  };

  const handleUpdateProfile = async (updates: Partial<User>) => {
    try {
      const updated = await api.updateProfile(updates);
      setUser(updated);
    } catch (err) {
      console.error('Failed updating profile:', err);
    }
  };

  const handleLogout = () => {
    if (isStreaming) handleStopGeneration();
    clearAuthToken();
    setUser(null);
    setConversations([]);
    setActiveConversationId(null);
    setMessages([]);
    setMemories([]);
    setDocuments([]);
    setAttachedDocument(null);
    setIsAuthModalOpen(true);
  };

  const activeConv = conversations.find(c => c.id === activeConversationId) || null;
  const mascotExpression: ElyaExpression = isStreaming
    ? 'thinking'
    : streamError
      ? 'crying'
      : isIdle
        ? 'sleepy'
        : messages.length === 0
          ? emptyViewKind === 'new-chat'
            ? 'excited'
            : emptyViewKind === 'welcome'
              ? 'waving'
              : 'happy'
          : 'happy';

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-canvas text-slate-100 font-sans">
      {/* Top Navigation Bar */}
      <Navbar
        user={user}
        activeMode={activeMode}
        onSelectMode={mode => {
          setActiveMode(mode);
          if (activeConversationId) {
            api.updateConversation(activeConversationId, { mode }).catch(() => {});
          }
        }}
        activeModel={activeModel}
        models={models}
        ollamaOnline={ollamaOnline}
        onToggleSidebar={() => setSidebarOpen(prev => !prev)}
        onOpenModelSettings={() => setIsModelSettingsModalOpen(true)}
        onOpenVoice={() => setIsVoiceModalOpen(true)}
        onOpenMemory={() => setIsMemoryModalOpen(true)}
        onOpenDocuments={() => setIsDocumentsModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onOpenDesktopGuide={() => setIsDesktopGuideModalOpen(true)}
        onLogout={handleLogout}
        memoryCount={memories.length}
        documentCount={documents.length}
        mascotExpression={mascotExpression}
      />

      {/* Main Content Area (Sidebar + ChatArea) */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelectConversation={handleSelectConversation}
          onNewChat={handleNewChat}
          onDeleteConversation={handleDeleteConversation}
          onRenameConversation={handleRenameConversation}
          onClearAll={handleClearAllConversations}
          onExportConversation={handleExportConversation}
          ollamaOnline={ollamaOnline}
          onOpenModelSettings={() => setIsModelSettingsModalOpen(true)}
          isOpen={sidebarOpen}
          onToggleOpen={() => setSidebarOpen(!sidebarOpen)}
        />

        <ChatArea
          conversation={activeConv}
          messages={messages}
          isStreaming={isStreaming}
          streamingContent={streamingContent}
          streamingNotice={streamingNotice}
          streamError={streamError}
          onClearError={() => setStreamError('')}
          emptyViewKind={emptyViewKind}
          isIdle={isIdle}
          onSendMessage={handleSendMessage}
          onStopGeneration={handleStopGeneration}
          onRegenerate={handleRegenerate}
          onFeedback={handleFeedback}
          activeMode={activeMode}
          onSelectMode={setActiveMode}
          activeModel={activeModel}
          models={models}
          ollamaOnline={ollamaOnline}
          onOpenDocuments={() => setIsDocumentsModalOpen(true)}
          onOpenVoice={() => setIsVoiceModalOpen(true)}
          onOpenModelSettings={() => setIsModelSettingsModalOpen(true)}
          attachedDocument={attachedDocument}
          onRemoveAttachedDocument={() => setAttachedDocument(null)}
        />
      </div>

      {/* Specialized Modals */}
      <VoiceAssistantModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onSendVoiceQuery={handleSendVoiceQuery}
        activeModel={activeModel}
      />

      <DocumentModal
        isOpen={isDocumentsModalOpen}
        onClose={() => setIsDocumentsModalOpen(false)}
        documents={documents}
        onDocumentUploaded={doc => setDocuments(prev => [doc, ...prev])}
        onDocumentDeleted={id => {
          api.deleteDocument(id).catch(err => console.error('Failed deleting document:', err));
          setDocuments(prev => prev.filter(d => d.id !== id));
          if (attachedDocument?.id === id) setAttachedDocument(null);
        }}
        onAttachDocument={doc => setAttachedDocument(doc)}
        attachedDocId={attachedDocument?.id}
      />

      <MemoryModal
        isOpen={isMemoryModalOpen}
        onClose={() => setIsMemoryModalOpen(false)}
        user={user}
        memories={memories}
        onMemoryAdded={mem => setMemories(prev => [mem, ...prev])}
        onMemoryDeleted={id => {
          api.deleteMemory(id).catch(err => console.error('Failed deleting memory:', err));
          setMemories(prev => prev.filter(m => m.id !== id));
        }}
        onUpdateProfile={handleUpdateProfile}
      />

      <ModelSettingsModal
        isOpen={isModelSettingsModalOpen}
        onClose={() => setIsModelSettingsModalOpen(false)}
        activeModel={activeModel}
        onSelectModel={modelId => {
          setActiveModel(modelId);
          if (user) handleUpdateProfile({ preferredModel: modelId });
        }}
        models={models}
        ollamaOnline={ollamaOnline}
        ollamaHost={ollamaHost}
        onUpdateOllamaHost={host => {
          setOllamaHost(host);
          api
            .getModels(host)
            .then(res => {
              setModels(res.models);
              setOllamaOnline(res.ollamaOnline);
            })
            .catch(() => {});
        }}
        temperature={temperature}
        onUpdateTemperature={temp => {
          setTemperature(temp);
          if (user) handleUpdateProfile({ temperature: temp });
        }}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={async loggedUser => {
          setUser(loggedUser);
          if (loggedUser.preferredModel) setActiveModel(loggedUser.preferredModel);
          if (loggedUser.temperature !== undefined) setTemperature(loggedUser.temperature);
          setAttachedDocument(null);
          const convList = await api.getConversations().catch(() => []);
          setConversations(convList);
          if (convList.length > 0) {
            setActiveConversationId(convList[0].id);
            const fullConv = await api.getConversation(convList[0].id).catch(() => null);
            setMessages(fullConv ? fullConv.messages : []);
          } else {
            setActiveConversationId(null);
            setMessages([]);
          }
          api.getMemories().then(setMemories).catch(() => {});
          api.getDocuments().then(setDocuments).catch(() => {});
        }}
      />

      <DesktopGuideModal
        isOpen={isDesktopGuideModalOpen}
        onClose={() => setIsDesktopGuideModalOpen(false)}
      />
    </div>
  );
}
