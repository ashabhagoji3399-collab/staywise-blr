import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PropertyCard from '../components/PropertyCard';
import PropertyCardSkeleton from '../components/PropertyCardSkeleton';

export default function FavouritesPage() {
  const { properties, propertiesLoading, favorites } = useApp();

  const savedProperties = useMemo(
    () => properties.filter((p) => favorites.includes(p.id)),
    [properties, favorites]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="pb-6 border-b border-[#E8DFCE] flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#2D6A4F]">
            Shortlisted Stays
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143628] mt-1">
            Your Saved Favourites
          </h1>
        </div>
        <span className="rounded-full bg-[#E4EFE9] px-4 py-1.5 text-xs font-semibold text-[#143628] tabular-nums">
          {savedProperties.length} {savedProperties.length === 1 ? 'property' : 'properties'} saved
        </span>
      </div>

      {propertiesLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <PropertyCardSkeleton key={n} />
          ))}
        </div>
      ) : savedProperties.length === 0 ? (
        <div className="rounded-3xl border border-[#E8DFCE] bg-white p-14 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#FAF7F0] border border-[#E8DFCE] mx-auto flex items-center justify-center">
            <Heart className="w-6 h-6 text-[#2D6A4F]" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#143628]">
            No favourites saved yet
          </h2>
          <p className="text-sm text-[#55675D] max-w-md mx-auto">
            Tap the heart icon on any Bengaluru PG or hostel card to keep your top options handy for side-by-side comparison.
          </p>
          <Link
            to="/listings"
            className="inline-flex items-center gap-2 rounded-full bg-[#143628] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E4D38]"
          >
            <Search className="w-4 h-4" />
            Explore Bengaluru PGs
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedProperties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </div>
  );
}
