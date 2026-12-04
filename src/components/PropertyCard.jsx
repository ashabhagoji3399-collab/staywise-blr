import { Link } from 'react-router-dom';
import {
  AirVent,
  ArrowUpRight,
  Heart,
  ImageOff,
  MapPin,
  Shirt,
  Utensils,
  Wifi,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FALLBACK_PROPERTY_IMAGE, formatINR } from '../lib/formatters';

const GENDER_BADGE_STYLES = {
  Female: 'bg-rose-50 text-rose-800 border-rose-200',
  Male: 'bg-sky-50 text-sky-900 border-sky-200',
  'Co-living': 'bg-[#E4EFE9] text-[#143628] border-[#C5DDD0]',
};

export default function PropertyCard({ property, highlighted = false, onSelect }) {
  const { favorites, toggleFavorite } = useApp();
  const isSaved = favorites.includes(property.id);
  // Only genuine photos count — the inline SVG placeholder is NOT a photo.
  const realImages = (property.images || []).filter(
    (img) => img && !img.startsWith('data:image/svg')
  );
  const coverImage = realImages[0] || null;

  const amenityPills = [
    { enabled: property.facilities?.food, label: 'Meals', Icon: Utensils },
    { enabled: property.facilities?.wifi, label: 'Wi-Fi', Icon: Wifi },
    { enabled: property.facilities?.laundry, label: 'Laundry', Icon: Shirt },
    { enabled: property.facilities?.ac, label: 'AC', Icon: AirVent },
  ].filter((a) => a.enabled);

  return (
    <article
      onClick={onSelect}
      className={`group flex flex-col rounded-3xl border bg-white overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${
        highlighted
          ? 'border-[#D97706] ring-2 ring-[#D97706]/40'
          : 'border-[#E8DFCE]'
      }`}
    >
      {/* Image Header */}
      <div className="relative aspect-[16/10] overflow-hidden bg-[#F3EDE0]">
        <Link to={`/property/${property.id}`} className="block w-full h-full">
          {coverImage ? (
            <img
              src={coverImage}
              alt={property.title}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
              }}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#8A9A90]">
              <ImageOff className="w-8 h-8" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Photos not available
              </span>
            </div>
          )}
        </Link>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 pointer-events-none">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border backdrop-blur-sm ${
              GENDER_BADGE_STYLES[property.genderPreference] ||
              'bg-white/90 text-[#143628] border-[#E8DFCE]'
            }`}
          >
            {property.genderPreference}
          </span>
          {property.isDemo && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#143628]/90 text-[#FAF7F0] backdrop-blur-sm">
              Local Listing
            </span>
          )}
          {property.verificationStatus === 'unverified' && !property.isDemo && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100/95 text-amber-900 border border-amber-300 backdrop-blur-sm">
              Verify Before Booking
            </span>
          )}
        </div>

        {/* Favourite Heart */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(property.id);
          }}
          aria-label={isSaved ? 'Remove from favourites' : 'Save to favourites'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition-all cursor-pointer ${
            isSaved
              ? 'bg-[#143628] border-[#143628] text-white scale-105 shadow-md'
              : 'bg-white/90 border-white/60 text-[#143628] hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {!property.available && (
          <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-amber-950/85 text-amber-100 text-[11px] font-semibold">
            Currently Full
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#2D6A4F] font-semibold">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              {property.locality}, Bengaluru
            </span>
            {property.featured && (
              <span className="shrink-0 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FAF7F0] border border-[#E8DFCE] text-[#143628]">
                Featured
              </span>
            )}
          </div>

          <Link to={`/property/${property.id}`} className="block group-hover:text-[#2D6A4F] transition-colors">
            <h3 className="font-display text-lg font-semibold text-[#15221B] leading-snug line-clamp-1">
              {property.title}
            </h3>
          </Link>

          <p className="text-xs text-[#55675D] line-clamp-2 leading-relaxed">
            {property.landmark || property.address}
          </p>

          {/* Occupancy Pills */}
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {(property.occupancies || []).map((occ) => (
              <span
                key={occ}
                className="px-2 py-0.5 rounded-md bg-[#FAF7F0] border border-[#E8DFCE] text-[11px] font-medium text-[#2B3D33]"
              >
                {occ}
              </span>
            ))}
          </div>

          {/* Core Amenity Icons */}
          {amenityPills.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs text-[#3C4F44]">
              {amenityPills.map(({ label, Icon }) => (
                <span key={label} className="inline-flex items-center gap-1">
                  <Icon className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer Price & CTA */}
        <div className="pt-3.5 border-t border-[#F3EDE0] flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#627369] font-medium">
              Starting from
            </p>
            <p className="text-xl font-bold text-[#143628] tabular-nums">
              {property.monthlyRent ? formatINR(property.monthlyRent) : 'On request'}
              <span className="text-xs font-normal text-[#627369]">/mo</span>
            </p>
          </div>

          <Link
            to={`/property/${property.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#143628] px-4 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1E4D38] transition-colors"
          >
            View Details
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
