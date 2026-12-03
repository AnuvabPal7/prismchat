import React, { useState } from 'react';
import { Check, Moon, Sun } from 'lucide-react';
import type { ChatCategory, ThemeMode, UserPreferences } from '../types';

interface PersonalizationPanelProps {
  preferences: UserPreferences;
  onSavePreferences: (prefs: UserPreferences) => Promise<void>;
  onPreviewTheme: (themeMode: ThemeMode) => void;
}

const CATEGORIES: ChatCategory[] = ['Learning', 'Development', 'Creation', 'Research', 'Career'];
const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Japanese', 'Hindi'];

export const PersonalizationPanel: React.FC<PersonalizationPanelProps> = ({
  preferences,
  onSavePreferences,
  onPreviewTheme,
}) => {
  const [chatbotName, setChatbotName] = useState(preferences.chatbotName);
  const [themeMode, setThemeMode] = useState<ThemeMode>(preferences.themeMode);
  const [defaultCategory, setDefaultCategory] = useState<ChatCategory>(preferences.defaultCategory);
  const [language, setLanguage] = useState(preferences.language);
  const [customInstructions, setCustomInstructions] = useState(preferences.customInstructions);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleThemeSwitch = (mode: ThemeMode) => {
    setThemeMode(mode);
    onPreviewTheme(mode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedToast(false);

    try {
      await onSavePreferences({
        chatbotName: chatbotName.trim() || 'Prism',
        themeMode,
        defaultCategory,
        language,
        customInstructions: customInstructions.trim(),
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-4 sm:px-8 py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Assistant Personalization
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Configure your assistant identity, interface appearance, response language, and default
            conversation mode.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label
                htmlFor="pref-bot-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Chatbot Name
              </label>
              <input
                id="pref-bot-name"
                type="text"
                required
                maxLength={40}
                value={chatbotName}
                onChange={(e) => setChatbotName(e.target.value)}
                placeholder="Prism"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Theme Mode
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => handleThemeSwitch('light')}
                  className={`py-1.5 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    themeMode === 'light'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleThemeSwitch('dark')}
                  className={`py-1.5 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    themeMode === 'dark'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label
                htmlFor="pref-category"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Default Conversation Category
              </label>
              <select
                id="pref-category"
                value={defaultCategory}
                onChange={(e) => setDefaultCategory(e.target.value as ChatCategory)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="pref-language"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Response Language
              </label>
              <select
                id="pref-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="pref-instructions"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Custom System Instructions
            </label>
            <textarea
              id="pref-instructions"
              rows={4}
              maxLength={1000}
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder="Optional guidance applied across your chats (e.g., 'Always include TypeScript types and keep explanations under 3 paragraphs.')"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {customInstructions.length} / 1000 characters
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">
              {savedToast && (
                <>
                  <Check className="w-4 h-4" />
                  <span>Preferences saved to profile</span>
                </>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
