import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CATALOG_TITLES,
  CatalogTitle,
  MediaCategory,
  PosterMotif,
  ReleaseEdition,
  ResolutionTier,
} from '../data/catalog';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export type TitleStatus = 'published' | 'draft';

export interface CatalogTitleRecord extends CatalogTitle {
  status: TitleStatus;
  createdBy?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  fromDatabase?: boolean;
}

export interface AdminRecord {
  uid: string;
  label: string;
  grantedBy: string;
  createdAt?: Timestamp | null;
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMax: 128,
  titleMax: 140,
  releaseTitleMax: 240,
  taglineMax: 240,
  releaseDateMax: 40,
  runtimeMax: 40,
  certificationMax: 20,
  directorMax: 120,
  synopsisMax: 2000,
  imageUrlMax: 500,
  safeImageUrlPattern: /^($|https:\/\/.*|\/src\/assets\/.*)$/,
  downloadUrlMax: 1000,
  safeDownloadUrlPattern: /^($|https?:\/\/.*)$/,
  genresMax: 6,
  languagesMax: 6,
  castMax: 12,
  editionsMax: 8,
  sceneFramesMax: 6,
  seasonsMax: 12,
  previewLinesMax: 12,
  labelMax: 120,
} as const;

export function isSafeDownloadUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= BLUEPRINT_LIMITS.downloadUrlMax &&
    /^https?:\/\/.+$/i.test(trimmed)
  );
}

export function slugifyTitleId(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `title-${Date.now()}`;
}

export function isBootstrappedAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isBootstrappedAdminUser(user)) return true;

  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface TitleFormPayload {
  id: string;
  title: string;
  releaseTitle: string;
  tagline: string;
  year: number;
  releaseDate: string;
  category: MediaCategory;
  genres: string[];
  languages: string[];
  isDualAudio: boolean;
  topResolution: ResolutionTier;
  imdbRating: number;
  runtime: string;
  certification: string;
  director: string;
  cast: string[];
  synopsis: string;
  posterImage?: string;
  backdropImage?: string;
  artwork: {
    motif: PosterMotif;
    palette: [string, string, string];
    accent: string;
  };
  mediaSpecs: {
    source: string;
    videoCodec: string;
    colorProfile: string;
    audioChannels: string;
    subtitles: string;
    container: string;
  };
  editions: ReleaseEdition[];
  sceneFrames: CatalogTitle['sceneFrames'];
  seasons?: CatalogTitle['seasons'];
  previewLines: CatalogTitle['previewLines'];
  trendingRank?: number;
  featured: boolean;
  status: TitleStatus;
}

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function sanitizeStringList(
  values: string[],
  maxItems: number,
  maxItemLen: number,
  fallback: string
): string[] {
  const cleaned = values
    .map((v) => v.trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
  return cleaned.length > 0 ? cleaned : [fallback];
}

function sanitizeImageUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim().slice(0, BLUEPRINT_LIMITS.imageUrlMax);
  if (!trimmed) return undefined;
  if (!BLUEPRINT_LIMITS.safeImageUrlPattern.test(trimmed)) {
    throw new Error(
      'Image URL must start with https:// or use a built-in /src/assets/ poster.'
    );
  }
  return trimmed;
}

