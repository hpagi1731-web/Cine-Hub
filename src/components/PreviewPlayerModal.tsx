import { useEffect, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CatalogTitle } from '../data/catalog';
import { MotifSceneSvg } from './PosterArtwork';

interface PreviewPlayerModalProps {
  item: CatalogTitle;
  initialQuality?: string;
  onClose: () => void;
}

const PREVIEW_DURATION = 20;

export function PreviewPlayerModal({
  item,
  initialQuality,
  onClose,
}: PreviewPlayerModalProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [quality, setQuality] = useState(initialQuality || item.topResolution);
  const [audioTrack, setAudioTrack] = useState(item.languages[0] || 'Hindi');
  const [subtitlesOn, setSubtitlesOn] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev >= PREVIEW_DURATION) {
          setIsPlaying(false);
          return PREVIEW_DURATION;
        }
        return Number((prev + 0.25).toFixed(2));
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const frameIndex = Math.min(
    item.sceneFrames.length - 1,
    Math.floor((currentTime / PREVIEW_DURATION) * item.sceneFrames.length)
  );
  const activeFrame = item.sceneFrames[frameIndex];

  const activeCaption = [...item.previewLines]
    .reverse()
    .find((line) => currentTime >= line.time)?.text;

  const formatTime = (secs: number) => {
    const whole = Math.floor(secs);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview player for ${item.title}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl overflow-hidden rounded-xl border border-white/15 bg-[#0D0D11] shadow-2xl"
      >
        {/* Top Player Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-semibold text-white">
              {item.title} — Theatrical Preview
            </div>
            <div className="font-mono text-[11px] text-zinc-400 tabular-nums">
              {quality} · {audioTrack} 5.1 · {item.mediaSpecs.videoCodec.split(' ')[0]}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview player"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Widescreen Stage */}
        <div className="relative aspect-video w-full overflow-hidden bg-black">
          {activeFrame?.imageUrl ? (
            <img
              src={activeFrame.imageUrl}
              alt={`${item.title} preview frame`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-1000 ease-out"
              style={{
                transform: isPlaying ? 'scale(1.06)' : 'scale(1.0)',
              }}
            />
          ) : (
            <div
              className="h-full w-full transition-transform duration-1000 ease-out"
              style={{
                transform: isPlaying ? 'scale(1.05)' : 'scale(1.0)',
              }}
            >
              <MotifSceneSvg
                motif={activeFrame?.motif || item.artwork.motif}
                palette={activeFrame?.palette || item.artwork.palette}
                accent={item.artwork.accent}
                wide
              />
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/35"
          />

          {/* Top-left frame timestamp */}
          <div className="pointer-events-none absolute top-4 left-4 rounded bg-black/70 px-2.5 py-1 font-mono text-[11px] text-zinc-200 backdrop-blur-sm tabular-nums">
            SCENE {frameIndex + 1}/{item.sceneFrames.length} · {activeFrame?.timestamp}
          </div>

          {/* Synchronized Subtitle Bar */}
          {subtitlesOn && activeCaption && (
            <div className="pointer-events-none absolute inset-x-6 bottom-6 flex justify-center">
              <div className="max-w-xl rounded bg-black/80 px-4 py-2 text-center text-sm font-medium text-white shadow-lg sm:text-base">
                {activeCaption}
              </div>
            </div>
          )}
        </div>

        {/* Transport & Stream Track Controls */}
        <div className="border-t border-white/[0.08] bg-[#131317] p-4">
          {/* Timeline Scrubber */}
          <div className="flex items-center gap-3">
            <span className="w-10 font-mono text-xs text-zinc-400 tabular-nums">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={PREVIEW_DURATION}
              step={0.25}
              value={currentTime}
              onChange={(e) => setCurrentTime(Number(e.target.value))}
              aria-label="Preview playback timeline"
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-white/15 accent-[#F2B705]"
            />
            <span className="w-10 text-right font-mono text-xs text-zinc-400 tabular-nums">
              {formatTime(PREVIEW_DURATION)}
            </span>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            {/* Play / Restart / Mute */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (currentTime >= PREVIEW_DURATION) {
                    setCurrentTime(0);
                    setIsPlaying(true);
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F2B705] px-4 text-xs font-semibold text-[#09090B] hover:bg-[#eab308] cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{currentTime >= PREVIEW_DURATION ? 'Replay' : 'Play'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCurrentTime(0);
                  setIsPlaying(true);
                }}
                aria-label="Restart preview"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#09090B] text-zinc-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#09090B] text-zinc-300 hover:text-white cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Track Selectors: Audio, Quality, Subtitles */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={audioTrack}
                onChange={(e) => setAudioTrack(e.target.value)}
                aria-label="Select audio language track"
                className="h-10 rounded-lg border border-white/10 bg-[#09090B] px-2.5 text-xs text-zinc-200 focus:border-[#F2B705] focus:outline-none cursor-pointer"
              >
                {item.languages.map((lang) => (
                  <option key={lang} value={lang}>
                    Audio: {lang}
                  </option>
                ))}
              </select>

              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                aria-label="Select stream quality"
                className="h-10 rounded-lg border border-white/10 bg-[#09090B] px-2.5 font-mono text-xs text-zinc-200 focus:border-[#F2B705] focus:outline-none cursor-pointer"
              >
                <option value="4K UHD">2160p 4K</option>
                <option value="1080p HDR">1080p HDR</option>
                <option value="720p">720p HEVC</option>
                <option value="480p">480p Compact</option>
              </select>

              <button
                type="button"
                onClick={() => setSubtitlesOn((s) => !s)}
                aria-pressed={subtitlesOn}
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  subtitlesOn
                    ? 'border-[#F2B705]/50 bg-[#F2B705]/10 text-[#F2B705]'
                    : 'border-white/10 bg-[#09090B] text-zinc-400 hover:text-white'
                }`}
              >
                <Subtitles className="h-4 w-4" aria-hidden="true" />
                <span>CC {subtitlesOn ? 'On' : 'Off'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
