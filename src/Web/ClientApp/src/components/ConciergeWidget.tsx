import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChatMessageDto,
  ChatSessionDto,
  ConciergeStreamEvent,
  getConciergeSessions,
  PolicyCitation,
  streamConciergeChat,
} from '../api/richstayApi';
import { useAuth } from '../auth/AuthContext';
import { focusRing, inputClass, primaryButtonClass } from './ui';

const quickPrompts = [
  'Find stays in Sydney under $350',
  'Show my bookings',
  'What is the check-in and cancellation policy?',
];

let nextLocalMessageId = -1;

function localMessage(
  role: 'user' | 'assistant',
  content: string,
  citations: PolicyCitation[] = [],
): ChatMessageDto {
  nextLocalMessageId -= 1;

  return {
    id: nextLocalMessageId,
    role,
    content,
    citations,
    created: new Date().toISOString(),
  };
}

function MessageBubble({
  role,
  content,
  citations,
  streaming = false,
}: {
  role: string;
  content: string;
  citations: PolicyCitation[];
  streaming?: boolean;
}) {
  const isUser = role === 'user';

  return (
    <div className={isUser ? 'flex justify-end' : 'flex justify-start'}>
      <div
        className={
          isUser
            ? 'max-w-[85%] rounded-2xl rounded-br-md bg-slate-900 px-3 py-2 text-sm text-white'
            : 'max-w-[85%] rounded-2xl rounded-bl-md bg-slate-100 px-3 py-2 text-sm text-slate-800'
        }
      >
        <p className="whitespace-pre-wrap break-words">
          {content}
          {streaming && (
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-emerald-500 align-middle"
            />
          )}
        </p>

        {!isUser && citations.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {citations.map((citation, index) => (
              <li key={`${citation.propertyId}-${citation.policyType}-${index}`}>
                <Link
                  to={`/stays/${citation.propertyId}`}
                  className={`block rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs transition hover:bg-slate-50 ${focusRing}`}
                >
                  <span className="font-semibold text-slate-900">{citation.propertyName}</span>
                  <span className="text-slate-500"> · {citation.policyType}</span>
                  <span className="mt-0.5 block line-clamp-2 text-slate-600">{citation.excerpt}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function ConciergeWidget() {
  const { authMode, isAuthenticated, signIn } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [sessions, setSessions] = useState<ChatSessionDto[] | null>(null);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [streamText, setStreamText] = useState<string | null>(null);
  const [streamCitations, setStreamCitations] = useState<PolicyCitation[]>([]);
  const [notice, setNotice] = useState<{ tone: 'amber' | 'error'; text: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const needsSignIn = authMode === 'EntraId' && !isAuthenticated;
  const isStreaming = streamText !== null;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  function close() {
    abortRef.current?.abort();
    setIsOpen(false);
    setIsHistoryOpen(false);
  }

  function startNewChat() {
    abortRef.current?.abort();
    setMessages([]);
    setSessionId(null);
    setStreamText(null);
    setStreamCitations([]);
    setNotice(null);
    setIsHistoryOpen(false);
  }

  function toggleHistory() {
    setIsHistoryOpen((current) => !current);

    if (sessions !== null) return;

    setSessionsError(null);

    getConciergeSessions()
      .then(setSessions)
      .catch((error: Error) => setSessionsError(error.message));
  }

  function openSession(session: ChatSessionDto) {
    abortRef.current?.abort();
    setSessionId(session.id);
    setMessages(session.messages);
    setStreamText(null);
    setStreamCitations([]);
    setNotice(null);
    setIsHistoryOpen(false);
  }

  async function send(prompt: string) {
    const message = prompt.trim();

    if (!message || isStreaming || needsSignIn) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setDraft('');
    setNotice(null);
    setMessages((current) => [...current, localMessage('user', message)]);
    setStreamText('');
    setStreamCitations([]);

    let reply = '';
    let citations: PolicyCitation[] = [];

    const onEvent = (event: ConciergeStreamEvent) => {
      switch (event.type) {
        case 'delta':
          reply += event.delta ?? '';
          setStreamText(reply);
          break;
        case 'citations':
          citations = event.citations ?? [];
          setStreamCitations(citations);
          break;
        case 'session':
        case 'done':
          if (typeof event.sessionId === 'number') setSessionId(event.sessionId);
          break;
        case 'blocked':
          setNotice({
            tone: 'amber',
            text:
              event.error ||
              'That message was blocked by Content Safety. Try rephrasing your question.',
          });
          break;
        case 'error':
          setNotice({
            tone: 'error',
            text: event.error || 'The concierge could not answer that. Please try again.',
          });
          break;
      }
    };

    try {
      await streamConciergeChat(sessionId, message, onEvent, controller.signal);
    } catch (streamError) {
      if (!controller.signal.aborted) {
        setNotice({ tone: 'error', text: (streamError as Error).message });
      }
    } finally {
      abortRef.current = null;
      setStreamText(null);
      setStreamCitations([]);

      if (!controller.signal.aborted && reply) {
        setMessages((current) => [...current, localMessage('assistant', reply, citations)]);
      }
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {isOpen && (
        <section
          role="dialog"
          aria-label="RichStay Concierge"
          className="flex h-[34rem] max-h-[80vh] w-[22rem] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-[26rem]"
        >
          <header className="flex items-start justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">RichStay Concierge</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Stays, policies and bookings
              </p>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={startNewChat}
                className={`rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900 ${focusRing}`}
              >
                New Chat
              </button>
              <button
                type="button"
                onClick={toggleHistory}
                aria-expanded={isHistoryOpen}
                className={`rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900 ${focusRing}`}
              >
                History
              </button>
              <button
                type="button"
                onClick={close}
                aria-label="Close AI Concierge"
                className={`grid h-8 w-8 place-items-center rounded-lg text-lg leading-none text-slate-500 transition hover:bg-white hover:text-slate-900 ${focusRing}`}
              >
                ×
              </button>
            </div>
          </header>

          {isHistoryOpen && (
            <div className="max-h-40 overflow-y-auto border-b border-slate-200 bg-white px-3 py-2">
              {sessionsError ? (
                <p role="alert" className="px-1 py-2 text-xs text-red-700">
                  {sessionsError}
                </p>
              ) : sessions === null ? (
                <p aria-busy="true" className="px-1 py-2 text-xs text-slate-500">
                  Loading past chats…
                </p>
              ) : sessions.length === 0 ? (
                <p className="px-1 py-2 text-xs text-slate-500">
                  No past chats yet — start with a quick prompt.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {sessions.map((session) => (
                    <li key={session.id}>
                      <button
                        type="button"
                        onClick={() => openSession(session)}
                        aria-current={session.id === sessionId}
                        className={`block w-full truncate rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-slate-50 ${focusRing} ${
                          session.id === sessionId
                            ? 'bg-slate-100 font-semibold text-slate-900'
                            : 'text-slate-700'
                        }`}
                      >
                        {session.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {needsSignIn ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-700">
                  Sign in with Microsoft to chat with the AI Concierge
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void signIn();
                  }}
                  className={primaryButtonClass}
                >
                  Sign in with Microsoft
                </button>
              </div>
            ) : (
              <div aria-live="polite" className="space-y-3">
                {messages.length === 0 && !isStreaming && (
                  <div className="space-y-2">
                    <p className="text-sm text-slate-600">
                      Ask about a stay, a policy or one of your bookings.
                    </p>
                    <ul className="flex flex-wrap gap-2">
                      {quickPrompts.map((prompt) => (
                        <li key={prompt}>
                          <button
                            type="button"
                            onClick={() => {
                              void send(prompt);
                            }}
                            className={`rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white ${focusRing}`}
                          >
                            {prompt}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {messages.map((message) => (
                  <MessageBubble
                    key={message.id}
                    role={message.role}
                    content={message.content}
                    citations={message.citations}
                  />
                ))}

                {isStreaming && (
                  <MessageBubble
                    role="assistant"
                    content={streamText}
                    citations={streamCitations}
                    streaming
                  />
                )}
              </div>
            )}
          </div>

          {notice && (
            <div
              role={notice.tone === 'amber' ? 'status' : 'alert'}
              className={`mx-3 mb-3 rounded-lg border px-3 py-2 text-xs ${
                notice.tone === 'amber'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {notice.text}
            </div>
          )}

          {!needsSignIn && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send(draft);
              }}
              className="border-t border-slate-200 bg-white px-3 py-3"
            >
              <div className="flex items-center gap-2">
                <label htmlFor="concierge-input" className="sr-only">
                  Message the AI Concierge
                </label>
                <input
                  id="concierge-input"
                  type="text"
                  maxLength={1000}
                  autoComplete="off"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Ask about stays, policies or your bookings"
                  className={inputClass}
                />
                <button
                  type="submit"
                  disabled={isStreaming || draft.trim().length === 0}
                  className={primaryButtonClass}
                >
                  Send
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={() => {
          if (isOpen) {
            close();
          } else {
            setIsOpen(true);
          }
        }}
        aria-expanded={isOpen}
        className={`inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg ring-1 ring-inset ring-emerald-400/40 transition hover:bg-slate-800 ${focusRing}`}
      >
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400" />
        AI Concierge
      </button>
    </div>
  );
}
