import type { User } from '../../types';

interface HeaderProps {
  connected: boolean;
  user: User | null;
  onLogout: () => void;
}

export default function Header({ connected, user, onLogout }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#080d19]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-xl font-black text-slate-950">
            K
          </div>

          <div>
            <h1 className="text-lg font-black tracking-wider">
              KRIKBUZZ <span className="text-emerald-400">LIVE</span>
            </h1>
            <p className="text-[10px] tracking-[0.25em] text-slate-500">
              THE GAME. THE MOMENT.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs">
            <span className={`h-2 w-2 rounded-full ${
              connected
                ? 'animate-pulse bg-emerald-400'
                : 'bg-red-400'
            }`} />
            {connected ? 'LIVE' : 'CONNECTING'}
          </div>

          {user ? (
            <button
              onClick={onLogout}
              className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/10"
            >
              {user.name} · Logout
            </button>
          ) : (
            <span className="hidden text-xs text-slate-400 sm:block">
              Guest viewer
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
