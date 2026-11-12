import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Conversation,
  Message,
  ModelInfo,
  MemoryItem,
  DocumentItem,
  AssistantMode,
} from './types';
import { api, getAuthToken, clearAuthToken } from './services/api';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { DocumentModal } from './components/DocumentModal';
import { MemoryModal } from './components/MemoryModal';
import { ModelSettingsModal } from './components/ModelSettingsModal';
import { AuthModal } from './components/AuthModal';
import { DesktopGuideModal } from './components/DesktopGuideModal';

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

  // Streaming State
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamingContent, setStreamingContent] = useState<string>('');
  const [streamingNotice, setStreamingNotice] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  // UI & Modals State
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState<boolean>(false);
  const [isMemoryModalOpen, setIsMemoryModalOpen] = useState<boolean>(false);
  const [isModelSettingsModalOpen, setIsModelSettingsModalOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isDesktopGuideModalOpen, setIsDesktopGuideModalOpen] = useState<boolean>(false);

  // Initial Load: User, Conversations, Models, Memories, Docs
  useEffect(() => {
    async function initApp() {
      try {
        // Fetch User (or default demo user)
        const currentUser = await api.getCurrentUser().catch(() => null);
        if (currentUser) {
          setUser(currentUser);
          if (currentUser.preferredModel) setActiveModel(currentUser.preferredModel);
          if (currentUser.temperature !== undefined) setTemperature(currentUser.temperature);
        }

        // Fetch Conversations
        const convList = await api.getConversations().catch(() => []);
        setConversations(convList);
        if (convList.length > 0) {
          setActiveConversationId(convList[0].id);
          const fullConv = await api.getConversation(convList[0].id);
          setMessages(fullConv.messages);
          if (fullConv.conversation.mode) setActiveMode(fullConv.conversation.mode);
        }

        // Fetch Models & Ollama Status
        const modelsRes = await api.getModels().catch(() => ({ models: [], ollamaOnline: false, ollamaHost: 'http://127.0.0.1:11434' }));
        setModels(modelsRes.models);
        setOllamaOnline(modelsRes.ollamaOnline);
        setOllamaHost(modelsRes.ollamaHost);

        // Fetch Memories & Documents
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

  // Keyboard Shortcuts (Cmd+K for New Chat, Cmd+Shift+E for Voice)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewChat();
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setIsVoiceModalOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Handle switching active conversation
  const handleSelectConversation = async (id: string) => {
    if (isStreaming) handleStopGeneration();
    setActiveConversationId(id);
    try {
      const data = await api.getConversation(id);
      setMessages(data.messages);
      if (data.conversation.mode) setActiveMode(data.conversation.mode);
      if (data.conversation.model) setActiveModel(data.conversation.model);
    } catch (err) {
      console.error('Failed loading conversation:', err);
    }
  };

  // Handle creating new chat session
  const handleNewChat = async () => {
    if (isStreaming) handleStopGeneration();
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
    } catch (err) {
      console.error('Failed creating conversation:', err);
    }
  };

  // Handle deleting conversation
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
        }
      }
    } catch (err) {
      console.error('Failed deleting conversation:', err);
    }
  };

  // Handle renaming conversation
  const handleRenameConversation = async (id: string, newTitle: string) => {
    try {
      const updated = await api.updateConversation(id, { title: newTitle });
      setConversations(prev => prev.map(c => (c.id === id ? updated : c)));
    } catch (err) {
      console.error('Failed renaming conversation:', err);
    }
  };

  // Handle clearing all conversations
  const handleClearAllConversations = async () => {
    if (confirm('Are you sure you want to clear all conversation history?')) {
      try {
        await api.clearAllConversations();
        setConversations([]);
        setActiveConversationId(null);
        setMessages([]);
      } catch (err) {
        console.error('Failed clearing history:', err);
      }
    }
  };

  // Handle exporting conversation (Markdown / JSON / Plain Text)
  const handleExportConversation = (conv: Conversation, format: 'json' | 'markdown' | 'txt') => {
    const convMessages = messages;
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
        const roleLabel = m.role === 'user' ? '### 👤 User' : '### ⚡ ELYA AI';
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

  // Handle Sending a Message (Streaming SSE)
  const handleSendMessage = async (userPrompt: string) => {
    if (isStreaming) return;

    let convId = activeConversationId;
    let currentConv = conversations.find(c => c.id === convId);

    // Create conversation on the fly if none selected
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

    // Prepare Document context if document attached
    let docContext = '';
    if (attachedDocument) {
      docContext = `Attached File: ${attachedDocument.name}\n\nContent:\n${attachedDocument.textContent}`;
    }

    // Save user message to DB
    const userMsg = await api.saveMessage({
      conversationId: convId,
      role: 'user',
      content: userPrompt || `[Attached Document: ${attachedDocument?.name}]`,
    });

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);

    // Prepare streaming
    setIsStreaming(true);
    setStreamingContent('');
    setStreamingNotice('');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulatedText = '';

    await api.streamChat(
      {
        conversationId: convId,
        messages: updatedMessages.map(m => ({ role: m.role, content: m.content })),
        model: activeModel,
        mode: activeMode,
        temperature,
        ollamaHost,
        documentContext: docContext,
      },
      (chunkText) => {
        accumulatedText += chunkText;
        setStreamingContent(accumulatedText);
      },
      async (metadata) => {
        setIsStreaming(false);
        abortControllerRef.current = null;

        // Save assistant message to DB
        if (accumulatedText.trim()) {
          const assistantMsg = await api.saveMessage({
            conversationId: convId!,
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
        }
        setStreamingContent('');

        // Refresh conversation list for updated timestamp / title
        api.getConversations().then(setConversations);
      },
      (error) => {
        setIsStreaming(false);
        abortControllerRef.current = null;
        console.error('Stream error:', error);
        setStreamingNotice(`Error during generation: ${error.message}`);
      },
      controller.signal
    );
  };

  // Stop Generation
  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    if (streamingContent.trim() && activeConversationId) {
      api.saveMessage({
        conversationId: activeConversationId,
        role: 'assistant',
        content: streamingContent + ' [Generation stopped by user]',
      }).then(msg => {
        setMessages(prev => [...prev, msg]);
        setStreamingContent('');
      });
    }
  };

  // Regenerate last response
  const handleRegenerate = () => {
    if (messages.length === 0 || isStreaming) return;
    const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMessage) {
      handleSendMessage(lastUserMessage.content);
    }
  };

  // Feedback on message
  const handleFeedback = (messageId: string, feedback: 'like' | 'dislike') => {
    setMessages(prev =>
      prev.map(m =>
        m.id === messageId
          ? { ...m, metadata: { ...m.metadata, feedback } }
          : m
      )
    );
  };

  // Voice Assistant Bridge Query Handler (for J.A.R.V.I.S. Voice Room)
  const handleSendVoiceQuery = async (query: string): Promise<string> => {
    return new Promise((resolve) => {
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
        (chunk) => {
          replyAccumulator += chunk;
        },
        () => {
          resolve(replyAccumulator || 'I have completed processing your request.');
        },
        (err) => {
          resolve(`Error: ${err.message}`);
        }
      );
    });
  };

  // Profile update
  const handleUpdateProfile = async (updates: Partial<User>) => {
    try {
      const updated = await api.updateProfile(updates);
      setUser(updated);
    } catch (err) {
      console.error('Failed updating profile:', err);
    }
  };

  const handleLogout = () => {
    clearAuthToken();
    setUser(null);
    setIsAuthModalOpen(true);
  };

  const activeConv = conversations.find(c => c.id === activeConversationId) || null;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-neutral-950 text-neutral-100 font-sans selection:bg-cyan-500/20 selection:text-cyan-300">
      {/* Top Navigation Bar */}
      <Navbar
        user={user}
        activeMode={activeMode}
        onSelectMode={mode => {
          setActiveMode(mode);
          if (activeConversationId) {
            api.updateConversation(activeConversationId, { mode });
          }
        }}
        activeModel={activeModel}
        models={models}
        ollamaOnline={ollamaOnline}
        onOpenModelSettings={() => setIsModelSettingsModalOpen(true)}
        onOpenVoice={() => setIsVoiceModalOpen(true)}
        onOpenMemory={() => setIsMemoryModalOpen(true)}
        onOpenDocuments={() => setIsDocumentsModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onOpenDesktopGuide={() => setIsDesktopGuideModalOpen(true)}
        onLogout={handleLogout}
        memoryCount={memories.length}
        documentCount={documents.length}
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
          ollamaHost={ollamaHost}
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
        onDocumentDeleted={id => setDocuments(prev => prev.filter(d => d.id !== id))}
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
          api.deleteMemory(id);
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
          api.getModels(host).then(res => {
            setModels(res.models);
            setOllamaOnline(res.ollamaOnline);
          });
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
        onAuthSuccess={loggedUser => {
          setUser(loggedUser);
          api.getConversations().then(setConversations);
          api.getMemories().then(setMemories);
          api.getDocuments().then(setDocuments);
        }}
      />

      <DesktopGuideModal
        isOpen={isDesktopGuideModalOpen}
        onClose={() => setIsDesktopGuideModalOpen(false)}
      />
    </div>
  );
}