function buildSanitizedTitleFields(input: TitleFormPayload) {
  const title = sanitizeString(input.title, BLUEPRINT_LIMITS.titleMax);
  if (!title) throw new Error('Title is required.');

  const releaseTitle = sanitizeString(
    input.releaseTitle || `${title} (${input.year}) ${input.topResolution}`,
    BLUEPRINT_LIMITS.releaseTitleMax
  );
  const tagline = sanitizeString(input.tagline || '', BLUEPRINT_LIMITS.taglineMax);
  const year = Math.min(2100, Math.max(1900, Math.round(Number(input.year) || 2026)));
  const releaseDate = sanitizeString(
    input.releaseDate || 'Nov 2026',
    BLUEPRINT_LIMITS.releaseDateMax
  );
  const genres = sanitizeStringList(input.genres, BLUEPRINT_LIMITS.genresMax, 40, 'Drama');
  const languages = sanitizeStringList(
    input.languages,
    BLUEPRINT_LIMITS.languagesMax,
    40,
    'Hindi'
  );
  const cast = sanitizeStringList(input.cast, BLUEPRINT_LIMITS.castMax, 100, 'Ensemble Cast');
  const imdbRating = Number(
    Math.min(10, Math.max(0, Number(input.imdbRating) || 7.5)).toFixed(1)
  );
  const runtime = sanitizeString(input.runtime || '2h 10m', BLUEPRINT_LIMITS.runtimeMax);
  const certification = sanitizeString(
    input.certification || 'UA 13+',
    BLUEPRINT_LIMITS.certificationMax
  );
  const director = sanitizeString(input.director || 'Unknown Director', BLUEPRINT_LIMITS.directorMax);
  const synopsis = sanitizeString(
    input.synopsis || 'No synopsis provided yet.',
    BLUEPRINT_LIMITS.synopsisMax
  );

  const rawEditions = (
    input.editions.length > 0
      ? input.editions
      : [
          {
            id: `${input.id}-1080`,
            label: '1080p HDR Master',
            resolution: '1920 × 1080',
            codec: 'x265 10-bit',
            size: '2.40 GB',
            bitrate: '3.2 Mbps',
            audio: `${languages.join(' + ')} DD+ 5.1`,
            mirrorHost: 'ArchiveCDN Fiber',
            downloadUrl: '',
          },
        ]
  ).slice(0, BLUEPRINT_LIMITS.editionsMax);

  const editions = rawEditions.map((ed, index) => {
    const rawUrl = (ed.downloadUrl || '').trim().slice(0, BLUEPRINT_LIMITS.downloadUrlMax);
    if (rawUrl && !BLUEPRINT_LIMITS.safeDownloadUrlPattern.test(rawUrl)) {
      throw new Error(
        `Edition "${ed.label || `#${index + 1}`}" download link must start with https:// or http://`
      );
    }
    return {
      id: sanitizeString(ed.id || `${input.id}-ed-${index + 1}`, 80),
      label: sanitizeString(ed.label || `Edition ${index + 1}`, 120),
      resolution: sanitizeString(ed.resolution || '1920 × 1080', 40),
      codec: sanitizeString(ed.codec || 'x265 10-bit', 60),
      size: sanitizeString(ed.size || '2.0 GB', 40),
      bitrate: sanitizeString(ed.bitrate || '3.0 Mbps', 40),
      audio: sanitizeString(ed.audio || `${languages.join(' + ')} DD+ 5.1`, 100),
      mirrorHost: sanitizeString(ed.mirrorHost || 'Direct Mirror', 80),
      downloadUrl: rawUrl,
    };
  });

  const sceneFrames = (
    input.sceneFrames.length > 0
      ? input.sceneFrames
      : [
          {
            id: `${input.id}-f1`,
            timestamp: '00:18:00',
            caption: `${title} — Primary master frame capture`,
            palette: input.artwork.palette,
            motif: input.artwork.motif,
          },
        ]
  ).slice(0, BLUEPRINT_LIMITS.sceneFramesMax);

  const previewLines = (
    input.previewLines.length > 0
      ? input.previewLines
      : [
          { time: 0, text: `${title} (${year}) — ${input.topResolution} Preview` },
          { time: 6, text: tagline || synopsis.slice(0, 110) },
        ]
  ).slice(0, BLUEPRINT_LIMITS.previewLinesMax);

  const posterImage = sanitizeImageUrl(input.posterImage);
  const backdropImage = sanitizeImageUrl(input.backdropImage);

  const payload: Record<string, unknown> = {
    title,
    releaseTitle,
    tagline,
    year,
    releaseDate,
    category: input.category,
    genres,
    languages,
    isDualAudio: Boolean(input.isDualAudio),
    topResolution: input.topResolution,
    imdbRating,
    runtime,
    certification,
    director,
    cast,
    synopsis,
    artwork: {
      motif: input.artwork.motif,
      palette: [
        input.artwork.palette[0] || '#101218',
        input.artwork.palette[1] || '#242730',
        input.artwork.palette[2] || '#D97706',
      ],
      accent: input.artwork.accent || '#F2B705',
    },
    mediaSpecs: {
      source: sanitizeString(input.mediaSpecs.source || '4K UHD WEB-DL', 120),
      videoCodec: sanitizeString(input.mediaSpecs.videoCodec || 'HEVC Main10 (x265)', 120),
      colorProfile: sanitizeString(input.mediaSpecs.colorProfile || 'HDR10 / Rec.2020', 120),
      audioChannels: sanitizeString(
        input.mediaSpecs.audioChannels || `${languages.join(' + ')} DD+ 5.1`,
        160
      ),
      subtitles: sanitizeString(input.mediaSpecs.subtitles || 'English, Hindi (SRT)', 160),
      container: sanitizeString(input.mediaSpecs.container || 'MKV / MP4', 80),
    },
    editions,
    sceneFrames,
    previewLines,
    featured: Boolean(input.featured),
    status: input.status,
    posterImage: posterImage ?? '',
    backdropImage: backdropImage ?? '',
  };

  if (input.seasons && input.seasons.length > 0) {
    payload.seasons = input.seasons.slice(0, BLUEPRINT_LIMITS.seasonsMax);
  }
  if (typeof input.trendingRank === 'number' && input.trendingRank >= 0) {
    payload.trendingRank = Math.min(20, Math.max(0, Math.round(input.trendingRank)));
  }

  return payload;
}

