import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Filter,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BENGALURU_LOCALITIES,
  GENDER_OPTIONS,
  OCCUPANCY_OPTIONS,
} from '../data/localities';
import PropertyCard from '../components/PropertyCard';
import PropertyCardSkeleton from '../components/PropertyCardSkeleton';
import PropertyMap from '../components/PropertyMap';

const DEFAULT_EXTRA_FILTERS = {
  minRent: '',
  maxRent: '',
  occupancy: '',
  food: false,
  wifi: false,
  laundry: false,
  ac: false,
  availableOnly: false,
  sort: 'featured',
};

function normalizeSearchText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Squashed form (no spaces) so queries like "jpnagar" or "electroniccity"
// still match addresses written as "J. P. Nagar" / "Electronic City".
function compactSearchText(value) {
  return normalizeSearchText(value).replace(/\s+/g, '');
}

export default function ListingsPage() {
  const { properties, propertiesLoading, propertiesError, loadProperties } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const urlLocality = searchParams.get('locality') || '';
  const urlQuery = searchParams.get('q') || '';
  const urlGender = searchParams.get('gender') || '';

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [extraFilters, setExtraFilters] = useState(DEFAULT_EXTRA_FILTERS);
  const [viewMode, setViewMode] = useState('list');
  const [highlightedId, setHighlightedId] = useState(null);

  // Sync input when URL query changes externally (e.g., clicking Navbar "Explore PGs" or Home search)
  useEffect(() => {
    setSearchInput((prev) => {
      if (normalizeSearchText(prev) === normalizeSearchText(urlQuery)) {
        return prev;
      }
      return urlQuery;
    });
  }, [urlQuery]);

  const setUrlParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next, { replace: true });
  };

  const handleSearchInputChange = (value) => {
    setSearchInput(value);
    const normalized = value.trim().replace(/\s+/g, ' ');
    setUrlParam('q', normalized);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const normalized = searchInput.trim().replace(/\s+/g, ' ');
    setSearchInput(normalized);
    setUrlParam('q', normalized);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setUrlParam('q', '');
  };

  const updateExtraFilter = (key, value) => {
    setExtraFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setSearchInput('');
    setExtraFilters(DEFAULT_EXTRA_FILTERS);
    setSearchParams({}, { replace: true });
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (normalizeSearchText(searchInput)) count++;
    if (urlLocality) count++;
    if (extraFilters.minRent || extraFilters.maxRent) count++;
    if (urlGender) count++;
    if (extraFilters.occupancy) count++;
    if (extraFilters.food) count++;
    if (extraFilters.wifi) count++;
    if (extraFilters.laundry) count++;
    if (extraFilters.ac) count++;
    if (extraFilters.availableOnly) count++;
    return count;
  }, [searchInput, urlLocality, urlGender, extraFilters]);

  const filteredProperties = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchInput);
    const queryTokens = normalizedQuery ? normalizedQuery.split(' ') : [];
    const min = extraFilters.minRent ? Number(extraFilters.minRent) : 0;
    const max = extraFilters.maxRent ? Number(extraFilters.maxRent) : Infinity;

    const matched = properties.filter((p) => {
      if (urlLocality && p.locality !== urlLocality) return false;
      if (urlGender && p.genderPreference !== urlGender) return false;
      if (
        extraFilters.occupancy &&
        !(p.occupancies || []).includes(extraFilters.occupancy)
      ) {
        return false;
      }
      // Unknown rent (null) can never satisfy a budget filter — exclude it
      // rather than pretend it matches.
      const rent = p.monthlyRent == null ? null : Number(p.monthlyRent);
      if (min > 0 || max < Infinity) {
        if (rent == null || !Number.isFinite(rent) || rent < min || rent > max) return false;
      }
      if (extraFilters.food && !p.facilities?.food) return false;
      if (extraFilters.wifi && !p.facilities?.wifi) return false;
      if (extraFilters.laundry && !p.facilities?.laundry) return false;
      if (extraFilters.ac && !p.facilities?.ac) return false;
      if (extraFilters.availableOnly && !p.available) return false;

      if (queryTokens.length > 0) {
        const haystack = normalizeSearchText(
          [
            p.title,
            p.locality,
            p.address,
            p.landmark,
            p.area,
            p.description,
          ]
            .filter(Boolean)
            .join(' ')
        );
        const compactHaystack = haystack.replace(/\s+/g, '');
        const compactQuery = normalizedQuery.replace(/\s+/g, '');
        const allTokensMatch = queryTokens.every((token) =>
          haystack.includes(token)
        );
        // Fallback: the whole query as one compact string, so spaced-out
        // spellings ("j p nagar", "electronic city phase 2") still match.
        const compactMatch =
          compactQuery.length > 0 && compactHaystack.includes(compactQuery);
        if (!allTokensMatch && !compactMatch) return false;
      }

      return true;
    });

    return [...matched].sort((a, b) => {
      switch (extraFilters.sort) {
        case 'rent-asc':
          return (a.monthlyRent ?? Infinity) - (b.monthlyRent ?? Infinity);
        case 'rent-desc':
          return (b.monthlyRent ?? -Infinity) - (a.monthlyRent ?? -Infinity);
        case 'newest':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'featured':
        default:
          return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      }
    });
  }, [properties, searchInput, urlLocality, urlGender, extraFilters]);

  const FilterPanelContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-[#143628] flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#2D6A4F]" />
          Filters
        </h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F] hover:text-[#143628] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Locality */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#55675D] mb-2">
          Bengaluru Locality
        </label>
        <select
          value={urlLocality}
          onChange={(e) => setUrlParam('locality', e.target.value)}
          className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/70 px-3 py-2.5 text-sm text-[#15221B] focus:outline-none focus:border-[#143628]"
        >
          <option value="">All Localities</option>
          {BENGALURU_LOCALITIES.map((loc) => (
            <option key={loc.name} value={loc.name}>
              {loc.name}
            </option>
          ))}
        </select>
      </div>

      {/* Monthly Rent Range */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#55675D] mb-2">
          Monthly Rent (₹)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            step="500"
            placeholder="Min ₹"
            value={extraFilters.minRent}
            onChange={(e) => updateExtraFilter('minRent', e.target.value)}
            className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/70 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#143628]"
          />
          <input
            type="number"
            min="0"
            step="500"
            placeholder="Max ₹"
            value={extraFilters.maxRent}
            onChange={(e) => updateExtraFilter('maxRent', e.target.value)}
            className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/70 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#143628]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {[
            { label: 'Under ₹10k', min: '', max: '10000' },
            { label: '₹10k – ₹15k', min: '10000', max: '15000' },
            { label: '₹15k+', min: '15000', max: '' },
          ].map((preset) => {
            const active =
              extraFilters.minRent === preset.min &&
              extraFilters.maxRent === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setExtraFilters((prev) => ({
                    ...prev,
                    minRent: preset.min,
                    maxRent: preset.max,
                  }));
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#143628] text-white border-[#143628]'
                    : 'bg-white text-[#2B3D33] border-[#E8DFCE] hover:bg-[#F3EDE0]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Gender Preference */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#55675D] mb-2">
          Gender Preference
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setUrlParam('gender', '')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              urlGender === ''
                ? 'bg-[#143628] text-white border-[#143628]'
                : 'bg-white text-[#2B3D33] border-[#E8DFCE] hover:bg-[#F3EDE0]'
            }`}
          >
            All
          </button>
          {GENDER_OPTIONS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setUrlParam('gender', g)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                urlGender === g
                  ? 'bg-[#143628] text-white border-[#143628]'
                  : 'bg-white text-[#2B3D33] border-[#E8DFCE] hover:bg-[#F3EDE0]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Occupancy */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#55675D] mb-2">
          Occupancy Type
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateExtraFilter('occupancy', '')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              extraFilters.occupancy === ''
                ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                : 'bg-white text-[#2B3D33] border-[#E8DFCE] hover:bg-[#F3EDE0]'
            }`}
          >
            Any
          </button>
          {OCCUPANCY_OPTIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => updateExtraFilter('occupancy', occ)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                extraFilters.occupancy === occ
                  ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                  : 'bg-white text-[#2B3D33] border-[#E8DFCE] hover:bg-[#F3EDE0]'
              }`}
            >
              {occ}
            </button>
          ))}
        </div>
      </div>

      {/* Key Facilities */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#55675D] mb-2">
          Must-Have Facilities
        </label>
        <div className="space-y-2">
          {[
            { key: 'food', label: 'Food / Homely Meals' },
            { key: 'wifi', label: 'High-Speed Wi-Fi' },
            { key: 'laundry', label: 'Laundry Service' },
            { key: 'ac', label: 'Air Conditioning (AC)' },
            { key: 'availableOnly', label: 'Available Beds Only' },
          ].map(({ key, label }) => (
            <label
              key={key}
              className="flex items-center justify-between rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/50 px-3 py-2 text-xs font-medium text-[#15221B] cursor-pointer hover:bg-[#F3EDE0]/60"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(extraFilters[key])}
                onChange={(e) => updateExtraFilter(key, e.target.checked)}
                className="accent-[#143628] w-4 h-4"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-8 border-b border-[#E8DFCE]">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#2D6A4F]">
            StayWise BLR Directory
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143628] mt-1">
            {urlLocality ? `PGs & Hostels in ${urlLocality}` : 'All Bengaluru PGs & Hostels'}
          </h1>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <div className="relative flex-1 sm:w-64 min-w-[210px]">
              <Search className="w-4 h-4 text-[#627369] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                placeholder="Search by name or landmark"
                aria-label="Search by property name, locality, landmark, or area"
                className="w-full rounded-full border border-[#E8DFCE] bg-white pl-10 pr-8 py-2 text-sm text-[#15221B] focus:outline-none focus:border-[#143628]"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#627369] hover:text-[#143628] hover:bg-[#F3EDE0] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#143628] px-4 py-2 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1E4D38] transition-colors cursor-pointer shrink-0"
            >
              Search
            </button>
          </form>

          <select
            value={extraFilters.sort}
            onChange={(e) => updateExtraFilter('sort', e.target.value)}
            aria-label="Sort properties"
            className="rounded-full border border-[#E8DFCE] bg-white px-4 py-2 text-sm font-medium text-[#143628] focus:outline-none focus:border-[#143628]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="rent-asc">Rent: Low to High</option>
            <option value="rent-desc">Rent: High to Low</option>
            <option value="newest">Newest Listed</option>
          </select>

          {/* List / Map view toggle */}
          <div className="inline-flex rounded-full border border-[#E8DFCE] bg-white p-1" role="tablist" aria-label="View mode">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#143628] text-[#FAF7F0]'
                  : 'text-[#3C4F44] hover:bg-[#F3EDE0]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'map'}
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-[#143628] text-[#FAF7F0]'
                  : 'text-[#3C4F44] hover:bg-[#F3EDE0]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              Map
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-full bg-[#143628] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3 rounded-3xl border border-[#E8DFCE] bg-white p-6 sticky top-24 shadow-xs">
          {FilterPanelContent}
        </aside>

        {/* Results Column */}
        <div className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#45584D]">
            <p>
              Showing <strong className="text-[#143628] tabular-nums">{filteredProperties.length}</strong>{' '}
              {filteredProperties.length === 1 ? 'property' : 'properties'}
              {urlLocality ? ` in ${urlLocality}` : ' across Bengaluru'}
              {normalizeSearchText(searchInput)
                ? ` matching "${searchInput.trim().replace(/\s+/g, ' ')}"`
                : ''}
            </p>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#2D6A4F] hover:text-[#143628] underline underline-offset-2 cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          {propertiesError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-red-900">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                <p className="text-sm font-medium">{propertiesError}</p>
              </div>
              <button
                type="button"
                onClick={loadProperties}
                className="rounded-full bg-red-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {propertiesLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <PropertyCardSkeleton key={n} />
              ))}
            </div>
          ) : filteredProperties.length === 0 ? (
            <div className="rounded-3xl border border-[#E8DFCE] bg-white p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#FAF7F0] border border-[#E8DFCE] mx-auto flex items-center justify-center">
                <Search className="w-5 h-5 text-[#2D6A4F]" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#143628]">
                No listings found
              </h3>
              <p className="text-sm text-[#55675D] max-w-md mx-auto">
                No PG or hostel listings matched your current search or filters. Try another property name, Bengaluru locality, landmark, or clear your filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 rounded-full bg-[#143628] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4D38] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Clear All Filters
              </button>
            </div>
          ) : viewMode === 'map' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 lg:sticky lg:top-24">
                <PropertyMap
                  properties={filteredProperties}
                  highlightedId={highlightedId}
                  onMarkerClick={setHighlightedId}
                  heightClass="h-[420px] lg:h-[560px]"
                />
                <p className="mt-2 text-[11px] text-[#627369]">
                  Pins show approximate locality locations. Tap a pin for quick
                  details, or click a listing to highlight its pin.
                </p>
              </div>
              <div className="lg:col-span-5 space-y-4 max-h-[75vh] overflow-y-auto pr-1">
                {filteredProperties.map((property) => (
                  <div
                    key={property.id}
                    onClick={() => setHighlightedId(property.id)}
                    className="cursor-pointer"
                  >
                    <PropertyCard
                      property={property}
                      highlighted={highlightedId === property.id}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-sm bg-white h-full overflow-y-auto p-6 space-y-6 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DFCE]">
              <span className="font-display text-lg font-semibold text-[#143628]">
                Refine Search
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 rounded-full hover:bg-[#F3EDE0]"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanelContent}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full rounded-full bg-[#143628] py-3 text-sm font-semibold text-white cursor-pointer"
            >
              Show {filteredProperties.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
