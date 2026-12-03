import React, { useMemo, useState } from 'react';
import { RefreshCw, Search, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { AnalyticsResponse } from '../types';

interface AdminAnalyticsPanelProps {
  analytics: AnalyticsResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export const AdminAnalyticsPanel: React.FC<AdminAnalyticsPanelProps> = ({
  analytics,
  loading,
  error,
  onRefresh,
}) => {
  const [userSearch, setUserSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState<'all' | 'positive' | 'negative'>('all');

  const filteredUsers = useMemo(() => {
    if (!analytics) return [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return analytics.userActivity;
    return analytics.userActivity.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [analytics, userSearch]);

  const filteredFeedback = useMemo(() => {
    if (!analytics) return [];
    return analytics.recentFeedback.filter((f) => {
      if (ratingFilter === 'positive') return f.rating === 1;
      if (ratingFilter === 'negative') return f.rating === -1;
      return true;
    });
  }, [analytics, ratingFilter]);

  if (loading && !analytics) {
    return (
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-6 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse"
              />
            ))}
          </div>
          <div className="h-64 rounded-xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 bg-slate-50 dark:bg-slate-950 px-6 py-8">
        <div className="max-w-3xl mx-auto rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-6 space-y-3">
          <p className="text-sm font-semibold text-red-800 dark:text-red-300">
            Unable to load analytics
          </p>
          <p className="text-xs text-red-700 dark:text-red-400">{error}</p>
          <button
            type="button"
            onClick={onRefresh}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!analytics) return null;

  const totalRated = analytics.positiveRatings + analytics.negativeRatings;
  const approvalRate =
    totalRated > 0 ? Math.round((analytics.positiveRatings * 100) / totalRated) : 0;

  const maxCategoryCount = Math.max(
    1,
    ...Object.values(analytics.categoryBreakdown || { Learning: 0 })
  );

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-4 sm:px-8 py-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Admin Panel & Usage Analytics
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Live metrics across user sessions, AI response performance, caching, and ratings.
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Metrics</span>
          </button>
        </div>

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Registered Users
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {analytics.totalUsers}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {analytics.activeUsers24h} active in last 24h
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Messages
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {analytics.totalMessages}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {analytics.totalSessions} sessions · {analytics.aiResponsesCount} AI replies
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Avg AI Latency
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums font-mono">
              {analytics.avgLatencyMs} ms
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {analytics.cacheHitRate}% response cache hit rate
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Response Satisfaction
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
              {totalRated > 0 ? `${approvalRate}%` : '—'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {analytics.positiveRatings} positive · {analytics.negativeRatings} negative
            </p>
          </div>
        </div>

        {/* Category Usage Distribution */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Prompts by Conversation Category
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {Object.values(analytics.categoryBreakdown).reduce((a, b) => a + b, 0)} user prompts
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Object.entries(analytics.categoryBreakdown).map(([cat, count]) => {
              const pct = Math.round((count / maxCategoryCount) * 100);
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{cat}</span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* User Activity Table */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              User Activity
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Filter by name or email..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-6">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Sessions</th>
                  <th className="py-3 px-4 text-right">Messages</th>
                  <th className="py-3 px-6 text-right">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 px-6 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-6">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{row.email}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {row.role === 'ADMIN' ? 'Administrator' : 'Member'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {row.sessionCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {row.messageCount}
                      </td>
                      <td className="py-3 px-6 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {new Date(row.lastActiveAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* AI Response Feedback Log */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              AI Response Feedback
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['all', 'positive', 'negative'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setRatingFilter(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap cursor-pointer ${
                    ratingFilter === tab
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab === 'all' ? 'All Ratings' : tab === 'positive' ? 'Helpful' : 'Needs Work'}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredFeedback.length === 0 ? (
              <div className="py-8 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No rated AI responses match the current filter. Rate a message inside Chat
                Workspace to see feedback entries here.
              </div>
            ) : (
              filteredFeedback.map((item) => (
                <div key={item.messageId} className="px-6 py-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      {item.rating === 1 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                          <ThumbsUp className="w-3.5 h-3.5" />
                          Helpful
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-medium">
                          <ThumbsDown className="w-3.5 h-3.5" />
                          Needs Work
                        </span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{item.userName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                    </div>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {new Date(item.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200">
                    {item.contentPreview}
                  </p>
                  {item.feedbackComment && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Note: {item.feedbackComment}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
