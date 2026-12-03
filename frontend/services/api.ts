import type {
  AnalyticsResponse,
  AuthResponse,
  AuthStatus,
  ChatCategory,
  ChatMessage,
  ChatSession,
  User,
  UserPreferences,
} from '../types';

export const API_BASE = 'https://prismchat-znfd.onrender.com';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(API_BASE + path, { ...options, headers });
  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export const api = {
  getAuthStatus: () => request<AuthStatus>('/api/auth/status'),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    claimAdmin?: boolean;
    adminPasscode?: string;
  }) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getProfile: (token: string) => request<User>('/api/auth/me', {}, token),

  updatePreferences: (token: string, prefs: UserPreferences) =>
    request<User>(
      '/api/user/preferences',
      {
        method: 'PUT',
        body: JSON.stringify(prefs),
      },
      token
    ),

  listSessions: (token: string) => request<ChatSession[]>('/api/chats/sessions', {}, token),

  createSession: (token: string, payload?: { title?: string; category?: ChatCategory }) =>
    request<ChatSession>(
      '/api/chats/sessions',
      {
        method: 'POST',
        body: JSON.stringify(payload || {}),
      },
      token
    ),

  renameSession: (token: string, sessionId: string, title: string) =>
    request<ChatSession>(
      `/api/chats/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ title }),
      },
      token
    ),

  deleteSession: (token: string, sessionId: string) =>
    request<void>(
      `/api/chats/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: 'DELETE',
      },
      token
    ),

  getMessages: (token: string, sessionId: string) =>
    request<ChatMessage[]>(
      `/api/chats/sessions/${encodeURIComponent(sessionId)}/messages`,
      {},
      token
    ),

  sendMessageRest: (
    token: string,
    sessionId: string,
    payload: { content: string; category: ChatCategory }
  ) =>
    request<{ session: ChatSession; userMessage: ChatMessage; assistantMessage: ChatMessage }>(
      `/api/chats/sessions/${encodeURIComponent(sessionId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),

  submitFeedback: (
    token: string,
    messageId: string,
    payload: { rating: number | null; comment?: string }
  ) =>
    request<ChatMessage>(
      `/api/chats/messages/${encodeURIComponent(messageId)}/feedback`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),

  getAnalytics: (token: string) =>
    request<AnalyticsResponse>('/api/admin/analytics', {}, token),
};
