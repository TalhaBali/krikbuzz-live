import type { FormEvent } from 'react';
import type { ChatMessage, User } from '../../types';

interface ChatPanelProps {
  messages: ChatMessage[];
  chatError: string;
  user: User | null;
  chatText: string;
  busy: boolean;
  onChatTextChange: (text: string) => void;
  onSubmit: (event: FormEvent) => void;
}

export default function ChatPanel({
  messages,
  chatError,
  user,
  chatText,
  busy,
  onChatTextChange,
  onSubmit,
}: ChatPanelProps) {
  return (
    <section className="mt-7 rounded-2xl border border-white/10 bg-[#101827] p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold tracking-widest text-sky-400">
            COMMUNITY
          </p>
          <h3 className="mt-1 text-xl font-extrabold">
            Fan zone · Live chat
          </h3>
        </div>

        <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300">
          Real-time
        </span>
      </div>

      <div className="mb-4 max-h-72 min-h-32 space-y-3 overflow-y-auto rounded-xl bg-[#080d19] p-4">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No messages yet. Start the conversation!
          </p>
        ) : (
          messages.map(message => (
            <div key={message.id} className="flex gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-400/15 text-xs font-black text-sky-300">
                {message.user.name.slice(0, 1).toUpperCase()}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-sky-300">
                    {message.user.name}
                  </span>

                  <span className="text-[10px] text-slate-600">
                    {new Date(message.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <p className="mt-1 break-words text-sm text-slate-300">
                  {message.text}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {chatError && (
        <p className="mb-3 text-xs text-red-400">
          {chatError}
        </p>
      )}

      {user ? (
        <form onSubmit={onSubmit} className="flex gap-2">
          <input
            value={chatText}
            onChange={event => onChatTextChange(event.target.value)}
            maxLength={500}
            placeholder="Share your thoughts about the match..."
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#080d19] px-4 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-emerald-400/60"
          />

          <button
            disabled={busy || !chatText.trim()}
            className="rounded-xl bg-sky-400 px-5 font-bold text-slate-950 hover:bg-sky-300 disabled:opacity-40"
          >
            Send
          </button>
        </form>
      ) : (
        <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center text-sm text-slate-400">
          Login below to join the live conversation and make predictions.
        </p>
      )}
    </section>
  );
}