function docToCatalogRecord(id: string, data: Record<string, unknown>): CatalogTitleRecord {
  const trendingNum =
    typeof data.trendingRank === 'number' && data.trendingRank > 0
      ? data.trendingRank
      : undefined;

  return {
    id,
    title: String(data.title || 'Untitled'),
    releaseTitle: String(data.releaseTitle || data.title || 'Untitled'),
    tagline: String(data.tagline || ''),
    year: Number(data.year || 2026),
    releaseDate: String(data.releaseDate || ''),
    category: (data.category as MediaCategory) || 'Bollywood',
    genres: Array.isArray(data.genres) ? (data.genres as string[]) : ['Drama'],
    languages: Array.isArray(data.languages) ? (data.languages as string[]) : ['Hindi'],
    isDualAudio: Boolean(data.isDualAudio),
    topResolution: (data.topResolution as ResolutionTier) || '1080p HDR',
    imdbRating: Number(data.imdbRating || 7.5),
    runtime: String(data.runtime || '2h 00m'),
    certification: String(data.certification || 'UA 13+'),
    director: String(data.director || ''),
    cast: Array.isArray(data.cast) ? (data.cast as string[]) : [],
    synopsis: String(data.synopsis || ''),
    posterImage: typeof data.posterImage === 'string' && data.posterImage ? data.posterImage : undefined,
    backdropImage:
      typeof data.backdropImage === 'string' && data.backdropImage ? data.backdropImage : undefined,
    artwork: (data.artwork as CatalogTitle['artwork']) || {
      motif: 'skyline',
      palette: ['#101218', '#232630', '#D97706'],
      accent: '#F2B705',
    },
    mediaSpecs: (data.mediaSpecs as CatalogTitle['mediaSpecs']) || {
      source: '4K WEB-DL',
      videoCodec: 'HEVC 10-bit',
      colorProfile: 'HDR10',
      audioChannels: 'DD+ 5.1',
      subtitles: 'English',
      container: 'MKV',
    },
    editions: Array.isArray(data.editions) ? (data.editions as ReleaseEdition[]) : [],
    sceneFrames: Array.isArray(data.sceneFrames)
      ? (data.sceneFrames as CatalogTitle['sceneFrames'])
      : [],
    seasons: Array.isArray(data.seasons)
      ? (data.seasons as CatalogTitle['seasons'])
      : undefined,
    previewLines: Array.isArray(data.previewLines)
      ? (data.previewLines as CatalogTitle['previewLines'])
      : [],
    trendingRank: trendingNum,
    featured: Boolean(data.featured),
    status: data.status === 'draft' ? 'draft' : 'published',
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : undefined,
    createdAt: (data.createdAt as Timestamp | null) || null,
    updatedAt: (data.updatedAt as Timestamp | null) || null,
    fromDatabase: true,
  };
}

export function subscribePublishedCatalog(
  onData: (titles: CatalogTitleRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'titles';
  const q = query(collection(db, path), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        docToCatalogRecord(d.id, d.data() as Record<string, unknown>)
      );
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged by handleFirestoreError
      }
    }
  );
}

export function subscribeAllCatalogForAdmin(
  onData: (titles: CatalogTitleRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'titles';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        docToCatalogRecord(d.id, d.data() as Record<string, unknown>)
      );
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged by handleFirestoreError
      }
    }
  );
}

