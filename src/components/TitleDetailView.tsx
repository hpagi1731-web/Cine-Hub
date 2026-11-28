import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Download,
  Expand,
  Play,
  Star,
  X,
} from 'lucide-react';
import {
  CatalogTitle,
  ReleaseEdition,
  SceneFrame,
} from '../data/catalog';
import { isSafeDownloadUrl } from '../lib/catalogService';
import { MotifSceneSvg, PosterArtwork } from './PosterArtwork';

interface TitleDetailViewProps {
  item: CatalogTitle;
  related: CatalogTitle[];
  isSaved: boolean;
  userRating: number;
  queuedEditionIds: Set<string>;
  onBack: () => void;
  onSelectTitle: (item: CatalogTitle) => void;
  onToggleWatchlist: (id: string) => void;
  onRateTitle: (id: string, rating: number) => void;
  onPlayPreview: (item: CatalogTitle, initialQuality?: string) => void;
  onQueueEdition: (item: CatalogTitle, edition: ReleaseEdition) => void;
  onDownload: (item: CatalogTitle) => void;
  onNotify: (message: string) => void;
}

export function TitleDetailView({
  item,
  related,
  isSaved,
  userRating,
  queuedEditionIds,
  onBack,
  onSelectTitle,
  onToggleWatchlist,
  onRateTitle,
  onPlayPreview,
  onQueueEdition,
  onDownload,
  onNotify,
}: TitleDetailViewProps) {
  const [activeSeason, setActiveSeason] = useState(0);
  const [lightboxFrame, setLightboxFrame] = useState<SceneFrame | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setActiveSeason(0);
    setLightboxFrame(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [item.id]);

  useEffect(() => {
    if (!lightboxFrame) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxFrame(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxFrame]);

  const handleCopyMediaInfo = (edition: ReleaseEdition) => {
    const nfoText = [
      `Release: ${item.releaseTitle}`,
      `Edition: ${edition.label} (${edition.resolution})`,
      `Codec: ${edition.codec} | Bitrate: ${edition.bitrate}`,
      `Audio: ${edition.audio} | Size: ${edition.size}`,
      `Subtitles: ${item.mediaSpecs.subtitles}`,
    ].join('\n');

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(nfoText).catch(() => {});
    }
    setCopiedId(edition.id);
    onNotify(`Copied MediaInfo for ${edition.label}`);
    setTimeout(() => setCopiedId((prev) => (prev === edition.id ? null : prev)), 2000);
  };

  const currentSeason = item.seasons?.[activeSeason];

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Back Bar & Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-[#131317] px-3.5 text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Catalog</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span>{item.category}</span>
          <span aria-hidden="true">/</span>
          <span className="font-mono tabular-nums">{item.year}</span>
          <span aria-hidden="true">/</span>
          <span className="text-zinc-200">{item.title}</span>
        </div>
      </div>

      {/* Overview Split */}
      <section className="grid grid-cols-1 gap-8 md:grid-cols-12">
        {/* Left Vertical Poster */}
        <div className="md:col-span-4 lg:col-span-3">
          <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#131317]">
            <PosterArtwork item={item} className="aspect-[3/4] w-full" />
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onPlayPreview(item, item.topResolution)}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#F2B705] px-4 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#eab308] cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Play Preview ({item.topResolution})</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleWatchlist(item.id)}
              className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors cursor-pointer ${
                isSaved
                  ? 'border-[#F2B705]/50 bg-[#F2B705]/10 text-[#F2B705]'
                  : 'border-white/12 bg-[#131317] text-zinc-200 hover:border-white/25 hover:text-white'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{isSaved ? 'Saved in Watchlist' : 'Add to Watchlist'}</span>
            </button>
          </div>

          {/* Interactive User Rating */}
          <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#131317] p-3.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Your Rating</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {userRating > 0 ? `${userRating} / 5` : 'Not rated'}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => onRateTitle(item.id, star)}
                  aria-label={`Rate ${item.title} ${star} out of 5 stars`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-white/5 cursor-pointer"
                >
                  <Star
                    className={`h-4 w-4 transition-colors ${
                      star <= userRating
                        ? 'fill-[#F2B705] text-[#F2B705]'
                        : 'text-zinc-600 hover:text-zinc-300'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Details & Media Specs */}
        <div className="md:col-span-8 lg:col-span-9">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="font-mono font-semibold text-[#F2B705]">
              {item.topResolution}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span>{item.certification}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Added {item.releaseDate}</span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
            {item.releaseTitle}
          </h1>

          <p className="mt-2 text-sm italic text-zinc-400">{item.tagline}</p>

          {/* Key Metadata Row (Unboxed text with separators) */}
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-zinc-300">
            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#F2B705] tabular-nums">
              <Star className="h-4 w-4 fill-[#F2B705] text-[#F2B705]" aria-hidden="true" />
              {item.imdbRating.toFixed(1)} IMDb
            </span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span className="font-mono tabular-nums">{item.runtime}</span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span>{item.genres.join(' / ')}</span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span>{item.languages.join(' + ')}</span>
          </div>

          <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-zinc-300">
            {item.synopsis}
          </p>

          {/* Director & Cast */}
          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
            <div>
              <div className="text-xs font-medium text-zinc-500">Director</div>
              <div className="mt-1 text-sm font-medium text-zinc-100">
                {item.director}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-zinc-500">Principal Cast</div>
              <div className="mt-1 text-sm text-zinc-200">
                {item.cast.join(', ')}
              </div>
            </div>
          </div>

          {/* Technical Media Info Table (Signature HDHub4u Info Sheet) */}
          <div className="mt-7 rounded-xl border border-white/[0.08] bg-[#131317] p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Release Media Information
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-white/[0.06] pt-4 text-sm sm:grid-cols-2">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-zinc-500">Master Source</dt>
                <dd className="font-mono text-xs text-zinc-200">
                  {item.mediaSpecs.source}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-zinc-500">Video Codec</dt>
                <dd className="font-mono text-xs text-zinc-200">
                  {item.mediaSpecs.videoCodec}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-zinc-500">Color & Frame Rate</dt>
                <dd className="font-mono text-xs text-zinc-200 tabular-nums">
                  {item.mediaSpecs.colorProfile}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-zinc-500">Audio Tracks</dt>
                <dd className="font-mono text-xs text-zinc-200">
                  {item.mediaSpecs.audioChannels}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-zinc-500">Subtitles</dt>
                <dd className="font-mono text-xs text-zinc-200">
                  {item.mediaSpecs.subtitles}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-zinc-500">Format Container</dt>
                <dd className="font-mono text-xs text-zinc-200">
                  {item.mediaSpecs.container}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Scene Frame Quality Proof Gallery */}
      <section className="mt-10 border-t border-white/[0.08] pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-white">
            Scene Frame Captures
          </h2>
          <span className="text-xs text-zinc-400">
            Click any frame to inspect resolution & color grading
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {item.sceneFrames.map((frame) => (
            <button
              key={frame.id}
              type="button"
              onClick={() => setLightboxFrame(frame)}
              className="group relative overflow-hidden rounded-lg border border-white/[0.08] bg-[#131317] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
            >
              <div className="relative aspect-video w-full overflow-hidden">
                {frame.imageUrl ? (
                  <img
                    src={frame.imageUrl}
                    alt={frame.caption}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full transition-transform duration-300 group-hover:scale-105">
                    <MotifSceneSvg
                      motif={frame.motif}
                      palette={frame.palette}
                      accent={item.artwork.accent}
                      wide
                    />
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="pointer-events-none absolute right-2.5 bottom-2.5 flex items-center gap-1 rounded bg-black/75 px-2 py-1 font-mono text-[10px] text-zinc-200 tabular-nums">
                  <Expand className="h-3 w-3" aria-hidden="true" />
                  <span>{frame.timestamp}</span>
                </div>
              </div>
              <div className="p-3 text-xs text-zinc-300">{frame.caption}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Release Editions & Archive Tier Table (Signature HDHub4u Quality Selector) */}
      <section className="mt-10 border-t border-white/[0.08] pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-white">
            Available Editions & Downloads
          </h2>
          <span className="text-xs text-zinc-400">
            Select a quality tier to preview or download
          </span>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.08] bg-[#131317]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#0D0D11] text-xs font-medium text-zinc-400">
                  <th className="px-4 py-3">Edition</th>
                  <th className="px-4 py-3">Resolution & Codec</th>
                  <th className="px-4 py-3">Audio Track</th>
                  <th className="px-4 py-3">File Size</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {item.editions.map((edition) => {
                  const isQueued = queuedEditionIds.has(edition.id);
                  const isCopied = copiedId === edition.id;
                  const hasCustomLink = isSafeDownloadUrl(edition.downloadUrl);
                  const safeUrl = hasCustomLink ? edition.downloadUrl!.trim() : '';
                  return (
                    <tr
                      key={edition.id}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-white">
                          {edition.label}
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-500">
                          Mirror: {edition.mirrorHost}
                          {hasCustomLink && (
                            <>
                              {' '}· <span className="text-emerald-400">Direct Link</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-zinc-300 tabular-nums">
                        <div>{edition.resolution}</div>
                        <div className="mt-0.5 text-zinc-500">
                          {edition.codec} · {edition.bitrate}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-300">
                        {edition.audio}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#F2B705] tabular-nums">
                        {edition.size}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onPlayPreview(item, edition.label.split(' ')[0])
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/12 bg-[#09090B] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Stream</span>
                          </button>

                          {hasCustomLink ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => onQueueEdition(item, edition)}
                              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#F2B705] px-3 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#eab308] whitespace-nowrap shrink-0"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Download</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onQueueEdition(item, edition)}
                              className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isQueued
                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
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

                          <button
                            type="button"
                            onClick={() => handleCopyMediaInfo(edition)}
                            aria-label={`Copy MediaInfo for ${edition.label}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-zinc-400 transition-colors hover:border-white/25 hover:text-white cursor-pointer"
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Episode Directory for Web Series */}
      {item.seasons && item.seasons.length > 0 && currentSeason && (
        <section className="mt-10 border-t border-white/[0.08] pt-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-white">
              Episode Directory
            </h2>
            <div className="flex items-center gap-1.5">
              {item.seasons.map((season, index) => (
                <button
                  key={season.seasonNumber}
                  type="button"
                  onClick={() => setActiveSeason(index)}
                  className={`h-9 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSeason === index
                      ? 'bg-[#F2B705] text-[#09090B]'
                      : 'border border-white/10 bg-[#131317] text-zinc-300 hover:text-white'
                  }`}
                >
                  Season {season.seasonNumber} ({season.year})
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#131317]">
            {currentSeason.episodes.map((ep) => {
              const epEditionId = `${item.id}-s${currentSeason.seasonNumber}e${ep.number}`;
              const isQueued = queuedEditionIds.has(epEditionId);
              return (
                <div
                  key={ep.number}
                  className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[#F2B705] tabular-nums">
                        S0{currentSeason.seasonNumber}E0{ep.number}
                      </span>
                      <span className="font-semibold text-zinc-100">
                        {ep.title}
                      </span>
                      <span className="font-mono text-xs text-zinc-500 tabular-nums">
                        {ep.duration} · {ep.size1080p}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {ep.synopsis}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPlayPreview(item, '1080p')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/12 bg-[#09090B] px-3 text-xs font-medium text-zinc-200 hover:border-white/25 hover:text-white cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Watch</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onQueueEdition(item, {
                          id: epEditionId,
                          label: `S0${currentSeason.seasonNumber}E0${ep.number} — ${ep.title}`,
                          resolution: '1920 × 1080',
                          codec: 'x265 10-bit',
                          size: ep.size1080p,
                          bitrate: '3.2 Mbps',
                          audio: 'Multi-Audio DD+ 5.1',
                          mirrorHost: 'ArchiveCDN Fiber',
                        })
                      }
                      className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
                        isQueued
                          ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                          : 'bg-white/10 text-white hover:bg-white/15'
                      }`}
                    >
                      {isQueued ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isQueued ? 'In Downloads' : 'Download'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Related Releases */}
      {related.length > 0 && (
        <section className="mt-12 border-t border-white/[0.08] pt-8">
          <h2 className="font-display text-xl font-semibold text-white">
            Related Releases
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {related.map((rel) => (
              <div key={rel.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => onSelectTitle(rel)}
                  className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
                >
                  <div className="aspect-[3/4] overflow-hidden rounded-lg border border-white/[0.08] bg-[#131317]">
                    <PosterArtwork item={rel} className="h-full w-full" />
                  </div>
                  <div className="mt-2 line-clamp-1 text-sm font-semibold text-zinc-100 group-hover:text-[#F2B705] transition-colors">
                    {rel.title}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-zinc-400 tabular-nums">
                    {rel.year} · {rel.topResolution} · ★ {rel.imdbRating.toFixed(1)}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDownload(rel)}
                  aria-label={`Download ${rel.title}`}
                  className="mt-2.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#F2B705]/35 bg-[#131317] px-3 text-xs font-semibold text-[#F2B705] transition-colors hover:border-[#F2B705] hover:bg-[#F2B705] hover:text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox for Scene Frame */}
      {lightboxFrame && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scene frame inspection"
          onClick={() => setLightboxFrame(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl overflow-hidden rounded-xl border border-white/15 bg-[#111114]"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
              <div className="text-xs text-zinc-300">
                <span className="font-semibold text-white">{item.title}</span>
                <span className="mx-2 text-zinc-600">·</span>
                <span className="font-mono text-[#F2B705] tabular-nums">
                  {lightboxFrame.timestamp}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxFrame(null)}
                aria-label="Close lightbox"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              {lightboxFrame.imageUrl ? (
                <img
                  src={lightboxFrame.imageUrl}
                  alt={lightboxFrame.caption}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <MotifSceneSvg
                  motif={lightboxFrame.motif}
                  palette={lightboxFrame.palette}
                  accent={item.artwork.accent}
                  wide
                />
              )}
            </div>
            <div className="px-4 py-3 text-sm text-zinc-300">
              {lightboxFrame.caption}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
