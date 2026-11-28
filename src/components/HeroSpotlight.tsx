import { useRef } from 'react';
import { ChevronLeft, ChevronRight, Download, Info, Play, Star } from 'lucide-react';
import { CatalogTitle, HERO_BANNER_IMAGE } from '../data/catalog';
import { PosterArtwork } from './PosterArtwork';

interface HeroSpotlightProps {
  featured: CatalogTitle;
  trending: CatalogTitle[];
  onSelectTitle: (title: CatalogTitle) => void;
  onPlayPreview: (title: CatalogTitle) => void;
  onDownload: (title: CatalogTitle) => void;
}

export function HeroSpotlight({
  featured,
  trending,
  onSelectTitle,
  onPlayPreview,
  onDownload,
}: HeroSpotlightProps) {
  const railRef = useRef<HTMLDivElement>(null);

  const scrollRail = (direction: 'left' | 'right') => {
    if (!railRef.current) return;
    const distance = direction === 'left' ? -420 : 420;
    railRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8">
      {/* Main Widescreen Featured Spotlight */}
      <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#131317]">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch">
          {/* Left Editorial Summary */}
          <div className="relative z-10 flex flex-col justify-between p-6 sm:p-8 lg:col-span-5 lg:p-10">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#F2B705]">
                <span>Featured Release</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="font-mono text-zinc-300 tabular-nums">
                  {featured.topResolution}
                </span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="text-zinc-300">
                  {featured.languages.join(' + ')}
                </span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
                {featured.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-zinc-400">
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#F2B705] tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#F2B705] text-[#F2B705]" aria-hidden="true" />
                  {featured.imdbRating.toFixed(1)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{featured.year}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{featured.runtime}</span>
                <span aria-hidden="true">·</span>
                <span>{featured.genres.join(' / ')}</span>
              </div>

              <p className="mt-4 max-w-prose text-sm leading-relaxed text-zinc-300 sm:text-[15px]">
                {featured.synopsis}
              </p>

              <div className="mt-5 border-t border-white/[0.08] pt-4 text-xs text-zinc-400">
                <span className="text-zinc-500">Available Editions: </span>
                <span className="font-mono text-zinc-300 tabular-nums">
                  480p (460 MB) · 720p HEVC (1.15 GB) · 1080p HDR (2.85 GB) · 4K UHD (8.90 GB)
                </span>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onDownload(featured)}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#F2B705] px-5 text-sm font-semibold text-[#09090B] transition-colors duration-150 hover:bg-[#eab308] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download 4K</span>
              </button>

              <button
                type="button"
                onClick={() => onPlayPreview(featured)}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-white/[0.03] px-4 text-sm font-medium text-zinc-100 transition-colors duration-150 hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Preview</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTitle(featured)}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-white/[0.03] px-4 text-sm font-medium text-zinc-100 transition-colors duration-150 hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
              >
                <Info className="h-4 w-4" aria-hidden="true" />
                <span>Details</span>
              </button>
            </div>
          </div>

          {/* Right Widescreen Cinema Frame */}
          <div className="relative min-h-[240px] sm:min-h-[320px] lg:col-span-7 lg:min-h-0">
            <img
              src={HERO_BANNER_IMAGE}
              alt={`${featured.title} anamorphic widescreen frame`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover lg:absolute lg:inset-0"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131317] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#131317] lg:via-[#131317]/20 lg:to-transparent"
            />
            <div className="pointer-events-none absolute right-4 bottom-4 hidden rounded bg-black/75 px-3 py-1.5 font-mono text-[11px] text-zinc-200 backdrop-blur-sm sm:block tabular-nums">
              3840 × 1600 · HEVC 10-Bit · Atmos 7.1
            </div>
          </div>
        </div>
      </div>

      {/* Trending Poster Strip (Signature HDHub4u Top Horizontal Rail) */}
      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-lg font-semibold text-white">
              Trending Releases
            </h2>
            <span className="hidden text-xs text-zinc-400 sm:inline">
              Most requested 4K UHD & Dual Audio editions this week
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollRail('left')}
              aria-label="Scroll trending releases left"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#131317] text-zinc-300 transition-colors hover:border-white/20 hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail('right')}
              aria-label="Scroll trending releases right"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#131317] text-zinc-300 transition-colors hover:border-white/20 hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={railRef}
          className="cinema-scroll flex gap-3.5 overflow-x-auto pb-3"
        >
          {trending.map((item, idx) => (
            <div
              key={item.id}
              className="group relative flex w-[148px] shrink-0 flex-col sm:w-[164px]"
            >
              <button
                type="button"
                onClick={() => onSelectTitle(item)}
                className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
              >
                <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-white/[0.08] bg-[#131317]">
                  <PosterArtwork item={item} className="h-full w-full" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent p-2.5 pt-10">
                    <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                      <span className="font-semibold text-[#F2B705]">
                        #{idx + 1}
                      </span>
                      <span className="text-zinc-200">{item.topResolution}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-2 truncate text-xs font-semibold text-zinc-100 group-hover:text-[#F2B705] transition-colors">
                  {item.title}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-zinc-400 tabular-nums">
                  {item.year} · {item.isDualAudio ? 'Dual Audio' : item.languages[0]}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onDownload(item)}
                aria-label={`Download ${item.title}`}
                className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-[#F2B705]/30 bg-[#131317] px-2 text-[11px] font-semibold text-[#F2B705] transition-colors hover:border-[#F2B705] hover:bg-[#F2B705] hover:text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Download</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