export async function createCatalogTitle(
  input: TitleFormPayload,
  uid: string
): Promise<string> {
  const cleanId = slugifyTitleId(input.id || input.title);
  if (!BLUEPRINT_LIMITS.idPattern.test(cleanId) || cleanId.length > BLUEPRINT_LIMITS.idMax) {
    throw new Error('Release ID must contain only letters, numbers, hyphens, or underscores.');
  }

  const path = `titles/${cleanId}`;
  const baseFields = buildSanitizedTitleFields({ ...input, id: cleanId });

  try {
    await setDoc(doc(db, 'titles', cleanId), {
      ...baseFields,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return cleanId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCatalogTitle(
  id: string,
  input: TitleFormPayload
): Promise<void> {
  const path = `titles/${id}`;
  const baseFields = buildSanitizedTitleFields({ ...input, id });

  try {
    await updateDoc(doc(db, 'titles', id), {
      ...baseFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCatalogTitle(id: string): Promise<void> {
  const path = `titles/${id}`;
  try {
    await deleteDoc(doc(db, 'titles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterCatalogToFirestore(uid: string): Promise<number> {
  const path = 'titles';
  let existingIds: Set<string>;
  try {
    const existingSnap = await getDocs(collection(db, 'titles'));
    existingIds = new Set(existingSnap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }

  const missing = CATALOG_TITLES.filter((t) => !existingIds.has(t.id));
  if (missing.length === 0) return 0;

  // Write each document via its own setDoc request (in small concurrent chunks)
  // rather than a single 22-doc writeBatch, so each write stays well under
  // Firestore's 1,000 security-rule expression evaluation limit per request.
  const CHUNK_SIZE = 4;
  let imported = 0;
  for (let i = 0; i < missing.length; i += CHUNK_SIZE) {
    const chunk = missing.slice(i, i + CHUNK_SIZE);
    await Promise.all(
      chunk.map(async (item) => {
        const docPath = `titles/${item.id}`;
        try {
          const payload = buildSanitizedTitleFields({
            ...item,
            status: 'published',
            featured: Boolean(item.featured),
          });
          await setDoc(doc(db, 'titles', item.id), {
            ...payload,
            createdBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          imported += 1;
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, docPath);
        }
      })
    );
  }
  return imported;
}

// --- User Watchlist & Ratings Sync ---
export function subscribeUserWatchlist(
  uid: string,
  onData: (titleIds: string[]) => void
) {
  const path = `users/${uid}/watchlist`;
  const q = query(collection(db, path), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.id));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged by handleFirestoreError
      }
    }
  );
}

export async function setUserWatchlistItem(
  uid: string,
  titleId: string,
  save: boolean
): Promise<void> {
  const path = `users/${uid}/watchlist/${titleId}`;
  try {
    const ref = doc(db, 'users', uid, 'watchlist', titleId);
    if (save) {
      await setDoc(ref, {
        userId: uid,
        titleId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      save ? OperationType.CREATE : OperationType.DELETE,
      path
    );
  }
}

export function subscribeUserRatings(
  uid: string,
  onData: (ratings: Record<string, number>) => void
) {
  const path = `users/${uid}/ratings`;
  const q = query(collection(db, path), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, number> = {};
      snap.docs.forEach((d) => {
        const val = d.data().rating;
        if (typeof val === 'number') map[d.id] = val;
      });
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged by handleFirestoreError
      }
    }
  );
}

export async function saveUserRatingToFirestore(
  uid: string,
  titleId: string,
  rating: number
): Promise<void> {
  const clamped = Math.min(5, Math.max(1, Math.round(rating)));
  const path = `users/${uid}/ratings/${titleId}`;
  const ref = doc(db, 'users', uid, 'ratings', titleId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        rating: clamped,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        titleId,
        rating: clamped,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Admin Team Registry (Bootstrapped Admin Only) ---
export function subscribeAdminRecords(onData: (admins: AdminRecord[]) => void) {
  const path = 'admins';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const list: AdminRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          label: String(data.label || 'Admin'),
          grantedBy: String(data.grantedBy || ''),
          createdAt: (data.createdAt as Timestamp | null) || null,
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged by handleFirestoreError
      }
    }
  );
}

export async function grantAdminRole(
  targetUid: string,
  label: string,
  grantedByUid: string
): Promise<void> {
  const cleanUid = targetUid.trim();
  const cleanLabel = sanitizeString(label, BLUEPRINT_LIMITS.labelMax);
  if (!BLUEPRINT_LIMITS.idPattern.test(cleanUid) || cleanUid.length > BLUEPRINT_LIMITS.idMax) {
    throw new Error('Invalid Firebase UID format.');
  }
  if (!cleanLabel) {
    throw new Error('Admin label is required.');
  }
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      label: cleanLabel,
      grantedBy: grantedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeAdminRole(targetUid: string): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
