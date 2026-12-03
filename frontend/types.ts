export type ChatCategory = 'Learning' | 'Development' | 'Creation' | 'Research' | 'Career';
export type ThemeMode = 'light' | 'dark';
export type WorkspaceView = 'chat' | 'personalize' | 'admin';
export type WsStatus = 'connected' | 'connecting' | 'disconnected';

export interface UserPreferences {
  chatbotName: string;
  themeMode: ThemeMode;
  defaultCategory: ChatCategory;
  language: string;
  customInstructions: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  preferences: UserPreferences;
  createdAt: string;
}

export interface AuthStatus {
  adminClaimed: boolean;
  passcodeConfigured: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  category: ChatCategory;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  category: ChatCategory;
  latencyMs: number;
  cached: boolean;
  rating: number | null;
  feedbackComment: string | null;
  createdAt: string;
}

export interface UserActivityRow {
  id: string;
  name: string;
  email: string;
  role: string;
  sessionCount: number;
  messageCount: number;
  lastActiveAt: string;
}

export interface FeedbackEntry {
  messageId: string;
  sessionId: string;
  userName: string;
  category: string;
  rating: number;
  feedbackComment: string | null;
  contentPreview: string;
  createdAt: string;
}

export interface AnalyticsResponse {
  totalUsers: number;
  activeUsers24h: number;
  totalSessions: number;
  totalMessages: number;
  aiResponsesCount: number;
  avgLatencyMs: number;
  cacheHitRate: number;
  positiveRatings: number;
  negativeRatings: number;
  categoryBreakdown: Record<string, number>;
  userActivity: UserActivityRow[];
  recentFeedback: FeedbackEntry[];
}
