import { Bookmark, Download, Play, Star } from 'lucide-react';
import { CatalogTitle } from '../data/catalog';
import { PosterArtwork } from './PosterArtwork';

interface MovieCardProps {
  item: CatalogTitle;
  isSaved: boolean;
  onSelect: (item: CatalogTitle) => void;
  onToggleWatchlist: (id: string) => void;
  onPlayPreview: (item: CatalogTitle) => void;
  onDownload: (item: CatalogTitle) => void;
}

export function MovieCard({
  item,
  isSaved,
  onSelect,
  onToggleWatchlist,
  onPlayPreview,
  onDownload,
}: MovieCardProps) {
  return (
    <article className="group flex flex-col">
      {/* Poster Container */}
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-white/[0.08] bg-[#131317] transition-colors duration-200 group-hover:border-[#F2B705]/45">
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={`Open release details for ${item.title}`}
          className="block h-full w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
        >
          <PosterArtwork item={item} className="h-full w-full" />

          {/* Top-left subtle scrim spec line (zero pill boxes) */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/85 via-black/40 to-transparent px-3 pt-2.5 pb-6">
            <span className="font-mono text-[11px] font-semibold tracking-tight text-[#F2B705] tabular-nums">
              {item.topResolution}
            </span>
          </div>

          {/* Bottom hover preview bar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/95 via-black/65 to-transparent px-3 pt-10 pb-2.5">
            <span className="font-mono text-[11px] text-zinc-200 tabular-nums">
              {item.isDualAudio ? 'Dual Audio' : item.languages[0]}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-white tabular-nums">
              <Star className="h-3 w-3 fill-[#F2B705] text-[#F2B705]" aria-hidden="true" />
              {item.imdbRating.toFixed(1)}
            </span>
          </div>
        </button>

        {/* Quick Actions Overlay on Hover / Focus */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWatchlist(item.id);
          }}
          aria-label={isSaved ? `Remove ${item.title} from watchlist` : `Save ${item.title} to watchlist`}
          aria-pressed={isSaved}
          className={`absolute top-2 right-2 inline-flex h-9 w-9 items-center justify-center rounded-md backdrop-blur-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F2B705] ${
            isSaved
              ? 'bg-[#F2B705] text-[#09090B]'
              : 'bg-black/65 text-zinc-200 hover:bg-black/85 hover:text-white'
          }`}
        >
          <Bookmark
            className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlayPreview(item);
          }}
          aria-label={`Play preview of ${item.title}`}
          className="absolute top-1/2 left-1/2 inline-flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#F2B705] text-[#09090B] opacity-0 shadow-lg transition-all duration-150 group-hover:opacity-100 focus-visible:opacity-100 hover:scale-105 cursor-pointer"
        >
          <Play className="h-5 w-5 translate-x-[1px] fill-current" aria-hidden="true" />
        </button>
      </div>

      {/* High-Scannability Release Copy (Zero Pill Enclosures) */}
      <div className="mt-2.5 flex flex-1 flex-col">
        <button
          type="button"
          onClick={() => onSelect(item)}
          className="line-clamp-2 text-left text-[14px] font-semibold leading-snug text-zinc-100 transition-colors hover:text-[#F2B705] cursor-pointer"
        >
          {item.releaseTitle}
        </button>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-400">
          <span>{item.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{item.year}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{item.runtime}</span>
        </div>

        <div className="mt-1 truncate font-mono text-[11px] text-zinc-500 tabular-nums">
          {item.editions.map((ed) => ed.label.split(' ')[0]).join(' / ')} ·{' '}
          {item.mediaSpecs.videoCodec.split(' ')[0]}
        </div>

        <button
          type="button"
          onClick={() => onDownload(item)}
          aria-label={`Download ${item.title}`}
          className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#F2B705]/35 bg-[#131317] px-3 text-xs font-semibold text-[#F2B705] transition-colors duration-150 hover:border-[#F2B705] hover:bg-[#F2B705] hover:text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Download</span>
        </button>
      </div>
    </article>
  );
}
