import { useState, useEffect, useRef, useCallback } from 'react';
import {
  ActionId,
  AiStatus,
  Conversation,
  DocumentItem,
  MemoryItem,
  Message,
  ThemeMode,
  User,
  WorkspaceView,
} from './types';
import { api, clearAuthToken } from './services/api';
import { CompanionCharacter } from './data/companions';
import { AppShell } from './components/layout';
import { LoadingBrand } from './components/branding';
import { ErrorBoundary, ToastProvider } from './components/ui';
import { HomeView } from './components/HomeView';
import { ChatArea } from './components/ChatArea';
import { ActionsPanel } from './components/ActionsPanel';
import { ManageView } from './components/ManageView';
import { CompanionsView } from './components/companions/CompanionsView';
import { VoiceStudioView } from './components/voice/VoiceStudioView';
import { ProjectsView } from './components/projects/ProjectsView';
import { HelpSupportView } from './components/help/HelpSupportView';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { DocumentModal } from './components/DocumentModal';
import { AuthModal } from './components/AuthModal';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './components/AuthPages';

type AuthPageView = 'none' | 'login' | 'register' | 'forgot-password' | 'reset-password';

const RECENT_TOOLS_KEY = 'elya_recent_tools';

function getInitialAuthPage(): AuthPageView {
  if (typeof window === 'undefined') return 'none';
  const p = window.location.pathname.toLowerCase();
  if (p === '/login') return 'login';
  if (p === '/register') return 'register';
  if (p === '/forgot-password') return 'forgot-password';
  if (p === '/reset-password') return 'reset-password';
  return 'none';
}

