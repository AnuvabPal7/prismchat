import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Menu, RefreshCw } from 'lucide-react';
import { AdminAnalyticsPanel } from './components/AdminAnalyticsPanel';
import { AuthScreen } from './components/AuthScreen';
import { ChatWorkspace } from './components/ChatWorkspace';
import { PersonalizationPanel } from './components/PersonalizationPanel';
import { Sidebar } from './components/Sidebar';
import { api } from './services/api';
import type {
  AnalyticsResponse,
  AuthResponse,
  ChatCategory,
  ChatMessage,
  ChatSession,
  ThemeMode,
  User,
  UserPreferences,
  WorkspaceView,
  WsStatus,
} from './types';

export default function App() {
  // JWT held strictly in React state memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [activeView, setActiveView] = useState<WorkspaceView>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Chat state
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messagesBySession, setMessagesBySession] = useState<Record<string, ChatMessage[]>>({});
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ChatCategory>('Learning');
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);

  // WebSocket state
  const [wsStatus, setWsStatus] = useState<WsStatus>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  // Admin state
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const applyTheme = useCallback((mode: ThemeMode) => {
    if (mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const loadSessions = useCallback(async (authToken: string, preferredCat: ChatCategory) => {
    const list = await api.listSessions(authToken);
    if (list.length === 0) {
      const created = await api.createSession(authToken, {
        title: 'New Conversation',
        category: preferredCat,
      });
      setSessions([created]);
      setActiveSessionId(created.id);
      setActiveCategory(created.category);
      setMessagesBySession((prev) => ({ ...prev, [created.id]: [] }));
    } else {
      setSessions(list);
      setActiveSessionId((prev) => prev || list[0].id);
      setActiveCategory(list[0].category);
    }
  }, []);

  const fetchSessionMessages = useCallback(async (authToken: string, sessionId: string) => {
    setLoadingMessages(true);
    setChatError(null);
    try {
      const msgs = await api.getMessages(authToken, sessionId);
      setMessagesBySession((prev) => ({ ...prev, [sessionId]: msgs }));
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Failed to load messages.');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const loadAnalytics = useCallback(async (authToken: string) => {
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    try {
      const data = await api.getAnalytics(authToken);
      setAnalytics(data);
    } catch (err) {
      setAnalyticsError(err instanceof Error ? err.message : 'Failed to load analytics.');
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  // WebSocket connection lifecycle with automatic reconnect
  useEffect(() => {
    if (!token) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsStatus('disconnected');
      return;
    }

    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      setWsStatus('connecting');
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = socket;

      socket.onopen = () => {
        socket.send(JSON.stringify({ type: 'auth', token }));
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'auth:ok') {
            setWsStatus('connected');
          } else if (data.type === 'chat:typing') {
            setIsTyping(Boolean(data.typing));
            if (!data.typing) {
              setStreamingText('');
            }
          } else if (data.type === 'chat:chunk') {
            setStreamingText((prev) => prev + (data.delta || ''));
          } else if (data.type === 'chat:complete') {
            const updatedSession: ChatSession = data.session;
            const userMsg: ChatMessage = data.userMessage;
            const assistantMsg: ChatMessage = data.assistantMessage;

            setSessions((prev) => {
              const filtered = prev.filter((s) => s.id !== updatedSession.id);
              return [updatedSession, ...filtered];
            });

            setMessagesBySession((prev) => {
              const existing = prev[updatedSession.id] || [];
              const existingIds = new Set(existing.map((m) => m.id));
              const next = [...existing];
              // Replace optimistic temp message if present
              const withoutTemp = next.filter((m) => !m.id.startsWith('temp-'));
              if (!existingIds.has(userMsg.id)) withoutTemp.push(userMsg);
              if (!existingIds.has(assistantMsg.id)) withoutTemp.push(assistantMsg);
              return { ...prev, [updatedSession.id]: withoutTemp };
            });

            setIsTyping(false);
            setStreamingText('');
            setChatError(null);
          } else if (data.type === 'chat:error') {
            setIsTyping(false);
            setStreamingText('');
            setChatError(data.message || 'Failed to generate AI response.');
          }
        } catch {
          // ignore malformed event
        }
      };

      socket.onclose = () => {
        if (cancelled) return;
        setWsStatus('disconnected');
        reconnectTimerRef.current = window.setTimeout(connect, 2500);
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [token]);

  // Fetch messages when active session changes
  useEffect(() => {
    if (token && activeSessionId && !messagesBySession[activeSessionId]) {
      fetchSessionMessages(token, activeSessionId);
    }
  }, [token, activeSessionId, messagesBySession, fetchSessionMessages]);

  // Fetch analytics when entering Admin view
  useEffect(() => {
    if (token && user?.role === 'ADMIN' && activeView === 'admin') {
      loadAnalytics(token);
    }
  }, [token, user?.role, activeView, loadAnalytics]);

  const handleAuthenticated = async (auth: AuthResponse) => {
    setToken(auth.token);
    setUser(auth.user);
    applyTheme(auth.user.preferences.themeMode);
    setActiveCategory(auth.user.preferences.defaultCategory);
    setActiveView('chat');
    await loadSessions(auth.token, auth.user.preferences.defaultCategory);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setSessions([]);
    setActiveSessionId(null);
    setMessagesBySession({});
    setAnalytics(null);
    setChatError(null);
    applyTheme('light');
  };

  const handleNewChat = async () => {
    if (!token || !user) return;
    const created = await api.createSession(token, {
      title: 'New Conversation',
      category: user.preferences.defaultCategory,
    });
    setSessions((prev) => [created, ...prev]);
    setActiveSessionId(created.id);
    setActiveCategory(created.category);
    setMessagesBySession((prev) => ({ ...prev, [created.id]: [] }));
    setChatError(null);
  };

  const handleSelectSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    const found = sessions.find((s) => s.id === sessionId);
    if (found) {
      setActiveCategory(found.category);
    }
    setChatError(null);
  };

  const handleRenameSession = async (sessionId: string, newTitle: string) => {
    if (!token) return;
    const updated = await api.renameSession(token, sessionId, newTitle);
    setSessions((prev) => prev.map((s) => (s.id === sessionId ? updated : s)));
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!token || !user) return;
    await api.deleteSession(token, sessionId);
    const remaining = sessions.filter((s) => s.id !== sessionId);
    setMessagesBySession((prev) => {
      const next = { ...prev };
      delete next[sessionId];
      return next;
    });

    if (remaining.length === 0) {
      const fresh = await api.createSession(token, {
        title: 'New Conversation',
        category: user.preferences.defaultCategory,
      });
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
      setMessagesBySession((prev) => ({ ...prev, [fresh.id]: [] }));
    } else {
      setSessions(remaining);
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining[0].id);
      }
    }
  };

  const handleSendMessage = async (content: string, category: ChatCategory) => {
    if (!token || !user) return;
    let targetSessionId = activeSessionId;

    if (!targetSessionId) {
      const created = await api.createSession(token, {
        title: 'New Conversation',
        category,
      });
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
      targetSessionId = created.id;
    }

    setChatError(null);
    setStreamingText('');

    // Optimistic local user message
    const optimisticUserMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      sessionId: targetSessionId,
      userId: user.id,
      role: 'user',
      content,
      category,
      latencyMs: 0,
      cached: false,
      rating: null,
      feedbackComment: null,
      createdAt: new Date().toISOString(),
    };

    setMessagesBySession((prev) => ({
      ...prev,
      [targetSessionId!]: [...(prev[targetSessionId!] || []), optimisticUserMsg],
    }));

    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && wsStatus === 'connected') {
      setIsTyping(true);
      ws.send(
        JSON.stringify({
          type: 'chat:send',
          sessionId: targetSessionId,
          content,
          category,
        })
      );
      return;
    }

    // Fallback to REST if WebSocket is reconnecting
    setIsTyping(true);
    try {
      const result = await api.sendMessageRest(token, targetSessionId, { content, category });
      setSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== result.session.id);
        return [result.session, ...filtered];
      });
      setMessagesBySession((prev) => {
        const list = (prev[targetSessionId!] || []).filter((m) => !m.id.startsWith('temp-'));
        return {
          ...prev,
          [targetSessionId!]: [...list, result.userMessage, result.assistantMessage],
        };
      });
    } catch (err) {
      setMessagesBySession((prev) => ({
        ...prev,
        [targetSessionId!]: (prev[targetSessionId!] || []).filter(
          (m) => m.id !== optimisticUserMsg.id
        ),
      }));
      setChatError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmitFeedback = async (
    messageId: string,
    rating: number | null,
    comment?: string
  ) => {
    if (!token || !activeSessionId) return;
    const updated = await api.submitFeedback(token, messageId, { rating, comment });
    setMessagesBySession((prev) => ({
      ...prev,
      [activeSessionId]: (prev[activeSessionId] || []).map((m) =>
        m.id === messageId ? updated : m
      ),
    }));
  };

  const handleSavePreferences = async (prefs: UserPreferences) => {
    if (!token) return;
    const updatedUser = await api.updatePreferences(token, prefs);
    setUser(updatedUser);
    applyTheme(updatedUser.preferences.themeMode);
  };

  const handleExportSession = () => {
    if (!activeSessionId) return;
    const session = sessions.find((s) => s.id === activeSessionId);
    const msgs = messagesBySession[activeSessionId] || [];
    const blob = new Blob([JSON.stringify({ session, messages: msgs }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(session?.title || 'conversation').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!token || !user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const activeMessages = activeSessionId ? messagesBySession[activeSessionId] || [] : [];

  const breadcrumbLabel =
    activeView === 'personalize'
      ? 'Workspace / Personalization'
      : activeView === 'admin'
        ? 'Workspace / Admin Analytics'
        : `Workspace / ${activeSession ? activeSession.title : 'Chat'}`;

  return (
    <div className="h-screen flex overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        user={user}
        sessions={sessions}
        activeSessionId={activeSessionId}
        activeView={activeView}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectView={setActiveView}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onRenameSession={handleRenameSession}
        onDeleteSession={handleDeleteSession}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb Left — Connection State — 1 Primary Action Right */}
        <header className="h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
              {breadcrumbLabel}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  wsStatus === 'connected'
                    ? 'bg-emerald-500'
                    : wsStatus === 'connecting'
                      ? 'bg-amber-500'
                      : 'bg-slate-400'
                }`}
                aria-hidden="true"
              />
              <span>
                {wsStatus === 'connected'
                  ? 'Live WebSocket'
                  : wsStatus === 'connecting'
                    ? 'Connecting Socket'
                    : 'REST Fallback'}
              </span>
            </div>

            {activeView === 'chat' && (
              <button
                type="button"
                onClick={handleExportSession}
                disabled={activeMessages.length === 0}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            )}

            {activeView === 'admin' && (
              <button
                type="button"
                onClick={() => loadAnalytics(token)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin' : ''}`} />
                <span>Sync</span>
              </button>
            )}
          </div>
        </header>

        {activeView === 'chat' && (
          <ChatWorkspace
            user={user}
            messages={activeMessages}
            loadingMessages={loadingMessages}
            streamingText={streamingText}
            isTyping={isTyping}
            activeCategory={activeCategory}
            errorMessage={chatError}
            onChangeCategory={setActiveCategory}
            onSendMessage={handleSendMessage}
            onSubmitFeedback={handleSubmitFeedback}
          />
        )}

        {activeView === 'personalize' && (
          <PersonalizationPanel
            preferences={user.preferences}
            onSavePreferences={handleSavePreferences}
            onPreviewTheme={applyTheme}
          />
        )}

        {activeView === 'admin' && user.role === 'ADMIN' && (
          <AdminAnalyticsPanel
            analytics={analytics}
            loading={analyticsLoading}
            error={analyticsError}
            onRefresh={() => loadAnalytics(token)}
          />
        )}
      </div>
    </div>
  );
}
