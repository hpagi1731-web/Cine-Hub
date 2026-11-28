import { FormEvent, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Copy,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Link2,
  LogIn,
  LogOut,
  Plus,
  Search,
  Shield,
  Star,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CATALOG_TITLES,
  MediaCategory,
  PosterMotif,
  ReleaseEdition,
  ResolutionTier,
} from '../data/catalog';
import {
  AdminRecord,
  BLUEPRINT_LIMITS,
  CatalogTitleRecord,
  createCatalogTitle,
  deleteCatalogTitle,
  grantAdminRole,
  isBootstrappedAdminUser,
  isSafeDownloadUrl,
  revokeAdminRole,
  seedStarterCatalogToFirestore,
  slugifyTitleId,
  subscribeAdminRecords,
  TitleFormPayload,
  TitleStatus,
  updateCatalogTitle,
} from '../lib/catalogService';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import { PosterArtwork } from './PosterArtwork';

interface AdminPanelProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  checkingAdmin: boolean;
  dbTitles: CatalogTitleRecord[];
  onBackToSite: () => void;
  onNotify: (message: string) => void;
}

const POSTER_PRESETS = [
  {
    label: 'Monsoon Noir',
    path: '/src/assets/images/poster_monsoon_noir_1795868340731.jpg',
  },
  {
    label: 'Orbital Sci-Fi',
    path: '/src/assets/images/poster_orbital_horizon_1795868341499.jpg',
  },
  {
    label: 'Fortress Epic',
    path: '/src/assets/images/poster_kaveri_chronicles_1795868343880.jpg',
  },
  {
    label: 'Midnight Studio',
    path: '/src/assets/images/poster_seoul_frequency_1795868343757.jpg',
  },
  {
    label: 'Desert Convoy',
    path: '/src/assets/images/poster_desert_protocol_1795868342648.jpg',
  },
];

const MOTIF_OPTIONS: PosterMotif[] = [
  'skyline',
  'eclipse',
  'palace',
  'lighthouse',
  'highway',
  'radar',
  'rail',
  'vault',
  'summit',
  'ocean',
  'observatory',
  'forest',
  'monolith',
];

const CATEGORIES: MediaCategory[] = [
  'Bollywood',
  'Hollywood',
  'South Cinema',
  'Web Series',
];

const RESOLUTIONS: ResolutionTier[] = ['4K UHD', '1080p HDR', '1080p', '720p'];

