import { useState } from 'react';
import { CatalogTitle, PosterMotif } from '../data/catalog';

interface PosterArtworkProps {
  item: CatalogTitle;
  variant?: 'poster' | 'backdrop';
  className?: string;
}

export function MotifSceneSvg({
  motif,
  palette,
  accent,
  wide = false,
}: {
  motif: PosterMotif;
  palette: [string, string, string];
  accent: string;
  wide?: boolean;
}) {
  const [c1, c2, c3] = palette;
  const vb = wide ? '0 0 640 360' : '0 0 360 480';
  const w = wide ? 640 : 360;
  const h = wide ? 360 : 480;
  const cx = w / 2;
  const cy = wide ? h * 0.48 : h * 0.42;

  return (
    <svg
      viewBox={vb}
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full block"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`bg-${motif}-${c1.slice(1)}-${wide ? 'w' : 'p'}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={c1} />
          <stop offset="55%" stopColor={c2} />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <radialGradient id={`glow-${motif}-${c3.slice(1)}-${wide ? 'w' : 'p'}`} cx="50%" cy="38%" r="58%">
          <stop offset="0%" stopColor={c3} stopOpacity="0.48" />
          <stop offset="55%" stopColor={c2} stopOpacity="0.18" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={w} height={h} fill={`url(#bg-${motif}-${c1.slice(1)}-${wide ? 'w' : 'p'})`} />
      <rect width={w} height={h} fill={`url(#glow-${motif}-${c3.slice(1)}-${wide ? 'w' : 'p'})`} />

      {/* Subtle cinema aspect framing lines */}
      <line x1={w * 0.08} y1={h * 0.08} x2={w * 0.92} y2={h * 0.08} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <line x1={w * 0.08} y1={h * 0.92} x2={w * 0.92} y2={h * 0.92} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

      {motif === 'lighthouse' && (
        <g>
          <polygon points={`${cx},${cy - 45} ${w},${cy - 110} ${w},${cy + 20}`} fill={accent} fillOpacity="0.16" />
          <polygon points={`${cx},${cy - 45} 0,${cy - 95} 0,${cy + 10}`} fill={c3} fillOpacity="0.1" />
          <path d={`M0 ${h * 0.72} Q${w * 0.25} ${h * 0.67} ${w * 0.5} ${h * 0.72} T${w} ${h * 0.7} L${w} ${h} L0 ${h} Z`} fill="#07090C" />
          <polygon points={`${cx - 18},${h * 0.74} ${cx - 10},${cy - 35} ${cx + 10},${cy - 35} ${cx + 18},${h * 0.74}`} fill="#11161D" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
          <rect x={cx - 12} y={cy - 54} width="24" height="19" fill={accent} fillOpacity="0.85" />
          <polygon points={`${cx - 16},${cy - 54} ${cx},${cy - 70} ${cx + 16},${cy - 54}`} fill="#181D24" />
        </g>
      )}

      {motif === 'skyline' && (
        <g>
          <circle cx={cx} cy={cy - 40} r={wide ? 62 : 52} fill={c3} fillOpacity="0.22" />
          <g fill="#0A0C10" stroke="rgba(255,255,255,0.08)" strokeWidth="1">
            <rect x={w * 0.08} y={h * 0.42} width={w * 0.14} height={h * 0.58} />
            <rect x={w * 0.24} y={h * 0.28} width={w * 0.16} height={h * 0.72} />
            <rect x={w * 0.42} y={h * 0.36} width={w * 0.18} height={h * 0.64} />
            <rect x={w * 0.63} y={h * 0.22} width={w * 0.15} height={h * 0.78} />
            <rect x={w * 0.8} y={h * 0.45} width={w * 0.13} height={h * 0.55} />
          </g>
          <line x1="0" y1={h * 0.74} x2={w} y2={h * 0.74} stroke={accent} strokeOpacity="0.5" strokeWidth="1.5" />
          <g stroke={c3} strokeOpacity="0.28" strokeWidth="1">
            <line x1={w * 0.18} y1={h * 0.12} x2={w * 0.12} y2={h * 0.62} />
            <line x1={w * 0.48} y1={h * 0.08} x2={w * 0.41} y2={h * 0.68} />
            <line x1={w * 0.78} y1={h * 0.14} x2={w * 0.71} y2={h * 0.64} />
          </g>
        </g>
      )}

      {motif === 'summit' && (
        <g>
          <circle cx={w * 0.68} cy={h * 0.28} r={wide ? 44 : 38} fill={accent} fillOpacity="0.25" />
          <polygon points={`0,${h * 0.78} ${w * 0.28},${h * 0.36} ${w * 0.54},${h * 0.68} ${w * 0.76},${h * 0.28} ${w},${h * 0.66} ${w},${h} 0,${h}`} fill="#0C1118" />
          <polygon points={`${w * 0.28},${h * 0.36} ${w * 0.36},${h * 0.49} ${w * 0.22},${h * 0.52}`} fill="rgba(255,255,255,0.16)" />
          <polygon points={`${w * 0.76},${h * 0.28} ${w * 0.85},${h * 0.44} ${w * 0.68},${h * 0.46}`} fill="rgba(255,255,255,0.2)" />
          <polygon points={`0,${h * 0.84} ${w * 0.44},${h * 0.54} ${w},${h * 0.82} ${w},${h} 0,${h}`} fill="#070A0F" />
        </g>
      )}

      {motif === 'radar' && (
        <g>
          {[48, 86, 126, 168].map((r) => (
            <circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="1" />
          ))}
          <line x1={cx - 175} y1={cy} x2={cx + 175} y2={cy} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1={cx} y1={cy - 175} x2={cx} y2={cy + 175} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <path d={`M ${cx} ${cy} L ${cx + 128} ${cy - 92} A 158 158 0 0 1 ${cx + 158} ${cy} Z`} fill={c3} fillOpacity="0.22" />
          <circle cx={cx} cy={cy} r="5" fill={accent} />
          <circle cx={cx + 76} cy={cy - 44} r="4" fill={accent} />
        </g>
      )}

      {motif === 'rail' && (
        <g>
          <circle cx={cx} cy={cy - 20} r={wide ? 66 : 56} fill={accent} fillOpacity="0.16" />
          <line x1={cx - 12} y1={cy} x2={w * 0.08} y2={h} stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" />
          <line x1={cx + 12} y1={cy} x2={w * 0.92} y2={h} stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" />
          {[0.54, 0.62, 0.72, 0.84, 0.96].map((f, idx) => (
            <line
              key={idx}
              x1={cx - w * (f - 0.44)}
              y1={h * f}
              x2={cx + w * (f - 0.44)}
              y2={h * f}
              stroke="rgba(255,255,255,0.16)"
              strokeWidth={1.5 + idx * 0.5}
            />
          ))}
          <rect x={cx - 34} y={cy - 48} width="68" height="46" rx="6" fill="#0C0E12" stroke="rgba(255,255,255,0.2)" />
          <circle cx={cx - 16} cy={cy - 18} r="5" fill={accent} />
          <circle cx={cx + 16} cy={cy - 18} r="5" fill={accent} />
        </g>
      )}

      {motif === 'vault' && (
        <g>
          <circle cx={cx} cy={cy} r={wide ? 110 : 96} fill="#0D0E12" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
          <circle cx={cx} cy={cy} r={wide ? 78 : 68} fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="1.5" strokeDasharray="8 6" />
          <circle cx={cx} cy={cy} r={wide ? 42 : 34} fill="#14151B" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1={cx}
              y1={cy}
              x2={cx + Math.cos((deg * Math.PI) / 180) * 86}
              y2={cy + Math.sin((deg * Math.PI) / 180) * 86}
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="2"
            />
          ))}
          <circle cx={cx} cy={cy} r="10" fill={accent} />
        </g>
      )}

      {motif === 'eclipse' && (
        <g>
          <circle cx={cx} cy={cy - 12} r={wide ? 92 : 82} fill={c3} fillOpacity="0.28" />
          <circle cx={cx} cy={cy - 12} r={wide ? 72 : 64} fill="#09090B" stroke={accent} strokeWidth="2.5" strokeOpacity="0.8" />
          <ellipse cx={cx} cy={cy - 12} rx={wide ? 175 : 138} ry={wide ? 28 : 22} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" transform={`rotate(-14 ${cx} ${cy - 12})`} />
        </g>
      )}

      {motif === 'palace' && (
        <g>
          <path
            d={`M${w * 0.16} ${h} L${w * 0.16} ${h * 0.44} Q${cx} ${h * 0.16} ${w * 0.84} ${h * 0.44} L${w * 0.84} ${h} Z`}
            fill="#0B090A"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1.5"
          />
          <path
            d={`M${w * 0.28} ${h} L${w * 0.28} ${h * 0.52} Q${cx} ${h * 0.32} ${w * 0.72} ${h * 0.52} L${w * 0.72} ${h} Z`}
            fill={c2}
            fillOpacity="0.45"
            stroke={accent}
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <circle cx={cx} cy={h * 0.54} r="18" fill={accent} fillOpacity="0.7" />
        </g>
      )}

      {motif === 'ocean' && (
        <g>
          <circle cx={cx} cy={cy - 44} r="50" fill={c3} fillOpacity="0.22" />
          {[0.46, 0.54, 0.62, 0.71, 0.81].map((f, idx) => (
            <path
              key={idx}
              d={`M0 ${h * f} Q${w * 0.25} ${h * (f - 0.03)} ${w * 0.5} ${h * f} T${w} ${h * f} L${w} ${h} L0 ${h} Z`}
              fill={idx % 2 === 0 ? '#07131B' : '#0B1D28'}
              fillOpacity={0.68 + idx * 0.06}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
          ))}
        </g>
      )}

      {motif === 'highway' && (
        <g>
          <rect x="0" y={h * 0.56} width={w} height={h * 0.44} fill="#090A0E" />
          <polygon points={`${cx - 10},${h * 0.56} ${cx + 10},${h * 0.56} ${w * 0.9},${h} ${w * 0.1},${h}`} fill="#14161E" />
          <line x1={cx} y1={h * 0.58} x2={cx} y2={h} stroke={accent} strokeWidth="3" strokeDasharray="16 14" />
          <circle cx={cx - 46} cy={h * 0.66} r="4" fill="#EF4444" />
          <circle cx={cx - 32} cy={h * 0.66} r="4" fill="#EF4444" />
          <circle cx={cx + 38} cy={h * 0.62} r="3" fill={accent} />
        </g>
      )}

      {motif === 'observatory' && (
        <g>
          {[
            [0.18, 0.16],
            [0.32, 0.24],
            [0.72, 0.18],
            [0.84, 0.3],
            [0.24, 0.38],
            [0.64, 0.12],
          ].map(([sx, sy], i) => (
            <circle key={i} cx={w * sx} cy={h * sy} r="1.8" fill="rgba(255,255,255,0.7)" />
          ))}
          <path d={`M${cx - 88} ${h * 0.72} A 88 88 0 0 1 ${cx + 88} ${h * 0.72} Z`} fill="#0D111A" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <line x1={cx} y1={h * 0.52} x2={cx + 95} y2={h * 0.18} stroke={accent} strokeOpacity="0.65" strokeWidth="2.5" />
          <rect x="0" y={h * 0.72} width={w} height={h * 0.28} fill="#080A0F" />
        </g>
      )}

      {motif === 'forest' && (
        <g>
          <circle cx={cx} cy={h * 0.3} r="56" fill={accent} fillOpacity="0.22" />
          {[0.08, 0.22, 0.36, 0.52, 0.68, 0.82, 0.94].map((x, idx) => (
            <polygon
              key={idx}
              points={`${w * x},${h * (0.34 + (idx % 3) * 0.08)} ${w * (x - 0.11)},${h * 0.86} ${w * (x + 0.11)},${h * 0.86}`}
              fill={idx % 2 === 0 ? '#070E0B' : '#0C1712'}
            />
          ))}
          <rect x="0" y={h * 0.82} width={w} height={h * 0.18} fill="#060A08" />
        </g>
      )}

      {motif === 'monolith' && (
        <g>
          <circle cx={cx} cy={cy - 18} r={wide ? 86 : 74} fill={c3} fillOpacity="0.22" />
          <rect
            x={cx - (wide ? 38 : 34)}
            y={h * 0.2}
            width={wide ? 76 : 68}
            height={h * 0.62}
            fill="#0A0A0D"
            stroke={accent}
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
          <rect x="0" y={h * 0.78} width={w} height={h * 0.22} fill="#070709" />
        </g>
      )}
    </svg>
  );
}

export function PosterArtwork({
  item,
  variant = 'poster',
  className = '',
}: PosterArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = variant === 'backdrop' ? item.backdropImage || item.posterImage : item.posterImage;

  if (src && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#131317] ${className}`}>
        <img
          src={src}
          alt={`${item.title} (${item.year}) official cinema artwork`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#131317] select-none ${className}`}
      aria-label={`${item.title} (${item.year}) theatrical poster`}
    >
      <div className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]">
        <MotifSceneSvg
          motif={item.artwork.motif}
          palette={item.artwork.palette}
          accent={item.artwork.accent}
          wide={variant === 'backdrop'}
        />
      </div>

      {/* Measured contrast scrim + theatrical typography on poster cards */}
      {variant === 'poster' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/90 via-black/20 to-black/45 p-4">
          <div className="text-center text-[10px] font-medium tracking-[0.2em] text-zinc-300/85">
            {item.director.toUpperCase()}
          </div>
          <div className="text-center pb-1">
            <div className="font-display text-lg sm:text-xl font-bold leading-tight tracking-tight text-white drop-shadow">
              {item.title}
            </div>
            <div className="mt-1 font-mono text-[10px] text-zinc-300/80 tabular-nums">
              {item.year} · {item.languages[0]}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
