import { useEffect, useRef } from 'react';
import { Search, Shield, SlidersHorizontal, X } from 'lucide-react';

export type QuickFilter =
  | 'All'
  | '4K UHD'
  | '1080p HDR'
  | 'Dual Audio'
  | 'Hindi'
  | 'English'
  | 'Tamil / Telugu'
  | '2026';

export type SortOption = 'latest' | 'rating' | 'year' | 'title';

interface DirectoryControlsProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  quickFilter: QuickFilter;
  onQuickFilterChange: (filter: QuickFilter) => void;
  selectedGenre: string;
  onGenreChange: (genre: string) => void;
  availableGenres: string[];
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  totalResults: number;
  activeCategoryLabel: string;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  onOpenAdmin: () => void;
}

const QUICK_FILTERS: QuickFilter[] = [
  'All',
  '4K UHD',
  '1080p HDR',
  'Dual Audio',
  'Hindi',
  'English',
  'Tamil / Telugu',
  '2026',
];

export function DirectoryControls({
  searchQuery,
  onSearchChange,
  quickFilter,
  onQuickFilterChange,
  selectedGenre,
  onGenreChange,
  availableGenres,
  sortBy,
  onSortChange,
  totalResults,
  activeCategoryLabel,
  onResetFilters,
  hasActiveFilters,
  onOpenAdmin,
}: DirectoryControlsProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <section
      aria-label="Catalog search and filters"
      className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-xl border border-white/[0.08] bg-[#131317] p-4 sm:p-5">
        {/* Top Row: Search Bar + Genre + Sort + Admin Panel */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search movies, series, cast, director, Dual Audio, 4K..."
              aria-label="Search cinema catalog"
              className="h-11 w-full rounded-lg border border-white/10 bg-[#09090B] pr-16 pl-10 text-sm text-white placeholder:text-zinc-500 transition-colors focus:border-[#F2B705] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search query"
                className="absolute top-1/2 right-2.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] text-zinc-400 sm:inline">
                /
              </kbd>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
            <div className="flex flex-1 items-center gap-2 sm:flex-none">
              <SlidersHorizontal
                className="h-4 w-4 shrink-0 text-zinc-400"
                aria-hidden="true"
              />
              <label htmlFor="genre-select" className="sr-only">
                Filter by genre
              </label>
              <select
                id="genre-select"
                value={selectedGenre}
                onChange={(e) => onGenreChange(e.target.value)}
                className="h-11 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-zinc-200 focus:border-[#F2B705] focus:outline-none sm:w-38 cursor-pointer"
              >
                <option value="All">All Genres</option>
                {availableGenres.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 sm:flex-none">
              <label htmlFor="sort-select" className="sr-only">
                Sort releases
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                className="h-11 w-full rounded-lg border border-white/10 bg-[#09090B] px-3 text-sm text-zinc-200 focus:border-[#F2B705] focus:outline-none sm:w-44 cursor-pointer"
              >
                <option value="latest">Latest Releases</option>
                <option value="rating">Top Rated IMDb</option>
                <option value="year">Year: Newest First</option>
                <option value="title">Title: A–Z</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/12 bg-[#09090B] px-3.5 text-sm font-medium text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-[#F2B705] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              <span>Admin Panel</span>
            </button>
          </div>
        </div>

        {/* Bottom Row: Interactive Format / Quality / Language Filter Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
          <div
            role="tablist"
            aria-label="Quick format and language filters"
            className="flex flex-wrap items-center gap-1.5"
          >
            {QUICK_FILTERS.map((filter) => {
              const active = quickFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onQuickFilterChange(filter)}
                  className={`h-9 rounded-md px-3 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705] ${
                    active
                      ? 'bg-[#F2B705] text-[#09090B] font-semibold'
                      : 'bg-[#09090B] text-zinc-300 border border-white/[0.08] hover:border-white/20 hover:text-white'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <span className="font-mono tabular-nums">
              {totalResults} {totalResults === 1 ? 'title' : 'titles'} in{' '}
              <span className="text-zinc-200">{activeCategoryLabel}</span>
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-medium text-[#F2B705] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
