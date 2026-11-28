import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Film } from 'lucide-react';
import {
  CATALOG_TITLES,
  CatalogTitle,
  ReleaseEdition,
} from './data/catalog';
import { AdminPanel } from './components/AdminPanel';
import {
  DirectoryControls,
  QuickFilter,
  SortOption,
} from './components/DirectoryControls';
import { DownloadOptionsModal } from './components/DownloadOptionsModal';
import { Header, NavTab } from './components/Header';
import { HeroSpotlight } from './components/HeroSpotlight';
import { MovieCard } from './components/MovieCard';
import { PreviewPlayerModal } from './components/PreviewPlayerModal';
import { TitleDetailView } from './components/TitleDetailView';
import {
  OfflineQueueItem,
  WatchlistDrawer,
} from './components/WatchlistDrawer';
import {
  CatalogTitleRecord,
  checkUserIsAdmin,
  isBootstrappedAdminUser,
  saveUserRatingToFirestore,
  setUserWatchlistItem,
  subscribeAllCatalogForAdmin,
  subscribePublishedCatalog,
  subscribeUserRatings,
  subscribeUserWatchlist,
} from './lib/catalogService';
import { auth } from './lib/firebase';

const WATCHLIST_KEY = 'cinehub4k_watchlist_v1';
const RATINGS_KEY = 'cinehub4k_ratings_v1';
const ITEMS_PER_PAGE = 10;

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('Home');
  const [viewMode, setViewMode] = useState<'browse' | 'admin'>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('All');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedTitleId, setSelectedTitleId] = useState<string | null>(null);
  const [downloadTarget, setDownloadTarget] = useState<CatalogTitle | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    item: CatalogTitle;
    quality?: string;
  } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Firebase Auth & RBAC state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  // Live Firestore catalogs
  const [publishedDbTitles, setPublishedDbTitles] = useState<CatalogTitleRecord[]>([]);
  const [adminDbTitles, setAdminDbTitles] = useState<CatalogTitleRecord[]>([]);

  const [localWatchlistIds, setLocalWatchlistIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(WATCHLIST_KEY);
      return stored ? JSON.parse(stored) : ['shadows-of-mumbai', 'kaveri-sovereign'];
    } catch {
      return ['shadows-of-mumbai', 'kaveri-sovereign'];
    }
  });

  const [cloudWatchlistIds, setCloudWatchlistIds] = useState<string[] | null>(null);

  const [localUserRatings, setLocalUserRatings] = useState<Record<string, number>>(() => {
    try {
      const stored = localStorage.getItem(RATINGS_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const [cloudUserRatings, setCloudUserRatings] = useState<Record<string, number> | null>(
    null
  );

  const [offlineQueue, setOfflineQueue] = useState<OfflineQueueItem[]>([]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setCheckingAdmin(true);
        try {
          const allowed = await checkUserIsAdmin(nextUser);
          setIsAdmin(allowed);
        } catch {
          setIsAdmin(false);
        } finally {
          setCheckingAdmin(false);
        }
      } else {
        setIsAdmin(false);
        setCheckingAdmin(false);
        setCloudWatchlistIds(null);
        setCloudUserRatings(null);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to published Firestore catalog for storefront
  useEffect(() => {
    const unsub = subscribePublishedCatalog((items) => {
      setPublishedDbTitles(items);
    });
    return () => unsub();
  }, []);

  // Subscribe to full catalog (including drafts) when bootstrapped admin is active
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setAdminDbTitles([]);
      return;
    }
    if (isBootstrappedAdminUser(user)) {
      const unsub = subscribeAllCatalogForAdmin((items) => {
        setAdminDbTitles(items);
      });
      return () => unsub();
    }
    // Delegated admin sees published titles in list view
    setAdminDbTitles(publishedDbTitles);
  }, [authReady, user, isAdmin, publishedDbTitles]);

  // Sync user watchlist & ratings from Firestore when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    const unsubWatch = subscribeUserWatchlist(user.uid, (ids) => {
      setCloudWatchlistIds(ids);
    });
    const unsubRatings = subscribeUserRatings(user.uid, (ratings) => {
      setCloudUserRatings(ratings);
    });
    return () => {
      unsubWatch();
      unsubRatings();
    };
  }, [authReady, user]);

  useEffect(() => {
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(localWatchlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [localWatchlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(RATINGS_KEY, JSON.stringify(localUserRatings));
    } catch {
      // Ignore storage quota errors
    }
  }, [localUserRatings]);

  // Simulate realistic offline package transfer progress
  useEffect(() => {
    const hasActive = offlineQueue.some((q) => !q.paused && q.progress < 100);
    if (!hasActive) return;

    const timer = window.setInterval(() => {
      setOfflineQueue((prev) =>
        prev.map((entry) => {
          if (entry.paused || entry.progress >= 100) return entry;
          return {
            ...entry,
            progress: Math.min(100, entry.progress + 12),
          };
        })
      );
    }, 900);

    return () => window.clearInterval(timer);
  }, [offlineQueue]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, quickFilter, selectedGenre, sortBy]);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Use live Firestore catalog once titles exist in DB; fall back to curated starter catalog on fresh DB
  const usingLiveDatabase = publishedDbTitles.length > 0;
  const activeCatalog: CatalogTitle[] = useMemo(() => {
    if (usingLiveDatabase) return publishedDbTitles;
    return CATALOG_TITLES;
  }, [usingLiveDatabase, publishedDbTitles]);

  const availableGenres = useMemo(
    () => Array.from(new Set(activeCatalog.flatMap((t) => t.genres))).sort(),
    [activeCatalog]
  );

  const watchlistIds = useMemo(() => {
    if (user && usingLiveDatabase && cloudWatchlistIds !== null) {
      return cloudWatchlistIds;
    }
    return localWatchlistIds;
  }, [user, usingLiveDatabase, cloudWatchlistIds, localWatchlistIds]);

  const userRatings = useMemo(() => {
    if (user && usingLiveDatabase && cloudUserRatings !== null) {
      return cloudUserRatings;
    }
    return localUserRatings;
  }, [user, usingLiveDatabase, cloudUserRatings, localUserRatings]);

  const selectedTitle = useMemo(
    () =>
      selectedTitleId
        ? activeCatalog.find((t) => t.id === selectedTitleId) || null
        : null,
    [selectedTitleId, activeCatalog]
  );

  const featuredTitle = useMemo(
    () => activeCatalog.find((t) => t.featured) || activeCatalog[0],
    [activeCatalog]
  );

  const trendingTitles = useMemo(() => {
    const ranked = activeCatalog
      .filter((t) => t.trendingRank !== undefined && t.trendingRank > 0)
      .sort((a, b) => (a.trendingRank || 99) - (b.trendingRank || 99));
    return ranked.length > 0 ? ranked : activeCatalog.slice(0, 8);
  }, [activeCatalog]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = activeCatalog.filter((item) => {
      if (activeTab !== 'Home' && item.category !== activeTab) {
        return false;
      }

      if (selectedGenre !== 'All' && !item.genres.includes(selectedGenre)) {
        return false;
      }

      if (quickFilter === '4K UHD' && item.topResolution !== '4K UHD') {
        return false;
      }
      if (quickFilter === '1080p HDR' && item.topResolution !== '1080p HDR') {
        return false;
      }
      if (quickFilter === 'Dual Audio' && !item.isDualAudio) {
        return false;
      }
      if (quickFilter === 'Hindi' && !item.languages.includes('Hindi')) {
        return false;
      }
      if (quickFilter === 'English' && !item.languages.includes('English')) {
        return false;
      }
      if (
        quickFilter === 'Tamil / Telugu' &&
        !item.languages.includes('Tamil') &&
        !item.languages.includes('Telugu')
      ) {
        return false;
      }
      if (quickFilter === '2026' && item.year !== 2026) {
        return false;
      }

      if (q) {
        const haystack = [
          item.title,
          item.releaseTitle,
          item.director,
          item.category,
          item.topResolution,
          String(item.year),
          ...item.genres,
          ...item.languages,
          ...item.cast,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.imdbRating - a.imdbRating;
      if (sortBy === 'year') return b.year - a.year || b.imdbRating - a.imdbRating;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return (Date.parse(b.releaseDate) || 0) - (Date.parse(a.releaseDate) || 0);
    });
  }, [activeCatalog, activeTab, searchQuery, quickFilter, selectedGenre, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCatalog.length / ITEMS_PER_PAGE));
  const paginatedItems = filteredCatalog.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    quickFilter !== 'All' ||
    selectedGenre !== 'All' ||
    activeTab !== 'Home';

  const handleResetFilters = () => {
    setActiveTab('Home');
    setSearchQuery('');
    setQuickFilter('All');
    setSelectedGenre('All');
    setSortBy('latest');
  };

  const handleSelectNavTab = (tab: NavTab) => {
    setViewMode('browse');
    setSelectedTitleId(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdmin = () => {
    setSelectedTitleId(null);
    setViewMode('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleWatchlist = async (id: string) => {
    const target = activeCatalog.find((t) => t.id === id);
    const exists = watchlistIds.includes(id);

    if (user && usingLiveDatabase) {
      try {
        await setUserWatchlistItem(user.uid, id, !exists);
        if (target) {
          showToast(
            exists
              ? `Removed "${target.title}" from Watchlist`
              : `Saved "${target.title}" to Watchlist`
          );
        }
      } catch {
        showToast('Could not update watchlist in Firestore');
      }
      return;
    }

    setLocalWatchlistIds((prev) => {
      const already = prev.includes(id);
      if (already) {
        if (target) showToast(`Removed "${target.title}" from Watchlist`);
        return prev.filter((item) => item !== id);
      }
      if (target) showToast(`Saved "${target.title}" to Watchlist`);
      return [id, ...prev];
    });
  };

  const handleRateTitle = async (id: string, rating: number) => {
    if (user && usingLiveDatabase) {
      try {
        await saveUserRatingToFirestore(user.uid, id, rating);
        showToast(`Saved your ${rating}/5 rating to Firestore`);
      } catch {
        showToast('Could not save rating');
      }
      return;
    }

    setLocalUserRatings((prev) => ({ ...prev, [id]: rating }));
    showToast(`Saved your ${rating}/5 rating`);
  };

  const handleQueueEdition = (item: CatalogTitle, edition: ReleaseEdition) => {
    setOfflineQueue((prev) => {
      if (prev.some((entry) => entry.editionId === edition.id)) {
        showToast(`${edition.label} is already in your Offline Queue`);
        return prev;
      }
      showToast(`Queued ${item.title} (${edition.label}) for offline playback`);
      return [
        {
          editionId: edition.id,
          titleId: item.id,
          titleName: item.title,
          editionLabel: edition.label,
          size: edition.size,
          progress: 14,
          paused: false,
        },
        ...prev,
      ];
    });
  };

  const watchlistItems = useMemo(
    () =>
      watchlistIds
        .map((id) => activeCatalog.find((t) => t.id === id))
        .filter((item): item is CatalogTitle => Boolean(item)),
    [watchlistIds, activeCatalog]
  );

  const queuedEditionIds = useMemo(
    () => new Set(offlineQueue.map((q) => q.editionId)),
    [offlineQueue]
  );

  const relatedTitles = useMemo(() => {
    if (!selectedTitle) return [];
    return activeCatalog
      .filter(
        (t) =>
          t.id !== selectedTitle.id &&
          (t.category === selectedTitle.category ||
            t.genres.some((g) => selectedTitle.genres.includes(g)))
      )
      .slice(0, 4);
  }, [selectedTitle, activeCatalog]);

  return (
    <div className="flex min-h-screen flex-col bg-[#09090B] text-[#F4F4F5]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectNavTab}
        watchlistCount={watchlistIds.length}
        queueCount={offlineQueue.length}
        onOpenDrawer={() => setDrawerOpen(true)}
      />

      {viewMode === 'admin' ? (
        <AdminPanel
          user={user}
          authReady={authReady}
          isAdmin={isAdmin}
          checkingAdmin={checkingAdmin}
          dbTitles={adminDbTitles}
          onBackToSite={() => setViewMode('browse')}
          onNotify={showToast}
        />
      ) : selectedTitle ? (
        <TitleDetailView
          item={selectedTitle}
          related={relatedTitles}
          isSaved={watchlistIds.includes(selectedTitle.id)}
          userRating={userRatings[selectedTitle.id] || 0}
          queuedEditionIds={queuedEditionIds}
          onBack={() => setSelectedTitleId(null)}
          onSelectTitle={(next) => setSelectedTitleId(next.id)}
          onToggleWatchlist={handleToggleWatchlist}
          onRateTitle={handleRateTitle}
          onPlayPreview={(item, quality) => setPreviewTarget({ item, quality })}
          onQueueEdition={handleQueueEdition}
          onDownload={(title) => setDownloadTarget(title)}
          onNotify={showToast}
        />
      ) : (
        <main className="flex-1 pb-16">
          {activeTab === 'Home' &&
            !searchQuery.trim() &&
            quickFilter === 'All' &&
            selectedGenre === 'All' &&
            featuredTitle && (
              <HeroSpotlight
                featured={featuredTitle}
                trending={trendingTitles}
                onSelectTitle={(item) => setSelectedTitleId(item.id)}
                onPlayPreview={(item) =>
                  setPreviewTarget({ item, quality: item.topResolution })
                }
                onDownload={(title) => setDownloadTarget(title)}
              />
            )}

          <DirectoryControls
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            quickFilter={quickFilter}
            onQuickFilterChange={setQuickFilter}
            selectedGenre={selectedGenre}
            onGenreChange={setSelectedGenre}
            availableGenres={availableGenres}
            sortBy={sortBy}
            onSortChange={setSortBy}
            totalResults={filteredCatalog.length}
            activeCategoryLabel={activeTab === 'Home' ? 'All Categories' : activeTab}
            onResetFilters={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
            onOpenAdmin={handleOpenAdmin}
          />

          <section
            aria-label="Cinema release directory"
            className="mx-auto max-w-[1440px] px-4 pt-7 sm:px-6 lg:px-8"
          >
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-white">
                {activeTab === 'Home'
                  ? 'Latest Releases'
                  : `${activeTab} Releases`}
              </h2>
              <div className="font-mono text-xs text-zinc-400 tabular-nums">
                Page {currentPage} of {totalPages}
              </div>
            </div>

            {paginatedItems.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#131317] px-6 py-16 text-center">
                <Film className="mx-auto h-8 w-8 text-zinc-500" aria-hidden="true" />
                <h3 className="mt-3 font-display text-lg font-semibold text-white">
                  No matching releases found
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-400">
                  Try clearing your search query or switching back to all formats and genres.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#F2B705] px-4 text-sm font-semibold text-[#09090B] hover:bg-[#eab308] cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {paginatedItems.map((item) => (
                    <MovieCard
                      key={item.id}
                      item={item}
                      isSaved={watchlistIds.includes(item.id)}
                      onSelect={(title) => setSelectedTitleId(title.id)}
                      onToggleWatchlist={handleToggleWatchlist}
                      onPlayPreview={(title) =>
                        setPreviewTarget({
                          item: title,
                          quality: title.topResolution,
                        })
                      }
                      onDownload={(title) => setDownloadTarget(title)}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav
                    aria-label="Catalog pagination"
                    className="mt-10 flex items-center justify-center gap-2 border-t border-white/[0.08] pt-8"
                  >
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => {
                        setCurrentPage((p) => Math.max(1, p - 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex h-10 items-center rounded-lg border border-white/10 bg-[#131317] px-4 text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => {
                            setCurrentPage(page);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          aria-current={currentPage === page ? 'page' : undefined}
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-lg font-mono text-sm font-semibold transition-colors tabular-nums cursor-pointer ${
                            currentPage === page
                              ? 'bg-[#F2B705] text-[#09090B]'
                              : 'border border-white/10 bg-[#131317] text-zinc-300 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {page}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() => {
                        setCurrentPage((p) => Math.min(totalPages, p + 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex h-10 items-center rounded-lg border border-white/10 bg-[#131317] px-4 text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            )}
          </section>
        </main>
      )}

      {/* Clean Minimal Footer */}
      <footer className="border-t border-white/[0.08] bg-[#0B0B0E]">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <span className="font-display text-sm font-semibold text-zinc-200">
              CineHub <span className="text-[#F2B705]">4K</span>
            </span>
            <span className="mx-2 text-zinc-700">·</span>
            <span>Curated Open-Cinema & Independent Release Directory</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            {(['Bollywood', 'Hollywood', 'South Cinema', 'Web Series'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectNavTab(cat)}
                  className="text-zinc-400 transition-colors hover:text-white cursor-pointer"
                >
                  {cat}
                </button>
              )
            )}
            <button
              type="button"
              onClick={handleOpenAdmin}
              className="font-medium text-[#F2B705] transition-colors hover:text-[#eab308] cursor-pointer"
            >
              Admin Panel
            </button>
          </div>
        </div>
      </footer>

      {/* Watchlist & Offline Queue Drawer */}
      <WatchlistDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        watchlistItems={watchlistItems}
        queueItems={offlineQueue}
        onSelectTitle={(item) => {
          setViewMode('browse');
          setSelectedTitleId(item.id);
        }}
        onRemoveWatchlist={handleToggleWatchlist}
        onToggleQueuePause={(editionId) =>
          setOfflineQueue((prev) =>
            prev.map((entry) =>
              entry.editionId === editionId
                ? { ...entry, paused: !entry.paused }
                : entry
            )
          )
        }
        onRemoveQueueItem={(editionId) =>
          setOfflineQueue((prev) =>
            prev.filter((entry) => entry.editionId !== editionId)
          )
        }
      />

      {/* Quick Download Options Modal */}
      {downloadTarget && (
        <DownloadOptionsModal
          item={downloadTarget}
          queuedEditionIds={queuedEditionIds}
          onClose={() => setDownloadTarget(null)}
          onQueueEdition={handleQueueEdition}
          onPlayPreview={(item, quality) => setPreviewTarget({ item, quality })}
          onOpenDetails={(item) => setSelectedTitleId(item.id)}
          onOpenQueueDrawer={() => setDrawerOpen(true)}
        />
      )}

      {/* Interactive 4K Preview Player */}
      {previewTarget && (
        <PreviewPlayerModal
          item={previewTarget.item}
          initialQuality={previewTarget.quality}
          onClose={() => setPreviewTarget(null)}
        />
      )}

      {/* Non-intrusive Action Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 rounded-lg border border-white/15 bg-[#18181D] px-4 py-3 text-xs font-medium text-zinc-100 shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
