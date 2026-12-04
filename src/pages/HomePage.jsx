import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building,
  CheckCircle2,
  Compass,
  HeartHandshake,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BENGALURU_LOCALITIES, GENDER_OPTIONS } from '../data/localities';
import PropertyCard from '../components/PropertyCard';
import PropertyCardSkeleton from '../components/PropertyCardSkeleton';

export default function HomePage() {
  const { properties, propertiesLoading, isFirebaseConfigured } = useApp();
  const navigate = useNavigate();

  const [locality, setLocality] = useState('');
  const [keyword, setKeyword] = useState('');
  const [gender, setGender] = useState('');

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const cleanedKeyword = keyword.trim().replace(/\s+/g, ' ');
    if (locality) params.set('locality', locality);
    if (cleanedKeyword) params.set('q', cleanedKeyword);
    if (gender) params.set('gender', gender);
    navigate(`/listings?${params.toString()}`);
  };

  const featuredProperties = useMemo(() => {
    const featured = properties.filter((p) => p.featured);
    return (featured.length > 0 ? featured : properties).slice(0, 6);
  }, [properties]);

  const localityCounts = useMemo(() => {
    const counts = {};
    for (const p of properties) {
      counts[p.locality] = (counts[p.locality] || 0) + 1;
    }
    return counts;
  }, [properties]);

  const popularLocalities = BENGALURU_LOCALITIES.slice(0, 8);

  return (
    <div className="space-y-20">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#E8DFCE] bg-gradient-to-b from-[#FAF7F0] via-[#F5EFE2] to-[#FAF7F0]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#2D6A4F]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-[#143628]/8 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-24">
          <div className="max-w-3xl mx-auto text-center space-y-6 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white border border-[#E8DFCE] px-4 py-1.5 text-xs font-semibold text-[#143628] shadow-xs">
              <Compass className="w-3.5 h-3.5 text-[#2D6A4F]" />
              Bengaluru PG &amp; Hostel Discovery Marketplace
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#143628] leading-[1.1]">
              Find a thoughtful PG stay across{' '}
              <span className="italic text-[#2D6A4F]">Namma Bengaluru</span>
            </h1>

            <p className="text-base sm:text-lg text-[#45584D] max-w-2xl mx-auto leading-relaxed">
              Compare monthly rents, meal plans, high-speed Wi-Fi, AC rooms, and commute proximity across Koramangala, Indiranagar, HSR, Whitefield, and beyond.
            </p>
          </div>

          {/* Search Bar Card */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-10 max-w-4xl mx-auto rounded-3xl bg-white border border-[#E8DFCE] p-3 sm:p-4 shadow-xl animate-fade-up"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              {/* Locality */}
              <div className="md:col-span-4 relative">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#627369] px-3 pt-1">
                  Bengaluru Locality
                </label>
                <div className="flex items-center px-3 pb-1">
                  <MapPin className="w-4 h-4 text-[#2D6A4F] shrink-0 mr-2" />
                  <select
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium text-[#15221B] focus:outline-none py-1.5 cursor-pointer"
                  >
                    <option value="">All Bengaluru Localities</option>
                    {BENGALURU_LOCALITIES.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="hidden md:block md:col-span-1 h-10 w-px bg-[#E8DFCE] mx-auto" />

              {/* Keyword */}
              <div className="md:col-span-4">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#627369] px-3 pt-1">
                  Landmark or PG Name
                </label>
                <div className="flex items-center px-3 pb-1">
                  <Search className="w-4 h-4 text-[#627369] shrink-0 mr-2" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="e.g. Metro, Manyata, ITPL..."
                    className="w-full bg-transparent text-sm text-[#15221B] placeholder:text-[#8B9A91] focus:outline-none py-1.5"
                  />
                </div>
              </div>

              {/* Search CTA */}
              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="w-full h-12 rounded-2xl bg-[#143628] text-[#FAF7F0] text-sm font-semibold hover:bg-[#1E4D38] transition-colors inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  Search PGs
                </button>
              </div>
            </div>

            {/* Quick Gender Pills */}
            <div className="mt-3 pt-3 border-t border-[#F3EDE0] flex flex-wrap items-center justify-between gap-3 px-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#627369]">Preference:</span>
                <button
                  type="button"
                  onClick={() => setGender('')}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    gender === ''
                      ? 'bg-[#143628] text-white'
                      : 'bg-[#FAF7F0] text-[#2B3D33] hover:bg-[#E8DFCE]'
                  }`}
                >
                  Any
                </button>
                {GENDER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setGender(opt)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      gender === opt
                        ? 'bg-[#143628] text-white'
                        : 'bg-[#FAF7F0] text-[#2B3D33] hover:bg-[#E8DFCE]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <Link
                to="/listings"
                className="text-xs font-semibold text-[#2D6A4F] hover:text-[#143628] inline-flex items-center gap-1"
              >
                Advanced filters
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </form>
        </div>
      </section>

      {/* POPULAR LOCALITIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#2D6A4F]">
              Neighbourhoods
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#143628] mt-1">
              Explore by Bengaluru Locality
            </h2>
          </div>
          <Link
            to="/listings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#143628] hover:text-[#2D6A4F]"
          >
            View all 12 neighbourhoods
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {popularLocalities.map((loc) => {
            const count = localityCounts[loc.name] || 0;
            return (
              <Link
                key={loc.name}
                to={`/listings?locality=${encodeURIComponent(loc.name)}`}
                className="group rounded-2xl border border-[#E8DFCE] bg-white p-5 hover:border-[#143628] hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D6A4F]">
                      {loc.zone} Bengaluru
                    </span>
                    <h3 className="font-display text-lg font-semibold text-[#15221B] group-hover:text-[#143628] mt-0.5">
                      {loc.name}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#FAF7F0] border border-[#E8DFCE] text-[11px] font-semibold text-[#143628] tabular-nums">
                    {count} {count === 1 ? 'stay' : 'stays'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#55675D] leading-relaxed">
                  {loc.tagline}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* FEATURED PG LISTINGS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#2D6A4F]">
                Curated Discovery
              </p>
              {!isFirebaseConfigured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E4EFE9] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#143628]">
                  <Sparkles className="w-3 h-3" />
                  Demo Data
                </span>
              )}
            </div>
            <h2 className="font-display text-3xl font-semibold text-[#143628] mt-1">
              Featured PGs &amp; Hostels
            </h2>
          </div>

          <Link
            to="/listings"
            className="inline-flex items-center gap-2 rounded-full border border-[#143628] px-5 py-2 text-xs font-semibold text-[#143628] hover:bg-[#143628] hover:text-[#FAF7F0] transition-colors self-start sm:self-auto"
          >
            Browse All Listings
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {propertiesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <PropertyCardSkeleton key={n} />
            ))}
          </div>
        ) : featuredProperties.length === 0 ? (
          <div className="rounded-3xl border border-[#E8DFCE] bg-white p-12 text-center space-y-3">
            <Building className="w-10 h-10 text-[#2D6A4F] mx-auto" />
            <h3 className="font-display text-xl font-semibold text-[#143628]">
              No PG listings published yet
            </h3>
            <p className="text-sm text-[#55675D] max-w-md mx-auto">
              Your Firestore database is connected and ready. Sign in as a PG Owner to publish the first listing.
            </p>
            <Link
              to="/owner"
              className="inline-flex items-center gap-2 rounded-full bg-[#143628] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4D38]"
            >
              Go to Owner Dashboard
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </section>

      {/* VALUE PROPS & OWNER CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#143628] text-[#FAF7F0] p-8 sm:p-12 lg:p-14 overflow-hidden relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-block rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#A7D7BE]">
                Built for Bengaluru Renters &amp; Hosts
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight">
                Transparent facilities, direct enquiries, zero guesswork.
              </h2>
              <p className="text-sm sm:text-base text-[#C8DDD2] leading-relaxed max-w-xl">
                Whether you are moving to Koramangala for a startup role, studying near Jayanagar, or managing a hostel in Whitefield, StayWise BLR connects tenants and owners cleanly.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
                  <ShieldCheck className="w-5 h-5 text-[#A7D7BE] mb-2" />
                  <h4 className="font-sans text-sm font-semibold">Clear Pricing</h4>
                  <p className="text-xs text-[#C8DDD2] mt-1">
                    Upfront monthly rent, deposit, and notice period details.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
                  <CheckCircle2 className="w-5 h-5 text-[#A7D7BE] mb-2" />
                  <h4 className="font-sans text-sm font-semibold">Amenity Filters</h4>
                  <p className="text-xs text-[#C8DDD2] mt-1">
                    Filter by meals, Wi-Fi, laundry, AC, and room occupancy.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/8 border border-white/10 p-4">
                  <HeartHandshake className="w-5 h-5 text-[#A7D7BE] mb-2" />
                  <h4 className="font-sans text-sm font-semibold">Direct Enquiries</h4>
                  <p className="text-xs text-[#C8DDD2] mt-1">
                    Request visits directly and track responses in one place.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-[#FAF7F0] text-[#15221B] p-6 sm:p-8 shadow-xl space-y-4">
                <p className="text-xs font-bold uppercase tracking-widest text-[#2D6A4F]">
                  For PG &amp; Hostel Owners
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#143628]">
                  List your Bengaluru PG in minutes
                </h3>
                <p className="text-sm text-[#45584D] leading-relaxed">
                  Publish room photos, set occupancy options, and manage tenant visit requests from a dedicated Owner Dashboard.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Link
                    to="/owner"
                    className="flex-1 text-center rounded-full bg-[#143628] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E4D38] transition-colors"
                  >
                    Open Owner Dashboard
                  </Link>
                  <Link
                    to="/register"
                    className="flex-1 text-center rounded-full border border-[#143628] px-5 py-3 text-sm font-semibold text-[#143628] hover:bg-[#F3EDE0] transition-colors"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
