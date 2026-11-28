import { useEffect } from 'react';
import { Check, Download, ExternalLink, Play, X } from 'lucide-react';
import { CatalogTitle, ReleaseEdition } from '../data/catalog';
import { isSafeDownloadUrl } from '../lib/catalogService';
import { PosterArtwork } from './PosterArtwork';

interface DownloadOptionsModalProps {
  item: CatalogTitle;
  queuedEditionIds: Set<string>;
  onClose: () => void;
  onQueueEdition: (item: CatalogTitle, edition: ReleaseEdition) => void;
  onPlayPreview: (item: CatalogTitle, quality?: string) => void;
  onOpenDetails: (item: CatalogTitle) => void;
  onOpenQueueDrawer: () => void;
}

export function DownloadOptionsModal({
  item,
  queuedEditionIds,
  onClose,
  onQueueEdition,
  onPlayPreview,
  onOpenDetails,
  onOpenQueueDrawer,
}: DownloadOptionsModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const anyQueuedForItem = item.editions.some((ed) => queuedEditionIds.has(ed.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Download options for ${item.title}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-white/15 bg-[#0F0F13] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="h-16 w-12 shrink-0 overflow-hidden rounded bg-[#131317]">
              <PosterArtwork item={item} className="h-full w-full" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-white">
                {item.title}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                <span className="font-mono text-[#F2B705] tabular-nums">
                  {item.topResolution}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{item.year}</span>
                <span aria-hidden="true">·</span>
                <span>{item.languages.join(' + ')}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close download options"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tier List */}
        <div className="max-h-[60vh] divide-y divide-white/[0.06] overflow-y-auto px-4 py-2 sm:px-5">
          {item.editions.map((edition) => {
            const isQueued = queuedEditionIds.has(edition.id);
            const hasCustomLink = isSafeDownloadUrl(edition.downloadUrl);
            const safeUrl = hasCustomLink ? edition.downloadUrl!.trim() : '';
            return (
              <div
                key={edition.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-sm text-white">
                      {edition.label}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#F2B705] tabular-nums">
                      {edition.size}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-zinc-400 tabular-nums">
                    {edition.resolution} · {edition.codec} · {edition.audio}
                    {hasCustomLink && (
                      <>
                        {' '}· <span className="text-emerald-400">Direct Link</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onPlayPreview(item, edition.label.split(' ')[0]);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/12 bg-[#131317] px-3 text-xs font-medium text-zinc-200 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </button>

                  {hasCustomLink ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onQueueEdition(item, edition)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#F2B705] px-3.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#eab308] whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onQueueEdition(item, edition)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isQueued
                          ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                          : 'bg-[#F2B705] text-[#09090B] hover:bg-[#eab308]'
                      }`}
                    >
                      {isQueued ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>In Downloads</span>
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Download</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#131317] px-4 py-3.5 sm:px-5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDetails(item);
            }}
            className="inline-flex h-9 items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View Full MediaInfo & Frames</span>
          </button>

          {anyQueuedForItem && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQueueDrawer();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#F2B705]/40 bg-[#F2B705]/10 px-3 text-xs font-semibold text-[#F2B705] hover:bg-[#F2B705]/20 cursor-pointer"
            >
              <span>View Downloads</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
