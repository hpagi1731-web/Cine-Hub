import { useEffect, useState } from 'react';
import { Bookmark, Download, Pause, Play, Trash2, X } from 'lucide-react';
import { CatalogTitle } from '../data/catalog';
import { PosterArtwork } from './PosterArtwork';

export interface OfflineQueueItem {
  editionId: string;
  titleId: string;
  titleName: string;
  editionLabel: string;
  size: string;
  progress: number;
  paused: boolean;
}

interface WatchlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  watchlistItems: CatalogTitle[];
  queueItems: OfflineQueueItem[];
  onSelectTitle: (item: CatalogTitle) => void;
  onRemoveWatchlist: (id: string) => void;
  onToggleQueuePause: (editionId: string) => void;
  onRemoveQueueItem: (editionId: string) => void;
}

export function WatchlistDrawer({
  isOpen,
  onClose,
  watchlistItems,
  queueItems,
  onSelectTitle,
  onRemoveWatchlist,
  onToggleQueuePause,
  onRemoveQueueItem,
}: WatchlistDrawerProps) {
  const [tab, setTab] = useState<'watchlist' | 'queue'>('watchlist');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Watchlist and offline queue"
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-white/[0.08] bg-[#0E0E12]"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Your Library
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close library drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Segmented Tab Control */}
        <div className="border-b border-white/[0.08] px-5 py-3">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#09090B] p-1">
            <button
              type="button"
              onClick={() => setTab('watchlist')}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'watchlist'
                  ? 'bg-[#F2B705] text-[#09090B]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Watchlist ({watchlistItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('queue')}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'queue'
                  ? 'bg-[#F2B705] text-[#09090B]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Offline Queue ({queueItems.length})</span>
            </button>
          </div>
        </div>

        {/* Content List */}
        <div className="cinema-scroll flex-1 overflow-y-auto p-5">
          {tab === 'watchlist' ? (
            watchlistItems.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#131317] p-8 text-center">
                <Bookmark className="mx-auto h-7 w-7 text-zinc-500" aria-hidden="true" />
                <div className="mt-3 text-sm font-semibold text-zinc-200">
                  Your watchlist is empty
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Save any movie or web series poster to bookmark 4K and Dual Audio editions for later.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {watchlistItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3.5 rounded-lg border border-white/[0.08] bg-[#131317] p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTitle(item);
                        onClose();
                      }}
                      className="h-20 w-14 shrink-0 overflow-hidden rounded bg-[#09090B] cursor-pointer"
                    >
                      <PosterArtwork item={item} className="h-full w-full" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTitle(item);
                          onClose();
                        }}
                        className="block truncate text-left text-sm font-semibold text-white hover:text-[#F2B705] cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <div className="mt-0.5 font-mono text-[11px] text-zinc-400 tabular-nums">
                        {item.year} · {item.topResolution} · ★ {item.imdbRating.toFixed(1)}
                      </div>
                      <div className="mt-1 truncate text-[11px] text-zinc-500">
                        {item.languages.join(' + ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveWatchlist(item.id)}
                      aria-label={`Remove ${item.title} from watchlist`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : queueItems.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#131317] p-8 text-center">
              <Download className="mx-auto h-7 w-7 text-zinc-500" aria-hidden="true" />
              <div className="mt-3 text-sm font-semibold text-zinc-200">
                No editions queued offline
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                Open any movie or series release page and select a resolution tier (480p to 4K UHD) to queue it here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {queueItems.map((entry) => {
                const done = entry.progress >= 100;
                return (
                  <div
                    key={entry.editionId}
                    className="rounded-lg border border-white/[0.08] bg-[#131317] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-white">
                          {entry.titleName}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[11px] text-zinc-400 tabular-nums">
                          {entry.editionLabel} · {entry.size}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!done && (
                          <button
                            type="button"
                            onClick={() => onToggleQueuePause(entry.editionId)}
                            aria-label={entry.paused ? 'Resume transfer' : 'Pause transfer'}
                            className="inline-flex h-8 w-8 items-center justify-center rounded text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
                          >
                            {entry.paused ? (
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveQueueItem(entry.editionId)}
                          aria-label={`Remove ${entry.titleName} from queue`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded text-zinc-400 hover:bg-white/10 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                        <span className={done ? 'text-emerald-400' : 'text-zinc-400'}>
                          {done
                            ? 'Ready Offline'
                            : entry.paused
                              ? 'Paused'
                              : 'Caching Package...'}
                        </span>
                        <span className="text-zinc-200">{entry.progress}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full transition-all duration-300 ${
                            done ? 'bg-emerald-400' : 'bg-[#F2B705]'
                          }`}
                          style={{ width: `${entry.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