function loadRecentToolIds(): ActionId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_TOOLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function ElyaWorkspace() {
  // Unified workspace navigation
  const [activeView, setActiveView] = useState<WorkspaceView>('home');
  const [authPage, setAuthPage] = useState<AuthPageView>(getInitialAuthPage);
  const [selectedActionId, setSelectedActionId] = useState<ActionId | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [recentToolIds, setRecentToolIds] = useState<ActionId[]>(loadRecentToolIds);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    try {
      return window.localStorage.getItem('elya_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  // Cloud AI Status
  const [aiStatus, setAiStatus] = useState<AiStatus>({
    online: true,
    statusText: 'Cloud AI is ready.',
  });

  // User & Workspace Data
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [attachedDocument, setAttachedDocument] = useState<DocumentItem | null>(null);

  // Streaming & Mascot State
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamingContent, setStreamingContent] = useState<string>('');
  const [streamError, setStreamError] = useState<string>('');
  const [emptyViewKind, setEmptyViewKind] = useState<'welcome' | 'new-chat' | 'empty'>('welcome');
  const [isIdle, setIsIdle] = useState<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Modals
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  // Sync theme to <html> class + localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('elya_theme', theme);
    } catch {
      // Ignore storage access restrictions
    }
  }, [theme]);

  const handleToggleTheme = useCallback((nextTheme?: ThemeMode) => {
    setTheme(prev => (nextTheme ? nextTheme : prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToolUsed = useCallback((actionId: ActionId) => {
    setRecentToolIds(prev => {
      const next = [actionId, ...prev.filter(id => id !== actionId)].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const navigateAuthPage = useCallback((nextPage: AuthPageView) => {
    setAuthPage(nextPage);
    if (typeof window !== 'undefined') {
      const targetPath =
        nextPage === 'login'
          ? '/login'
          : nextPage === 'register'
            ? '/register'
            : nextPage === 'forgot-password'
              ? '/forgot-password'
              : nextPage === 'reset-password'
                ? '/reset-password'
                : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => setAuthPage(getInitialAuthPage());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Gentle idle detection -> Sleepy mascot after 45s
  useEffect(() => {
    if (isStreaming || isVoiceModalOpen) {
      setIsIdle(false);
      return;
    }

    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const resetIdle = () => {
      setIsIdle(false);
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => setIsIdle(true), 45000);
    };

    resetIdle();
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'mousemove', 'touchstart'];
    events.forEach(ev => window.addEventListener(ev, resetIdle, { passive: true }));

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      events.forEach(ev => window.removeEventListener(ev, resetIdle));
    };
  }, [isStreaming, isVoiceModalOpen]);

  const refreshAiStatus = useCallback(async (verify = false) => {
    try {
      const status = await api.getAiStatus(verify);
      setAiStatus(status);
    } catch {
      setAiStatus({
        online: false,
        statusText: 'Connection unavailable. Please try again.',
      });
    }
  }, []);

  // Initial Load: Status, User, Conversations, Memories, Documents
  useEffect(() => {
    let active = true;
    async function initApp() {
      try {
        refreshAiStatus(false).catch(() => {});

        const currentUser = await api.getCurrentUser().catch(() => null);
        if (active && currentUser) setUser(currentUser);

        const convList = await api.getConversations().catch(() => []);
        if (active) setConversations(convList);
        if (active && convList.length > 0) {
          setActiveConversationId(convList[0].id);
          const fullConv = await api.getConversation(convList[0].id).catch(() => null);
          if (active && fullConv) setMessages(fullConv.messages);
        }

        const [mems, docs] = await Promise.all([
          api.getMemories().catch(() => []),
          api.getDocuments().catch(() => []),
        ]);
        if (active) {
          setMemories(mems);
          setDocuments(docs);
        }
      } finally {
        if (active) setIsBootstrapping(false);
      }
    }

    initApp();
    return () => {
      active = false;
    };
  }, [refreshAiStatus]);

  const autoSpeakReply = useCallback(
    (text: string) => {
      if (!user?.settings?.autoSpeak || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      window.speechSynthesis.cancel();
      const clean = text.replace(/```[\s\S]*?```/g, 'Code omitted.').replace(/[#*`_]/g, '');
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.rate = user?.settings?.voiceSpeed ?? 1.0;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
    },
    [user?.settings?.autoSpeak, user?.settings?.voiceSpeed]
  );

  // Stop Streaming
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
            content: prevContent,
          })
          .then(msg => setMessages(prev => [...prev, msg]))
          .catch(() => {});
      }
      return '';
    });
  }, [activeConversationId]);

  // Start New Chat
  const handleNewChat = useCallback(async () => {
    if (isStreaming) handleStopGeneration();
    setStreamError('');
    setEmptyViewKind('new-chat');
    setActiveView('chat');
    try {
      const newConv = await api.createConversation({
        title: 'New Conversation',
        mode: 'chat',
      });
      setConversations(prev => [newConv, ...prev]);
      setActiveConversationId(newConv.id);
      setMessages([]);
      setAttachedDocument(null);
    } catch (err: any) {
      setStreamError(err?.message || 'Unable to start a new conversation right now.');
    }
  }, [isStreaming, handleStopGeneration]);

  // Keyboard shortcuts: Cmd/Ctrl+K for New Chat, Cmd/Ctrl+Shift+E for Voice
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
    setEmptyViewKind('empty');
    setActiveView('chat');
    setActiveConversationId(id);
    try {
      const data = await api.getConversation(id);
      setMessages(data.messages);
    } catch (err: any) {
      setStreamError(err?.message || 'Unable to load conversation.');
    }
  };

  const handleClearCurrentConversation = async () => {
    if (isStreaming) handleStopGeneration();
    setStreamError('');
    setEmptyViewKind('new-chat');
    if (!activeConversationId) {
      setMessages([]);
      setAttachedDocument(null);
      return;
    }

    const oldId = activeConversationId;
    try {
      await api.deleteConversation(oldId);
      const fresh = await api.createConversation({ title: 'New Conversation', mode: 'chat' });
      setConversations(prev => [fresh, ...prev.filter(c => c.id !== oldId)]);
      setActiveConversationId(fresh.id);
      setMessages([]);
      setAttachedDocument(null);
    } catch (err: any) {
      setStreamError(err?.message || 'Unable to clear conversation right now.');
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await api.deleteConversation(id);
      const remaining = conversations.filter(c => c.id !== id);
      setConversations(remaining);

      if (activeConversationId === id) {
        if (remaining.length > 0) {
          setActiveConversationId(remaining[0].id);
          const data = await api.getConversation(remaining[0].id).catch(() => null);
          setMessages(data ? data.messages : []);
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
      setEmptyViewKind('welcome');
    } catch (err) {
      console.error('Failed clearing history:', err);
    }
  };

  const handleExportConversation = async (conv: Conversation, format: 'markdown' | 'json') => {
    let convMessages = messages;
    if (conv.id !== activeConversationId) {
      try {
        const fetched = await api.getConversation(conv.id);
        convMessages = fetched.messages;
      } catch {
        return;
      }
    }

    let exportData = '';
    let mimeType = 'text/plain';
    let ext = 'md';

    if (format === 'json') {
      exportData = JSON.stringify({ conversation: conv, messages: convMessages }, null, 2);
      mimeType = 'application/json';
      ext = 'json';
    } else {
      exportData = `# ${conv.title}\n*Exported from ELYA AI on ${new Date().toLocaleString()}*\n\n---\n\n`;
      convMessages.forEach(m => {
        const label = m.role === 'user' ? '### You' : '### ELYA';
        exportData += `${label}\n\n${m.content}\n\n---\n\n`;
      });
      mimeType = 'text/markdown';
      ext = 'md';
    }

    const blob = new Blob([exportData], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${conv.title.replace(/[^a-zA-Z0-9_-]/g, '_')}_elya.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Stream Gemini response
  const streamAssistantReply = async (convId: string, historyForPrompt: Message[]) => {
    setIsStreaming(true);
    setStreamingContent('');
    setStreamError('');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const docContext = attachedDocument
      ? `Attached File: ${attachedDocument.name}\n\nContent:\n${attachedDocument.textContent}`
      : undefined;

    let accumulatedText = '';

    await api.streamChat(
      {
        messages: historyForPrompt.map(m => ({ role: m.role, content: m.content })),
        mode: 'chat',
        documentContext: docContext,
      },
      chunkText => {
        accumulatedText += chunkText;
        setStreamingContent(accumulatedText);
      },
      async () => {
        setIsStreaming(false);
        abortControllerRef.current = null;
        setAiStatus({ online: true, statusText: 'Cloud AI is ready.' });

        if (accumulatedText.trim()) {
          autoSpeakReply(accumulatedText);
          try {
            const assistantMsg = await api.saveMessage({
              conversationId: convId,
              role: 'assistant',
              content: accumulatedText,
            });
            setMessages(prev => [...prev, assistantMsg]);
          } catch {
            setMessages(prev => [
              ...prev,
              {
                id: `local_${Date.now()}`,
                conversationId: convId,
                role: 'assistant',
                content: accumulatedText,
                createdAt: new Date().toISOString(),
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
        setStreamError(error.message || 'ELYA is temporarily unavailable. Please try again soon.');
        refreshAiStatus(false).catch(() => {});
      },
      controller.signal
    );
  };

  const handleSendMessage = async (userPrompt: string) => {
    if (isStreaming) return;
    setActiveView('chat');

    let convId = activeConversationId;
    let currentConv = conversations.find(c => c.id === convId);
    let currentMessages = messages;

    if (!convId || !currentConv) {
      try {
        currentConv = await api.createConversation({
          title: userPrompt.slice(0, 35) || 'New Conversation',
          mode: 'chat',
        });
        setConversations(prev => [currentConv!, ...prev]);
        setActiveConversationId(currentConv.id);
        convId = currentConv.id;
        currentMessages = [];
      } catch (err: any) {
        setStreamError(err?.message || 'Unable to start conversation.');
        return;
      }
    }

    try {
      const userMsg = await api.saveMessage({
        conversationId: convId,
        role: 'user',
        content: userPrompt || `[Attached Document: ${attachedDocument?.name}]`,
      });

      const updatedMessages = [...currentMessages, userMsg];
      setMessages(updatedMessages);
      await streamAssistantReply(convId, updatedMessages);
    } catch (err: any) {
      setStreamError(err?.message || 'Unable to send message right now.');
    }
  };

  // Start fresh conversation straight from HOME quick input
  const handleSendFromHome = async (prompt: string) => {
    if (isStreaming) handleStopGeneration();
    setStreamError('');
    setActiveView('chat');

    try {
      const fresh = await api.createConversation({
        title: prompt.slice(0, 35) || 'New Conversation',
        mode: 'chat',
      });
      setConversations(prev => [fresh, ...prev]);
      setActiveConversationId(fresh.id);
      const userMsg = await api.saveMessage({
        conversationId: fresh.id,
        role: 'user',
        content: prompt || `[Attached Document: ${attachedDocument?.name}]`,
      });
      setMessages([userMsg]);
      await streamAssistantReply(fresh.id, [userMsg]);
    } catch (err: any) {
      setStreamError(err?.message || 'Unable to start conversation.');
    }
  };

  // Inline Edit & Resend User Message
  const handleEditAndResend = async (messageId: string, updatedContent: string) => {
    if (isStreaming || !activeConversationId || !updatedContent.trim()) return;
    const msgIdx = messages.findIndex(m => m.id === messageId);
    if (msgIdx === -1) return;

    try {
      const updatedMsg = await api.updateMessage(messageId, updatedContent.trim());
      const truncated = messages.slice(0, msgIdx + 1).map((m, idx) =>
        idx === msgIdx ? updatedMsg : m
      );
      setMessages(truncated);
      await api.truncateMessagesAfter(activeConversationId, messageId).catch(() => {});
      await streamAssistantReply(activeConversationId, truncated);
    } catch (err: any) {
      setStreamError(err?.message || 'Unable to update and resend message.');
    }
  };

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

  const handleContinueActionInChat = async (
    title: string,
    userPrompt: string,
    assistantReply: string
  ) => {
    try {
      const conv = await api.createConversation({
        title: `${title}: ${userPrompt.slice(0, 24)}`,
        mode: 'chat',
      });
      const uMsg = await api.saveMessage({
        conversationId: conv.id,
        role: 'user',
        content: userPrompt,
      });
      const aMsg = await api.saveMessage({
        conversationId: conv.id,
        role: 'assistant',
        content: assistantReply,
      });
      setConversations(prev => [conv, ...prev]);
      setActiveConversationId(conv.id);
      setMessages([uMsg, aMsg]);
      setActiveView('chat');
    } catch (err: any) {
      setStreamError(err?.message || 'Unable to open in chat.');
    }
  };

  const handleSendVoiceQuery = async (query: string): Promise<string> => {
    return new Promise(resolve => {
      let replyAccumulator = '';
      api.streamChat(
        {
          messages: [{ role: 'user', content: query }],
          mode: 'chat',
        },
        chunk => {
          replyAccumulator += chunk;
        },
        () => {
          resolve(replyAccumulator || 'Done!');
        },
        err => {
          resolve(err.message || 'ELYA is temporarily unavailable. Please try again soon.');
        }
      );
    });
  };

  const handleUpdateProfile = async (updates: Partial<User>) => {
    const updated = await api.updateProfile(updates);
    setUser(updated);
  };

  const handleSelectCompanion = async (companion: CompanionCharacter) => {
    if (!user) {
      throw new Error('Sign in with your Access ID to save your companion preference.');
    }
    await handleUpdateProfile({
      companionId: companion.id,
      companionName: companion.name,
      avatar: companion.image,
    });
  };

  const handleSaveSpeechRate = (rate: number) => {
    if (!user) return;
    handleUpdateProfile({
      settings: {
        ...user.settings,
        voiceSpeed: rate,
      },
    }).catch(() => {});
  };

  const handleAuthSuccess = useCallback(
    async (loggedUser: User) => {
      setUser(loggedUser);
      setAttachedDocument(null);
      navigateAuthPage('none');
      setIsAuthModalOpen(false);
      setActiveView('home');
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
    },
    [navigateAuthPage]
  );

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
    navigateAuthPage('login');
  };

  const activeConv = conversations.find(c => c.id === activeConversationId) || null;
  const isManageView =
    activeView === 'history' ||
    activeView === 'documents' ||
    activeView === 'profile' ||
    activeView === 'settings';

  const handleManageSectionChange = (section: string) => {
    if (section === 'history') setActiveView('history');
    else if (section === 'documents') setActiveView('documents');
    else if (section === 'profile') setActiveView('profile');
    else if (section === 'memory' || section === 'settings') setActiveView('settings');
  };

  if (isBootstrapping) {
    return <LoadingBrand label="Loading your ELYA AI workspace..." />;
  }

  if (authPage === 'login') {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={() => handleToggleTheme()}
        onBackToApp={() => navigateAuthPage('none')}
        onGoRegister={() => navigateAuthPage('register')}
        onGoForgotPassword={() => navigateAuthPage('forgot-password')}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  if (authPage === 'register') {
    return (
      <RegisterPage
        theme={theme}
        onToggleTheme={() => handleToggleTheme()}
        onBackToApp={() => navigateAuthPage('none')}
        onGoLogin={() => navigateAuthPage('login')}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  if (authPage === 'forgot-password' || authPage === 'reset-password') {
    return (
      <ForgotPasswordPage
        mode={authPage === 'reset-password' ? 'reset' : 'forgot'}
        theme={theme}
        onToggleTheme={() => handleToggleTheme()}
        onBackToApp={() => navigateAuthPage('none')}
        onGoLogin={() => navigateAuthPage('login')}
        onGoRegister={() => navigateAuthPage('register')}
      />
    );
  }

  return (
    <>
      <AppShell
        sidebar={{
          activeView,
          user,
          collapsed: sidebarCollapsed,
          mobileOpen: mobileSidebarOpen,
          onToggleCollapse: () => setSidebarCollapsed(prev => !prev),
          onCloseMobile: () => setMobileSidebarOpen(false),
          onNavigate: view => {
            if (view === 'tools') setSelectedActionId(null);
            setActiveView(view);
          },
          onNewChat: handleNewChat,
        }}
        header={{
          activeView,
          conversations,
          memories,
          documents,
          theme,
          aiStatus,
          user,
          onToggleTheme: () => handleToggleTheme(),
          onCheckAiStatus: () => refreshAiStatus(true),
          onNavigate: view => setActiveView(view),
          onSelectConversation: handleSelectConversation,
          onSelectTool: actionId => {
            setSelectedActionId(actionId);
            setActiveView('tools');
          },
          onOpenVoiceModal: () => setIsVoiceModalOpen(true),
          onOpenLogin: () => navigateAuthPage('login'),
          onOpenRegister: () => navigateAuthPage('register'),
          onLogout: handleLogout,
          onOpenMobileMenu: () => setMobileSidebarOpen(true),
        }}
      >
        {activeView === 'home' && (
          <HomeView
            user={user}
            conversations={conversations}
            memories={memories}
            documents={documents}
            recentToolIds={recentToolIds}
            attachedDocument={attachedDocument}
            onRemoveAttachedDocument={() => setAttachedDocument(null)}
            onOpenDocuments={() => setIsDocumentsModalOpen(true)}
            onOpenVoice={() => setIsVoiceModalOpen(true)}
            onSendFromHome={handleSendFromHome}
            onOpenConversation={handleSelectConversation}
            onOpenAction={actionId => {
              setSelectedActionId(actionId);
              setActiveView('tools');
            }}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'chat' && (
          <ChatArea
            user={user}
            conversation={activeConv}
            conversations={conversations}
            messages={messages}
            useSubView="chat"
            selectedActionId={selectedActionId}
            onChangeUseSubView={(view, actionId) => {
              if (actionId !== undefined) setSelectedActionId(actionId);
              setActiveView(view === 'tools' ? 'tools' : 'chat');
            }}
            emptyViewKind={emptyViewKind}
            isIdle={isIdle}
            isStreaming={isStreaming}
            streamingContent={streamingContent}
            streamError={streamError}
            onClearError={() => setStreamError('')}
            onNewChat={handleNewChat}
            onSelectConversation={handleSelectConversation}
            onDeleteConversation={handleDeleteConversation}
            onClearConversation={handleClearCurrentConversation}
            onSendMessage={handleSendMessage}
            onEditAndResend={handleEditAndResend}
            onStopGeneration={handleStopGeneration}
            onRegenerate={handleRegenerate}
            onFeedback={handleFeedback}
            onOpenDocuments={() => setIsDocumentsModalOpen(true)}
            onOpenVoice={() => setIsVoiceModalOpen(true)}
            onOpenCompanions={() => setActiveView('companions')}
            onToolUsed={handleToolUsed}
            attachedDocument={attachedDocument}
            onRemoveAttachedDocument={() => setAttachedDocument(null)}
            documents={documents}
            onDocumentUploaded={doc => setDocuments(prev => [doc, ...prev])}
            onContinueActionInChat={handleContinueActionInChat}
            voiceSpeed={user?.settings?.voiceSpeed ?? 1.0}
          />
        )}

        {activeView === 'tools' && (
          <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
            <ActionsPanel
              initialActionId={selectedActionId}
              documents={documents}
              onDocumentUploaded={doc => setDocuments(prev => [doc, ...prev])}
              onContinueInChat={handleContinueActionInChat}
              onToolUsed={handleToolUsed}
            />
          </main>
        )}

        {activeView === 'companions' && (
          <CompanionsView
            user={user}
            onSelectCompanion={handleSelectCompanion}
            onStartChatWithCompanion={async companion => {
              if (user) {
                await handleSelectCompanion(companion).catch(() => {});
              }
              handleNewChat();
            }}
          />
        )}

        {activeView === 'voice' && (
          <VoiceStudioView
            onSendVoiceQuery={handleSendVoiceQuery}
            defaultSpeechRate={user?.settings?.voiceSpeed ?? 1.0}
            onSaveSpeechRate={handleSaveSpeechRate}
          />
        )}

        {activeView === 'projects' && (
          <ProjectsView
            conversations={conversations}
            documents={documents}
            onOpenConversation={handleSelectConversation}
            onOpenDocuments={() => setActiveView('documents')}
            onNewChat={handleNewChat}
          />
        )}

        {isManageView && (
          <ManageView
            user={user}
            conversations={conversations}
            activeConversationId={activeConversationId}
            memories={memories}
            documents={documents}
            theme={theme}
            aiStatus={aiStatus}
            activeSection={
              activeView === 'profile'
                ? 'profile'
                : activeView === 'settings'
                  ? 'settings'
                  : activeView === 'documents'
                    ? 'documents'
                    : 'history'
            }
            onSectionChange={handleManageSectionChange}
            onSelectConversation={handleSelectConversation}
            onNewChat={handleNewChat}
            onDeleteConversation={handleDeleteConversation}
            onRenameConversation={handleRenameConversation}
            onClearAllConversations={handleClearAllConversations}
            onExportConversation={handleExportConversation}
            onMemoryAdded={mem => setMemories(prev => [mem, ...prev])}
            onMemoryUpdated={updated =>
              setMemories(prev => prev.map(m => (m.id === updated.id ? updated : m)))
            }
            onMemoryDeleted={id => {
              api.deleteMemory(id).catch(() => {});
              setMemories(prev => prev.filter(m => m.id !== id));
            }}
            onClearAllMemories={async () => {
              await api.clearAllMemories().catch(() => {});
              setMemories([]);
            }}
            onDocumentUploaded={doc => setDocuments(prev => [doc, ...prev])}
            onDocumentDeleted={id => {
              api.deleteDocument(id).catch(() => {});
              setDocuments(prev => prev.filter(d => d.id !== id));
              if (attachedDocument?.id === id) setAttachedDocument(null);
            }}
            onUseDocumentInChat={doc => {
              setAttachedDocument(doc);
              setActiveView('chat');
            }}
            onUpdateProfile={handleUpdateProfile}
            onOpenAuth={() => navigateAuthPage('login')}
            onOpenRegister={() => navigateAuthPage('register')}
            onOpenCompanions={() => setActiveView('companions')}
            onLogout={handleLogout}
            onToggleTheme={handleToggleTheme}
            onCheckAiStatus={() => refreshAiStatus(true)}
          />
        )}

        {activeView === 'help' && (
          <HelpSupportView
            aiStatus={aiStatus}
            onCheckAiStatus={() => refreshAiStatus(true)}
          />
        )}
      </AppShell>

      <VoiceAssistantModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onSendVoiceQuery={handleSendVoiceQuery}
        defaultSpeechRate={user?.settings?.voiceSpeed ?? 1.0}
      />

      <DocumentModal
        isOpen={isDocumentsModalOpen}
        onClose={() => setIsDocumentsModalOpen(false)}
        documents={documents}
        onDocumentUploaded={doc => setDocuments(prev => [doc, ...prev])}
        onDocumentDeleted={id => {
          api.deleteDocument(id).catch(() => {});
          setDocuments(prev => prev.filter(d => d.id !== id));
          if (attachedDocument?.id === id) setAttachedDocument(null);
        }}
        onAttachDocument={doc => setAttachedDocument(doc)}
        attachedDocId={attachedDocument?.id}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <ElyaWorkspace />
      </ToastProvider>
    </ErrorBoundary>
  );
}
