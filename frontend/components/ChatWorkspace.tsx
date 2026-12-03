import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Mic,
  MicOff,
  Send,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ChatCategory, ChatMessage, User } from '../types';

interface ChatWorkspaceProps {
  user: User;
  messages: ChatMessage[];
  loadingMessages: boolean;
  streamingText: string;
  isTyping: boolean;
  activeCategory: ChatCategory;
  errorMessage: string | null;
  onChangeCategory: (category: ChatCategory) => void;
  onSendMessage: (content: string, category: ChatCategory) => Promise<void>;
  onSubmitFeedback: (messageId: string, rating: number | null, comment?: string) => Promise<void>;
}

const CATEGORIES: ChatCategory[] = ['Learning', 'Development', 'Creation', 'Research', 'Career'];

const STARTER_PROMPTS: { category: ChatCategory; title: string; prompt: string }[] = [
  {
    category: 'Learning',
    title: 'Understand JWT Auth',
    prompt: 'Explain step by step how JWT authentication works in a Spring Boot app, with a simple real-world example.',
  },
  {
    category: 'Development',
    title: 'Spring Boot REST Review',
    prompt: 'Show a clean Spring Boot controller and service for a notes API, and explain why it is structured that way.',
  },
  {
    category: 'Creation',
    title: 'Project README Draft',
    prompt: 'Help me draft a clear README for a full-stack chat app project, with sections and sample text.',
  },
  {
    category: 'Research',
    title: 'WebSockets vs Polling',
    prompt: 'Compare WebSockets and REST polling for live chat: trade-offs, when each fits, and what is uncertain.',
  },
  {
    category: 'Career',
    title: 'Fresher Interview Prep',
    prompt: 'Ask me 5 Java and Spring Boot interview questions for a fresher role, one at a time, and give feedback.',
  },
];

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  user,
  messages,
  loadingMessages,
  streamingText,
  isTyping,
  activeCategory,
  errorMessage,
  onChangeCategory,
  onSendMessage,
  onSubmitFeedback,
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedbackOpenId, setFeedbackOpenId] = useState<string | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [emblemError, setEmblemError] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingText, isTyping]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isTyping) return;
    setInput('');
    await onSendMessage(trimmed, activeCategory);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) return;

    const recognition = new SpeechCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleSaveComment = async (message: ChatMessage) => {
    await onSubmitFeedback(message.id, message.rating ?? 1, feedbackComment);
    setFeedbackOpenId(null);
    setFeedbackComment('');
  };

  const botName = user.preferences.chatbotName || 'Prism';

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 dark:bg-slate-950">
      {/* Message Thread */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {loadingMessages ? (
            <div className="space-y-4">
              <div className="h-16 rounded-xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />
              <div className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800/60 animate-pulse" />
            </div>
          ) : messages.length === 0 && !isTyping ? (
            <div className="py-10 space-y-8">
              <div className="flex items-start gap-4">
                {emblemError ? (
                  <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center font-display font-bold text-base shrink-0">
                    {botName.slice(0, 1).toUpperCase()}
                  </div>
                ) : (
                  <img
                    src="/frontend/assets/images/assistant_emblem_1795527327498.jpg"
                    alt={botName}
                    referrerPolicy="no-referrer"
                    onError={() => setEmblemError(true)}
                    className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                  />
                )}
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    Start a conversation with {botName}
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-xl leading-relaxed">
                    Select a conversation tone below or try a prompt. All messages stream over
                    WebSockets and persist to your conversation history.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => {
                      onChangeCategory(item.category);
                      onSendMessage(item.prompt, item.category);
                    }}
                    className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                      {item.category}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const formattedTime = new Date(msg.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="shrink-0 mt-0.5">
                        {emblemError ? (
                          <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center text-xs font-semibold">
                            {botName.slice(0, 1).toUpperCase()}
                          </div>
                        ) : (
                          <img
                            src="/frontend/assets/images/assistant_emblem_1795527327498.jpg"
                            alt={botName}
                            referrerPolicy="no-referrer"
                            onError={() => setEmblemError(true)}
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-800"
                          />
                        )}
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] sm:max-w-[78%] space-y-1.5 ${
                        isUser ? 'items-end flex flex-col' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {isUser ? user.name : botName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formattedTime}</span>
                        {!isUser && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{msg.category}</span>
                            {msg.latencyMs > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{msg.latencyMs} ms</span>
                              </>
                            )}
                            {msg.cached && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Cached</span>
                              </>
                            )}
                          </>
                        )}
                      </div>

                      <div
                        className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
                          isUser
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 prose-chat'
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              pre: ({ children }) => (
                                <pre className="bg-slate-900 text-slate-100 dark:bg-slate-950 border border-slate-800">
                                  {children}
                                </pre>
                              ),
                              code: ({ children, className }) => {
                                const isBlock = Boolean(className);
                                if (isBlock) {
                                  return <code className={className}>{children}</code>;
                                }
                                return (
                                  <code className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                                    {children}
                                  </code>
                                );
                              },
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        )}
                      </div>

                      {/* Assistant Message Actions: Copy + Thumbs Up/Down Feedback */}
                      {!isUser && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onSubmitFeedback(
                                msg.id,
                                msg.rating === 1 ? null : 1,
                                msg.feedbackComment || undefined
                              )
                            }
                            aria-label="Helpful response"
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors cursor-pointer ${
                              msg.rating === 1
                                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50'
                                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const nextRating = msg.rating === -1 ? null : -1;
                              onSubmitFeedback(msg.id, nextRating, msg.feedbackComment || undefined);
                              if (nextRating === -1) {
                                setFeedbackOpenId(msg.id);
                                setFeedbackComment(msg.feedbackComment || '');
                              }
                            }}
                            aria-label="Needs improvement"
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors cursor-pointer ${
                              msg.rating === -1
                                ? 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50'
                                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                            }`}
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackOpenId(feedbackOpenId === msg.id ? null : msg.id);
                              setFeedbackComment(msg.feedbackComment || '');
                            }}
                            className="text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 px-1.5 py-1 cursor-pointer"
                          >
                            {msg.feedbackComment ? 'Edit note' : 'Add note'}
                          </button>
                        </div>
                      )}

                      {!isUser && feedbackOpenId === msg.id && (
                        <div className="mt-1 flex items-center gap-2">
                          <input
                            type="text"
                            value={feedbackComment}
                            onChange={(e) => setFeedbackComment(e.target.value)}
                            placeholder="Optional feedback on this response..."
                            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveComment(msg)}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer whitespace-nowrap"
                          >
                            Save
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Live Streaming Assistant Reply */}
              {isTyping && (
                <div className="flex gap-3.5 justify-start">
                  <div className="shrink-0 mt-0.5">
                    {emblemError ? (
                      <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center text-xs font-semibold">
                        {botName.slice(0, 1).toUpperCase()}
                      </div>
                    ) : (
                      <img
                        src="/frontend/assets/images/assistant_emblem_1795527327498.jpg"
                        alt={botName}
                        referrerPolicy="no-referrer"
                        onError={() => setEmblemError(true)}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-800"
                      />
                    )}
                  </div>
                  <div className="max-w-[85%] sm:max-w-[78%] space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {botName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Generating response...</span>
                    </div>
                    <div className="rounded-xl px-4 py-3 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 prose-chat">
                      {streamingText ? (
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingText}</ReactMarkdown>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400 text-xs">
                          Processing context...
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl px-4 py-3 text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900"
            >
              {errorMessage}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer Bar */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-8 py-4">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
              role="group"
              aria-label="Conversation category"
            >
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onChangeCategory(category)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeCategory === category
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              Language: {user.preferences.language}
            </span>
          </div>

          <div className="flex items-end gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2 focus-within:ring-2 focus-within:ring-blue-600">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${botName}... (Enter to send, Shift+Enter for new line)`}
              className="flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />

            <div className="flex items-center gap-1.5 shrink-0">
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  title={isListening ? 'Stop voice input' : 'Voice input'}
                  aria-label={isListening ? 'Stop voice input' : 'Voice input'}
                  className={`p-2.5 rounded-lg transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-red-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              )}

              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