function formatAdminError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(err.message) as {
      error?: string;
      operationType?: string;
      path?: string;
    };
    if (parsed && typeof parsed.error === 'string') {
      return `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'} ${parsed.path})` : ''}`;
    }
  } catch {
    // Plain error string
  }
  return err.message || fallback;
}

interface EditorDraft {
  id: string;
  title: string;
  releaseTitle: string;
  tagline: string;
  year: number;
  releaseDate: string;
  category: MediaCategory;
  genresText: string;
  languagesText: string;
  isDualAudio: boolean;
  topResolution: ResolutionTier;
  imdbRating: number;
  runtime: string;
  certification: string;
  director: string;
  castText: string;
  synopsis: string;
  posterImage: string;
  backdropImage: string;
  motif: PosterMotif;
  palette: [string, string, string];
  accent: string;
  source: string;
  videoCodec: string;
  colorProfile: string;
  audioChannels: string;
  subtitles: string;
  container: string;
  editions: ReleaseEdition[];
  trendingRank: number;
  featured: boolean;
  status: TitleStatus;
}

function createEmptyDraft(): EditorDraft {
  const nowMonth = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  return {
    id: '',
    title: '',
    releaseTitle: '',
    tagline: '',
    year: 2026,
    releaseDate: nowMonth,
    category: 'Bollywood',
    genresText: 'Action, Thriller',
    languagesText: 'Hindi, English',
    isDualAudio: true,
    topResolution: '4K UHD',
    imdbRating: 8.2,
    runtime: '2h 18m',
    certification: 'UA 16+',
    director: '',
    castText: '',
    synopsis: '',
    posterImage: '',
    backdropImage: '',
    motif: 'skyline',
    palette: ['#10141D', '#222A3A', '#D97706'],
    accent: '#F2B705',
    source: '4K UHD WEB-DL',
    videoCodec: 'HEVC Main10 (x265 10-bit)',
    colorProfile: 'HDR10 / Rec.2020',
    audioChannels: 'Hindi + English DD+ 5.1',
    subtitles: 'English, Hindi (SRT)',
    container: 'MKV / MP4',
    editions: [
      {
        id: `ed-${Date.now()}-720`,
        label: '720p HEVC 10-Bit',
        resolution: '1280 × 720',
        codec: 'x265 10-bit',
        size: '1.15 GB',
        bitrate: '1.4 Mbps',
        audio: 'Dual Audio DD 5.1',
        mirrorHost: 'DirectStream Edge',
        downloadUrl: '',
      },
      {
        id: `ed-${Date.now()}-1080`,
        label: '1080p BluRay HDR10',
        resolution: '1920 × 1080',
        codec: 'x265 10-bit',
        size: '2.75 GB',
        bitrate: '3.6 Mbps',
        audio: 'Dual Audio DD+ 5.1',
        mirrorHost: 'ArchiveCDN Fiber',
        downloadUrl: '',
      },
      {
        id: `ed-${Date.now()}-2160`,
        label: '2160p 4K UHD Master',
        resolution: '3840 × 2160',
        codec: 'HEVC HDR10',
        size: '8.60 GB',
        bitrate: '11.4 Mbps',
        audio: 'Atmos 7.1 + Hindi 5.1',
        mirrorHost: 'MasterVault 4K',
        downloadUrl: '',
      },
    ],
    trendingRank: 0,
    featured: false,
    status: 'published',
  };
}

function recordToDraft(item: CatalogTitleRecord): EditorDraft {
  return {
    id: item.id,
    title: item.title,
    releaseTitle: item.releaseTitle,
    tagline: item.tagline,
    year: item.year,
    releaseDate: item.releaseDate,
    category: item.category,
    genresText: item.genres.join(', '),
    languagesText: item.languages.join(', '),
    isDualAudio: item.isDualAudio,
    topResolution: item.topResolution,
    imdbRating: item.imdbRating,
    runtime: item.runtime,
    certification: item.certification,
    director: item.director,
    castText: item.cast.join(', '),
    synopsis: item.synopsis,
    posterImage: item.posterImage || '',
    backdropImage: item.backdropImage || '',
    motif: item.artwork.motif,
    palette: item.artwork.palette,
    accent: item.artwork.accent,
    source: item.mediaSpecs.source,
    videoCodec: item.mediaSpecs.videoCodec,
    colorProfile: item.mediaSpecs.colorProfile,
    audioChannels: item.mediaSpecs.audioChannels,
    subtitles: item.mediaSpecs.subtitles,
    container: item.mediaSpecs.container,
    editions: item.editions.length > 0 ? item.editions : createEmptyDraft().editions,
    trendingRank: item.trendingRank || 0,
    featured: Boolean(item.featured),
    status: item.status,
  };
}

export function AdminPanel({
  user,
  authReady,
  isAdmin,
  checkingAdmin,
  dbTitles,
  onBackToSite,
  onNotify,
}: AdminPanelProps) {
  const [adminTab, setAdminTab] = useState<'catalog' | 'team'>('catalog');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TitleStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | MediaCategory>('all');

  const [editorMode, setEditorMode] = useState<'create' | 'edit' | null>(null);
  const [editingOriginal, setEditingOriginal] = useState<CatalogTitleRecord | null>(null);
  const [draft, setDraft] = useState<EditorDraft>(createEmptyDraft);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  // Team admin management (bootstrapped admin only)
  const isPrimaryAdmin = isBootstrappedAdminUser(user);
  const [teamAdmins, setTeamAdmins] = useState<AdminRecord[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');
  const [teamBusy, setTeamBusy] = useState(false);

  useEffect(() => {
    if (!isPrimaryAdmin) {
      setTeamAdmins([]);
      return;
    }
    const unsub = subscribeAdminRecords(setTeamAdmins);
    return () => unsub();
  }, [isPrimaryAdmin]);

  const metrics = useMemo(() => {
    const published = dbTitles.filter((t) => t.status === 'published').length;
    const drafts = dbTitles.filter((t) => t.status === 'draft').length;
    const uhd = dbTitles.filter((t) => t.topResolution === '4K UHD').length;
    return { total: dbTitles.length, published, drafts, uhd };
  }, [dbTitles]);

  const filteredTitles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dbTitles
      .filter((t) => {
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
        if (q) {
          const hay = `${t.title} ${t.releaseTitle} ${t.director} ${t.id} ${t.category} ${t.year}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aTime = a.updatedAt?.toMillis?.() || 0;
        const bTime = b.updatedAt?.toMillis?.() || 0;
        return bTime - aTime || b.year - a.year;
      });
  }, [dbTitles, search, statusFilter, categoryFilter]);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    onNotify('Signed out of Admin Panel');
  };

  const handleSeedStarter = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const count = await seedStarterCatalogToFirestore(user.uid);
      if (count > 0) {
        onNotify(`Imported ${count} starter releases into Firestore`);
      } else {
        onNotify('All starter releases are already in Firestore');
      }
    } catch (err) {
      onNotify(formatAdminError(err, 'Failed to import starter catalog'));
    } finally {
      setSeeding(false);
    }
  };

  const openCreateModal = () => {
    setEditingOriginal(null);
    setDraft(createEmptyDraft());
    setFormError(null);
    setEditorMode('create');
  };

  const openEditModal = (item: CatalogTitleRecord) => {
    setEditingOriginal(item);
    setDraft(recordToDraft(item));
    setFormError(null);
    setEditorMode('edit');
  };

  const handleToggleStatus = async (item: CatalogTitleRecord) => {
    setBusyRowId(item.id);
    try {
      const nextStatus: TitleStatus = item.status === 'published' ? 'draft' : 'published';
      await updateCatalogTitle(item.id, {
        ...item,
        featured: Boolean(item.featured),
        status: nextStatus,
      });
      onNotify(
        nextStatus === 'published'
          ? `Published "${item.title}" to live site`
          : `Moved "${item.title}" to drafts`
      );
    } catch (err) {
      onNotify(formatAdminError(err, 'Could not update status'));
    } finally {
      setBusyRowId(null);
    }
  };

  const handleToggleFeatured = async (item: CatalogTitleRecord) => {
    setBusyRowId(item.id);
    try {
      await updateCatalogTitle(item.id, {
        ...item,
        featured: !item.featured,
      });
      onNotify(
        !item.featured
          ? `Set "${item.title}" as Featured Spotlight`
          : `Removed "${item.title}" from Spotlight`
      );
    } catch (err) {
      onNotify(formatAdminError(err, 'Could not update featured state'));
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDelete = async (item: CatalogTitleRecord) => {
    setBusyRowId(item.id);
    try {
      await deleteCatalogTitle(item.id);
      setConfirmDeleteId(null);
      onNotify(`Deleted "${item.title}" from Firestore`);
    } catch (err) {
      onNotify(formatAdminError(err, 'Failed to delete title'));
    } finally {
      setBusyRowId(null);
    }
  };

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);

    const trimmedTitle = draft.title.trim();
    if (!trimmedTitle) {
      setFormError('Title is required.');
      return;
    }

    const docId =
      editorMode === 'edit' && editingOriginal
        ? editingOriginal.id
        : slugifyTitleId(draft.id || trimmedTitle);

    if (!BLUEPRINT_LIMITS.idPattern.test(docId)) {
      setFormError('Slug ID may only contain letters, numbers, hyphens, and underscores.');
      return;
    }

    if (
      draft.posterImage.trim() &&
      !BLUEPRINT_LIMITS.safeImageUrlPattern.test(draft.posterImage.trim())
    ) {
      setFormError('Poster URL must begin with https:// or use a built-in /src/assets/ poster.');
      return;
    }

    if (
      draft.backdropImage.trim() &&
      !BLUEPRINT_LIMITS.safeImageUrlPattern.test(draft.backdropImage.trim())
    ) {
      setFormError('Backdrop URL must begin with https:// or use a built-in /src/assets/ asset.');
      return;
    }

    for (const ed of draft.editions) {
      const url = (ed.downloadUrl || '').trim();
      if (url && !BLUEPRINT_LIMITS.safeDownloadUrlPattern.test(url)) {
        setFormError(
          `Download link for "${ed.label || 'tier'}" must start with https:// or http://`
        );
        return;
      }
    }

    const genres = draft.genresText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const languages = draft.languagesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cast = draft.castText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: TitleFormPayload = {
      id: docId,
      title: trimmedTitle,
      releaseTitle:
        draft.releaseTitle.trim() ||
        `${trimmedTitle} (${draft.year}) ${
          draft.isDualAudio ? 'Dual Audio ' : ''
        }[${(languages.length ? languages : ['Hindi']).join('-')}] ${draft.topResolution}`,
      tagline: draft.tagline.trim(),
      year: Number(draft.year) || 2026,
      releaseDate: draft.releaseDate.trim() || 'Nov 2026',
      category: draft.category,
      genres: genres.length ? genres : ['Drama'],
      languages: languages.length ? languages : ['Hindi'],
      isDualAudio: draft.isDualAudio,
      topResolution: draft.topResolution,
      imdbRating: Number(draft.imdbRating) || 7.8,
      runtime: draft.runtime.trim() || '2h 10m',
      certification: draft.certification.trim() || 'UA 13+',
      director: draft.director.trim() || 'Independent Studio',
      cast: cast.length ? cast : ['Ensemble Cast'],
      synopsis: draft.synopsis.trim() || 'Official release catalog synopsis.',
      posterImage: draft.posterImage.trim() || undefined,
      backdropImage: draft.backdropImage.trim() || undefined,
      artwork: {
        motif: draft.motif,
        palette: draft.palette,
        accent: draft.accent,
      },
      mediaSpecs: {
        source: draft.source.trim() || '4K UHD WEB-DL',
        videoCodec: draft.videoCodec.trim() || 'HEVC Main10 (x265)',
        colorProfile: draft.colorProfile.trim() || 'HDR10',
        audioChannels: draft.audioChannels.trim() || 'DD+ 5.1',
        subtitles: draft.subtitles.trim() || 'English, Hindi',
        container: draft.container.trim() || 'MKV / MP4',
      },
      editions: draft.editions.filter((ed) => ed.label.trim()),
      sceneFrames:
        editingOriginal?.sceneFrames && editingOriginal.sceneFrames.length > 0
          ? editingOriginal.sceneFrames
          : [
              {
                id: `${docId}-f1`,
                timestamp: '00:18:24',
                caption: `${trimmedTitle} — Primary master frame capture`,
                palette: draft.palette,
                motif: draft.motif,
                ...(draft.posterImage.trim() ? { imageUrl: draft.posterImage.trim() } : {}),
              },
              {
                id: `${docId}-f2`,
                timestamp: '00:56:10',
                caption: `${trimmedTitle} — Midpoint sequence grading check`,
                palette: draft.palette,
                motif: 'vault',
              },
              {
                id: `${docId}-f3`,
                timestamp: '01:42:05',
                caption: `${trimmedTitle} — Climax HDR luminance frame`,
                palette: draft.palette,
                motif: 'monolith',
              },
            ],
      seasons: editingOriginal?.seasons,
      previewLines:
        editingOriginal?.previewLines && editingOriginal.previewLines.length > 0
          ? editingOriginal.previewLines
          : [
              { time: 0, text: `${trimmedTitle} (${draft.year}) — ${draft.topResolution} Master` },
              {
                time: 5,
                text: draft.tagline.trim() || draft.synopsis.trim().slice(0, 110),
              },
              { time: 11, text: `Directed by ${draft.director.trim() || 'Independent Studio'}` },
            ],
      trendingRank: Number(draft.trendingRank) || 0,
      featured: draft.featured,
      status: draft.status,
    };

    setSaving(true);
    try {
      if (editorMode === 'edit' && editingOriginal) {
        await updateCatalogTitle(editingOriginal.id, payload);
        onNotify(`Updated "${trimmedTitle}" in Firestore`);
      } else {
        await createCatalogTitle(payload, user.uid);
        onNotify(`Published "${trimmedTitle}" to Firestore`);
      }
      setEditorMode(null);
    } catch (err) {
      setFormError(formatAdminError(err, 'Could not save release.'));
    } finally {
      setSaving(false);
    }
  };

  const handleGrantAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setTeamBusy(true);
    try {
      await grantAdminRole(newAdminUid, newAdminLabel, user.uid);
      setNewAdminUid('');
      setNewAdminLabel('');
      onNotify('Granted Admin access');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to grant admin role');
    } finally {
      setTeamBusy(false);
    }
  };

  const handleRevokeAdmin = async (uid: string) => {
    setTeamBusy(true);
    try {
      await revokeAdminRole(uid);
      onNotify('Revoked Admin access');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to revoke admin role');
    } finally {
      setTeamBusy(false);
    }
  };

  // Loading auth state
  if (!authReady || checkingAdmin) {
    return (
      <main className="mx-auto flex max-w-[1200px] flex-1 items-center justify-center px-4 py-24">
        <div className="text-center">
          <div className="font-display text-lg font-semibold text-white">
            Verifying Firebase session...
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Checking Firestore permissions and account access
          </p>
        </div>
      </main>
    );
  }

  // Not signed in
  if (!user) {
    return (
      <main className="mx-auto flex max-w-[520px] flex-1 items-center px-4 py-16">
        <div className="w-full rounded-xl border border-white/[0.08] bg-[#131317] p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F2B705]">
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>Firestore Admin Access</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-white">
            Sign in to CineHub 4K Admin
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Manage your live movie and web series catalog, edit 4K UHD release tiers, toggle drafts, and publish updates directly to Cloud Firestore.
          </p>

          <div className="mt-5 rounded-lg border border-white/[0.06] bg-[#09090B] p-3.5 text-xs text-zinc-400">
            Primary admin account:{' '}
            <span className="font-mono text-zinc-200">{BOOTSTRAPPED_ADMIN_EMAIL}</span>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
            >
              {authError}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleLogin}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#F2B705] px-4 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#eab308] disabled:opacity-60 cursor-pointer"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}</span>
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#09090B] px-4 text-sm font-medium text-zinc-300 hover:border-white/25 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Return to Public Catalog</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Signed in, but not an authorized admin
  if (!isAdmin) {
    return (
      <main className="mx-auto flex max-w-[540px] flex-1 items-center px-4 py-16">
        <div className="w-full rounded-xl border border-white/[0.08] bg-[#131317] p-6 sm:p-8">
          <div className="text-xs font-medium text-amber-400">
            Account Verified · Standard Viewer Role
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-white">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            You are signed in as <span className="text-zinc-200">{user.email}</span>. Your watchlist and ratings are synced to Firestore, but catalog publishing is restricted to verified administrators.
          </p>

          <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#09090B] p-3.5">
            <div className="text-[11px] text-zinc-500">Your Firebase Auth UID</div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-xs text-zinc-200">
                {user.uid}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(user.uid).catch(() => {});
                  setCopiedUid(true);
                  setTimeout(() => setCopiedUid(false), 1800);
                }}
                className="inline-flex h-8 items-center gap-1 rounded border border-white/10 px-2.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
              >
                {copiedUid ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedUid ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#F2B705] px-4 text-sm font-semibold text-[#09090B] hover:bg-[#eab308] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Catalog</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#09090B] px-4 text-sm font-medium text-zinc-300 hover:border-white/25 hover:text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 pb-16 sm:px-6 lg:px-8">
      {/* Top Admin Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="font-medium text-[#F2B705]">Firestore Live Admin</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-zinc-300">{user.email}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Catalog & Database Manager
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#131317] px-3.5 text-xs font-medium text-zinc-200 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>View Live Site</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#131317] px-3.5 text-xs font-medium text-zinc-300 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F2B705] px-4 text-xs font-semibold text-[#09090B] hover:bg-[#eab308] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add New Release</span>
          </button>
        </div>
      </div>

      {/* 4-Column Tabular KPI Strip */}
      <section
        aria-label="Database summary"
        className="mt-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-white/[0.08] bg-[#131317] p-4">
          <div className="text-xs text-zinc-400">Total Titles in Firestore</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {metrics.total}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131317] p-4">
          <div className="text-xs text-zinc-400">Published Live</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {metrics.published}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131317] p-4">
          <div className="text-xs text-zinc-400">Unpublished Drafts</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-zinc-300 tabular-nums">
            {metrics.drafts}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#131317] p-4">
          <div className="text-xs text-zinc-400">4K UHD Releases</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-[#F2B705] tabular-nums">
            {metrics.uhd}
          </div>
        </div>
      </section>

      {/* Workspace Tabs (Catalog vs Team Admins for primary admin) */}
      {isPrimaryAdmin && (
        <div className="mt-6 flex items-center gap-2 border-b border-white/[0.08] pb-3">
          <button
            type="button"
            onClick={() => setAdminTab('catalog')}
            className={`h-9 rounded-md px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              adminTab === 'catalog'
                ? 'bg-[#F2B705] text-[#09090B]'
                : 'bg-[#131317] text-zinc-300 border border-white/[0.08] hover:text-white'
            }`}
          >
            Releases ({dbTitles.length})
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('team')}
            className={`h-9 rounded-md px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              adminTab === 'team'
                ? 'bg-[#F2B705] text-[#09090B]'
                : 'bg-[#131317] text-zinc-300 border border-white/[0.08] hover:text-white'
            }`}
          >
            Team Admins ({teamAdmins.length + 1})
          </button>
        </div>
      )}

      {adminTab === 'catalog' ? (
        <section className="mt-6">
          {/* Empty-DB Starter Seed Prompt */}
          {dbTitles.length === 0 && (
            <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#F2B705]/30 bg-[#17150E] p-5 sm:flex-row sm:items-center">
              <div>
                <div className="font-display text-base font-semibold text-white">
                  Your Firestore database is ready — import the {CATALOG_TITLES.length} starter releases?
                </div>
                <p className="mt-1 text-xs text-zinc-300">
                  Import all {CATALOG_TITLES.length} pre-built Bollywood, Hollywood, South Cinema, and Web Series titles into Firestore so you can edit or delete them live, or add your own title from scratch.
                </p>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedStarter}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F2B705] px-4 text-xs font-semibold text-[#09090B] hover:bg-[#eab308] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Database className="h-4 w-4" aria-hidden="true" />
                <span>{seeding ? 'Importing...' : `Import ${CATALOG_TITLES.length} Starter Titles`}</span>
              </button>
            </div>
          )}

          {/* Filter & Search Toolbar */}
          <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#131317] p-4 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter database by title, slug ID, director, or year..."
                className="h-10 w-full rounded-lg border border-white/10 bg-[#09090B] pr-3 pl-9 text-sm text-white placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | TitleStatus)}
                aria-label="Filter by status"
                className="h-10 rounded-lg border border-white/10 bg-[#09090B] px-3 text-xs text-zinc-200 focus:border-[#F2B705] focus:outline-none cursor-pointer"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published Only</option>
                <option value="draft">Drafts Only</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as 'all' | MediaCategory)
                }
                aria-label="Filter by category"
                className="h-10 rounded-lg border border-white/10 bg-[#09090B] px-3 text-xs text-zinc-200 focus:border-[#F2B705] focus:outline-none cursor-pointer"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {dbTitles.length > 0 && dbTitles.length < CATALOG_TITLES.length && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedStarter}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-[#09090B] px-3 text-xs font-medium text-zinc-300 hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{seeding ? 'Syncing...' : 'Sync Starter Pack'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Releases Table */}
          <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.08] bg-[#131317]">
            {filteredTitles.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm font-medium text-zinc-300">
                  No titles match your current filter.
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Click “Add New Release” above to publish your first movie or web series directly to Firestore.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] bg-[#0D0D11] text-xs font-medium text-zinc-400">
                      <th className="px-4 py-3">Release</th>
                      <th className="px-4 py-3">Category & Audio</th>
                      <th className="px-4 py-3">Specs & Rating</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredTitles.map((item) => {
                      const isBusy = busyRowId === item.id;
                      const isDeleting = confirmDeleteId === item.id;
                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-white/[0.02]"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-[#09090B]">
                                <PosterArtwork item={item} className="h-full w-full" />
                              </div>
                              <div className="min-w-0 max-w-xs">
                                <div className="truncate font-semibold text-white">
                                  {item.title}
                                </div>
                                <div className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">
                                  /{item.id} · {item.year}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3 text-xs text-zinc-300">
                            <div>{item.category}</div>
                            <div className="mt-0.5 text-zinc-500">
                              {item.languages.join(' + ')}
                            </div>
                          </td>

                          <td className="px-4 py-3 font-mono text-xs tabular-nums">
                            <div className="text-[#F2B705]">
                              {item.topResolution} · ★ {item.imdbRating.toFixed(1)}
                            </div>
                            <div className="mt-0.5 text-zinc-500">
                              {item.editions.length} tiers ·{' '}
                              <span
                                className={
                                  item.editions.some((ed) => isSafeDownloadUrl(ed.downloadUrl))
                                    ? 'text-emerald-400'
                                    : 'text-zinc-500'
                                }
                              >
                                {
                                  item.editions.filter((ed) =>
                                    isSafeDownloadUrl(ed.downloadUrl)
                                  ).length
                                }{' '}
                                links
                              </span>{' '}
                              · {item.runtime}
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleStatus(item)}
                                className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                                  item.status === 'published'
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                                    : 'border-white/10 bg-[#09090B] text-zinc-400 hover:text-white'
                                }`}
                              >
                                {item.status === 'published' ? (
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                <span>
                                  {item.status === 'published' ? 'Published' : 'Draft'}
                                </span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleFeatured(item)}
                                title={
                                  item.featured
                                    ? 'Featured in Hero Spotlight'
                                    : 'Set as Hero Spotlight'
                                }
                                aria-label={`Toggle featured spotlight for ${item.title}`}
                                className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                                  item.featured
                                    ? 'border-[#F2B705]/40 bg-[#F2B705]/15 text-[#F2B705]'
                                    : 'border-white/10 bg-[#09090B] text-zinc-500 hover:text-zinc-200'
                                }`}
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    item.featured ? 'fill-current' : ''
                                  }`}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              {isDeleting ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleDelete(item)}
                                    className="inline-flex h-8 items-center rounded-md bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="inline-flex h-8 items-center rounded-md border border-white/10 px-2.5 text-xs text-zinc-300 hover:text-white cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(item)}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-[#09090B] px-3 text-xs font-medium text-zinc-200 hover:border-white/25 hover:text-white cursor-pointer"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(item.id)}
                                    aria-label={`Delete ${item.title}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-400 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      ) : (
        /* Team Admins Tab */
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-white/[0.08] bg-[#131317] p-5 lg:col-span-5">
            <h2 className="font-display text-base font-semibold text-white">
              Grant Admin Access
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Add another team member’s Firebase Auth UID so they can create, edit, and publish releases in Firestore.
            </p>
            <form onSubmit={handleGrantAdmin} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Firebase User UID
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.idMax}
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="Paste user's Firebase UID"
                  className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 font-mono text-xs text-white placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Team Member Label
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.labelMax}
                  value={newAdminLabel}
                  onChange={(e) => setNewAdminLabel(e.target.value)}
                  placeholder="e.g. Content Editor — Rohan"
                  className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={teamBusy}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F2B705] px-4 text-xs font-semibold text-[#09090B] hover:bg-[#eab308] disabled:opacity-60 cursor-pointer"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Grant Admin Role</span>
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#131317] p-5 lg:col-span-7">
            <h2 className="font-display text-base font-semibold text-white">
              Active Administrators
            </h2>
            <div className="mt-4 divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#09090B]">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div className="text-sm font-semibold text-white">
                    Primary Owner ({BOOTSTRAPPED_ADMIN_EMAIL})
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    Bootstrapped Root Admin · Full Catalog & Team Access
                  </div>
                </div>
                <span className="font-mono text-xs text-[#F2B705]">Root</span>
              </div>

              {teamAdmins.map((admin) => (
                <div
                  key={admin.uid}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-zinc-100">
                      {admin.label}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">
                      UID: {admin.uid}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={teamBusy}
                    onClick={() => handleRevokeAdmin(admin.uid)}
                    className="inline-flex h-8 items-center rounded-md border border-red-500/30 px-2.5 text-xs font-medium text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Add / Edit Release Modal */}
      {editorMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editorMode === 'create' ? 'Add new release' : 'Edit release'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0F0F13]">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-white">
                {editorMode === 'create'
                  ? 'Add New Movie / Web Series'
                  : `Edit: ${editingOriginal?.title}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditorMode(null)}
                aria-label="Close release editor"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitForm}
              className="cinema-scroll flex-1 space-y-6 overflow-y-auto p-6"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs text-red-300"
                >
                  {formError}
                </div>
              )}

              {/* Section 1: Core Release Info */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Display Title *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.titleMax}
                    value={draft.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft((d) => ({
                        ...d,
                        title: val,
                        id:
                          editorMode === 'create' && !d.id
                            ? slugifyTitleId(val)
                            : d.id,
                      }));
                    }}
                    placeholder="e.g. Midnight Harbor"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Document Slug ID {editorMode === 'edit' ? '(Immutable)' : '*'}
                  </label>
                  <input
                    type="text"
                    disabled={editorMode === 'edit'}
                    maxLength={BLUEPRINT_LIMITS.idMax}
                    value={draft.id}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, id: e.target.value }))
                    }
                    placeholder="auto-generated-from-title"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 font-mono text-xs text-zinc-200 focus:border-[#F2B705] focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-300">
                    Full Release Headline (HDHub-style listing title)
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.releaseTitleMax}
                    value={draft.releaseTitle}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, releaseTitle: e.target.value }))
                    }
                    placeholder="e.g. Midnight Harbor (2026) Dual Audio [Hindi-English] 4K UHD & 1080p BluRay"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-300">
                    Tagline
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.taglineMax}
                    value={draft.tagline}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, tagline: e.target.value }))
                    }
                    placeholder="One-line theatrical hook"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>
              </div>

              {/* Section 2: Classification, Rating & Visibility */}
              <div className="grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Category
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        category: e.target.value as MediaCategory,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-2.5 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Top Quality
                  </label>
                  <select
                    value={draft.topResolution}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        topResolution: e.target.value as ResolutionTier,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-2.5 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  >
                    {RESOLUTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Release Year
                  </label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={draft.year}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, year: Number(e.target.value) }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 font-mono text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    IMDb Score
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={draft.imdbRating}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        imdbRating: Number(e.target.value),
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 font-mono text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Runtime
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.runtimeMax}
                    value={draft.runtime}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, runtime: e.target.value }))
                    }
                    placeholder="2h 18m"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Certification
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.certificationMax}
                    value={draft.certification}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, certification: e.target.value }))
                    }
                    placeholder="UA 16+"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Trending Rank (0 = off)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={draft.trendingRank}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        trendingRank: Number(e.target.value),
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 font-mono text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Status
                  </label>
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        status: e.target.value as TitleStatus,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-2.5 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  >
                    <option value="published">Published (Live)</option>
                    <option value="draft">Draft (Admin Only)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isDualAudio}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, isDualAudio: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#F2B705]"
                  />
                  <span>Dual / Multi Audio Track</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, featured: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#F2B705]"
                  />
                  <span>Feature in Homepage Spotlight</span>
                </label>
              </div>

              {/* Section 3: Genres, Languages, Cast, Synopsis */}
              <div className="grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Genres (comma-separated, max 6)
                  </label>
                  <input
                    type="text"
                    value={draft.genresText}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, genresText: e.target.value }))
                    }
                    placeholder="Crime, Thriller, Noir"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Audio Languages (comma-separated, max 6)
                  </label>
                  <input
                    type="text"
                    value={draft.languagesText}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, languagesText: e.target.value }))
                    }
                    placeholder="Hindi, English, Tamil"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Director
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.directorMax}
                    value={draft.director}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, director: e.target.value }))
                    }
                    placeholder="Director name"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300">
                    Principal Cast (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={draft.castText}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, castText: e.target.value }))
                    }
                    placeholder="Actor One, Actor Two, Actor Three"
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-medium text-zinc-300">
                      Plot Synopsis
                    </label>
                    <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      {draft.synopsis.length} / {BLUEPRINT_LIMITS.synopsisMax}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={BLUEPRINT_LIMITS.synopsisMax}
                    value={draft.synopsis}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, synopsis: e.target.value }))
                    }
                    placeholder="Concise theatrical synopsis..."
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#09090B] p-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                  />
                </div>
              </div>

              {/* Section 4: Poster Image & Fallback Theatrical Motif */}
              <div className="border-t border-white/[0.08] pt-5">
                <div className="text-xs font-semibold text-zinc-200">
                  Poster Artwork
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, posterImage: '' }))}
                    className={`h-8 rounded-md border px-2.5 text-xs transition-colors cursor-pointer ${
                      !draft.posterImage
                        ? 'border-[#F2B705] bg-[#F2B705]/15 text-[#F2B705]'
                        : 'border-white/10 bg-[#09090B] text-zinc-400 hover:text-white'
                    }`}
                  >
                    Use Vector Motif
                  </button>
                  {POSTER_PRESETS.map((preset) => (
                    <button
                      key={preset.path}
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({ ...d, posterImage: preset.path }))
                      }
                      className={`h-8 rounded-md border px-2.5 text-xs transition-colors cursor-pointer ${
                        draft.posterImage === preset.path
                          ? 'border-[#F2B705] bg-[#F2B705]/15 text-[#F2B705]'
                          : 'border-white/10 bg-[#09090B] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300">
                      Poster Image URL (https:// or built-in preset)
                    </label>
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.imageUrlMax}
                      value={draft.posterImage}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, posterImage: e.target.value }))
                      }
                      placeholder="https://example.com/poster.jpg (optional)"
                      className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 font-mono text-xs text-white focus:border-[#F2B705] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300">
                      Fallback Theatrical Motif
                    </label>
                    <select
                      value={draft.motif}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          motif: e.target.value as PosterMotif,
                        }))
                      }
                      className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#F2B705] focus:outline-none"
                    >
                      {MOTIF_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 5: Release Editions Builder */}
              <div className="border-t border-white/[0.08] pt-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-zinc-200">
                      Download / Streaming Resolution Tiers (max 8)
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      Paste a custom https:// download URL on any tier to make its Download button open your link directly.
                    </p>
                  </div>
                  {draft.editions.length < BLUEPRINT_LIMITS.editionsMax && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          editions: [
                            ...d.editions,
                            {
                              id: `ed-${Date.now()}`,
                              label: '480p WebRip Compact',
                              resolution: '854 × 480',
                              codec: 'x264',
                              size: '450 MB',
                              bitrate: '480 kbps',
                              audio: 'Hindi AAC 2.0',
                              mirrorHost: 'CloudVault Fast',
                              downloadUrl: '',
                            },
                          ],
                        }))
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-white/12 bg-[#131317] px-2.5 text-xs text-zinc-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Tier</span>
                    </button>
                  )}
                </div>

                <div className="mt-3 space-y-2.5">
                  {draft.editions.map((ed, idx) => (
                    <div
                      key={ed.id}
                      className="space-y-2 rounded-lg border border-white/[0.08] bg-[#09090B] p-3"
                    >
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                        <input
                          type="text"
                          value={ed.label}
                          onChange={(e) => {
                            const next = [...draft.editions];
                            next[idx] = { ...ed, label: e.target.value };
                            setDraft((d) => ({ ...d, editions: next }));
                          }}
                          placeholder="Edition label"
                          aria-label={`Edition ${idx + 1} label`}
                          className="col-span-2 h-9 rounded border border-white/10 bg-[#131317] px-2.5 text-xs text-white focus:border-[#F2B705] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={ed.resolution}
                          onChange={(e) => {
                            const next = [...draft.editions];
                            next[idx] = { ...ed, resolution: e.target.value };
                            setDraft((d) => ({ ...d, editions: next }));
                          }}
                          placeholder="1920 × 1080"
                          aria-label={`Edition ${idx + 1} resolution`}
                          className="h-9 rounded border border-white/10 bg-[#131317] px-2.5 font-mono text-xs text-zinc-200 focus:border-[#F2B705] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={ed.size}
                          onChange={(e) => {
                            const next = [...draft.editions];
                            next[idx] = { ...ed, size: e.target.value };
                            setDraft((d) => ({ ...d, editions: next }));
                          }}
                          placeholder="2.4 GB"
                          aria-label={`Edition ${idx + 1} size`}
                          className="h-9 rounded border border-white/10 bg-[#131317] px-2.5 font-mono text-xs text-[#F2B705] focus:border-[#F2B705] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={ed.audio}
                          onChange={(e) => {
                            const next = [...draft.editions];
                            next[idx] = { ...ed, audio: e.target.value };
                            setDraft((d) => ({ ...d, editions: next }));
                          }}
                          placeholder="Dual Audio 5.1"
                          aria-label={`Edition ${idx + 1} audio`}
                          className="h-9 rounded border border-white/10 bg-[#131317] px-2.5 text-xs text-zinc-200 focus:border-[#F2B705] focus:outline-none"
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={draft.editions.length <= 1}
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                editions: d.editions.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label="Remove resolution tier"
                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-white/10 text-zinc-400 hover:text-red-400 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Download Link URL Input */}
                      <div className="relative">
                        <Link2
                          className={`pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 ${
                            isSafeDownloadUrl(ed.downloadUrl)
                              ? 'text-emerald-400'
                              : 'text-zinc-500'
                          }`}
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          inputMode="url"
                          maxLength={BLUEPRINT_LIMITS.downloadUrlMax}
                          value={ed.downloadUrl || ''}
                          onChange={(e) => {
                            const next = [...draft.editions];
                            next[idx] = { ...ed, downloadUrl: e.target.value };
                            setDraft((d) => ({ ...d, editions: next }));
                          }}
                          placeholder="Download button link (https://example.com/file.mkv) — optional"
                          aria-label={`Download URL for ${ed.label || `tier ${idx + 1}`}`}
                          className="h-9 w-full rounded border border-white/10 bg-[#131317] pr-3 pl-8 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-5">
                <button
                  type="button"
                  onClick={() => setEditorMode(null)}
                  className="inline-flex h-10 items-center rounded-lg border border-white/12 bg-[#131317] px-4 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F2B705] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#eab308] disabled:opacity-60 cursor-pointer"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {saving
                      ? 'Saving to Firestore...'
                      : editorMode === 'create'
                        ? 'Save Release to Database'
                        : 'Save Changes'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
