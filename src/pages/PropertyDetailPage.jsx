import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  ExternalLink,
  Heart,
  ImageOff,
  Info,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Share2,
  Flag,
  ShieldCheck,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FACILITY_KEYS } from '../data/localities';
import { FALLBACK_PROPERTY_IMAGE, formatINR, formatRelativeDate } from '../lib/formatters';
import { buildDirectionsUrl } from '../lib/maps';
import { getPropertyCoordinates } from '../lib/geo';
import { fetchPropertyById, submitReport } from '../services/dataService';
import EnquiryForm from '../components/EnquiryForm';
import PropertyMap from '../components/PropertyMap';

export default function PropertyDetailPage() {
  const { id } = useParams();
  const { properties, favorites, toggleFavorite, addToast } = useApp();

  const [property, setProperty] = useState(() =>
    properties.find((p) => p.id === id) || null
  );
  const [loading, setLoading] = useState(!property);
  const [error, setError] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('incorrect');
  const [reportDetails, setReportDetails] = useState('');
  const [reportEmail, setReportEmail] = useState('');
  const [reportSending, setReportSending] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    let active = true;
    const cached = properties.find((p) => p.id === id);
    if (cached) {
      setProperty(cached);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    fetchPropertyById(id)
      .then((res) => {
        if (!active) return;
        setProperty(res);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load property details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, properties]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse space-y-6">
        <div className="h-5 w-40 bg-[#E8DFCE] rounded-full" />
        <div className="h-96 bg-[#E8DFCE] rounded-3xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-64 bg-white rounded-3xl border border-[#E8DFCE]" />
          <div className="h-80 bg-white rounded-3xl border border-[#E8DFCE]" />
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#143628]">
          {error ? 'Unable to Load Property' : 'PG Listing Not Found'}
        </h1>
        <p className="text-sm text-[#55675D]">
          {error || 'This listing may have been removed by the owner or the link is outdated.'}
        </p>
        <Link
          to="/listings"
          className="inline-flex items-center gap-2 rounded-full bg-[#143628] px-6 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All PGs
        </Link>
      </div>
    );
  }

  // Genuine photos only — the inline SVG placeholder is not a photo.
  const images = (property.images || []).filter(
    (img) => img && !img.startsWith('data:image/svg')
  );
  const hasPhotos = images.length > 0;
  const activeImage = hasPhotos ? images[activeImageIndex] || images[0] : null;
  const isSaved = favorites.includes(property.id);
  const propertyCoords = getPropertyCoordinates(property);

  const phoneDigits = (property.ownerPhone || '').replace(/\D/g, '');
  const whatsappNumber =
    phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;
  const whatsappUrl =
    whatsappNumber.length >= 12
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
          `Hi, I'm interested in "${property.title}" (${property.locality}) listed on StayWise BLR. Is a bed available?`
        )}`
      : null;

  const handleShare = async () => {
    const shareData = {
      title: `${property.title} — StayWise BLR`,
      text: `${property.title} in ${property.locality}, Bengaluru — ${property.monthlyRent ? formatINR(property.monthlyRent) + '/mo' : 'Rent on request'} on StayWise BLR`,
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
        addToast('Link copied to clipboard.', 'info');
      }
    } catch {
      // user cancelled share
    }
  };

  const handleReport = async () => {
    setReportSending(true);
    try {
      await submitReport({
        propertyId: property.id,
        propertyTitle: property.title,
        reason: reportReason,
        details: reportDetails,
        reporterEmail: reportEmail,
      });
      addToast('Report submitted. Our team will review this listing.', 'success');
      setShowReport(false);
      setReportDetails('');
      setReportEmail('');
    } catch (err) {
      addToast(err?.message || 'Could not submit report. Please try again.', 'error');
    } finally {
      setReportSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 animate-fade-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/listings"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#143628] hover:text-[#2D6A4F]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Bengaluru Listings
        </Link>

        <button
          type="button"
          onClick={() => toggleFavorite(property.id)}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#143628] border-[#143628] text-white'
              : 'bg-white border-[#E8DFCE] text-[#143628] hover:bg-[#F3EDE0]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          {isSaved ? 'Saved in Favourites' : 'Save to Favourites'}
        </button>
      </div>

      {/* Demo Data Notice */}
      {property.isDemo && (
        <div className="rounded-2xl bg-[#E4EFE9] border border-[#C5DDD0] px-4 py-3 flex items-start gap-3 text-xs text-[#143628]">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#2D6A4F]" />
          <p>
            <strong>Locally Submitted Listing:</strong> This property was submitted through the StayWise BLR owner form and is stored locally on this device. Owner details and availability have not been independently verified.
          </p>
        </div>
      )}

      {/* Unverified partner-listing notice */}
      {property.verificationStatus === 'unverified' && !property.isDemo && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-3 text-xs text-amber-900">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <p>
            <strong>Unverified partner listing:</strong> This is a real PG operator
            advertised in {property.locality}, but rent, exact address and
            availability are indicative only. Please confirm all details directly
            with {property.ownerName}
            {property.websiteUrl && (
              <>
                {' '}via{' '}
                <a
                  href={property.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2"
                >
                  their website
                </a>
              </>
            )}{' '}
            or through the enquiry form before paying anything.
            {property.sourceUrl && (
              <>
                {' '}
                <a
                  href={property.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2"
                >
                  Source
                </a>
              </>
            )}
          </p>
        </div>
      )}

      {/* Image Gallery */}
      {hasPhotos ? (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-9 rounded-3xl overflow-hidden border border-[#E8DFCE] bg-[#F3EDE0] aspect-[16/9]">
          <img
            src={activeImage}
            alt={property.title}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
            }}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-3 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto">
          {images.map((img, idx) => (
            <button
              key={`${img.slice(0, 24)}-${idx}`}
              type="button"
              onClick={() => setActiveImageIndex(idx)}
              className={`relative shrink-0 w-28 sm:w-36 lg:w-full aspect-[16/10] rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                activeImageIndex === idx
                  ? 'border-[#143628] ring-2 ring-[#143628]/20'
                  : 'border-[#E8DFCE] opacity-80 hover:opacity-100'
              }`}
            >
              <img
                src={img}
                alt={`${property.title} view ${idx + 1}`}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                }}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-[#D8CBB4] bg-[#FAF7F0] aspect-[21/9] flex flex-col items-center justify-center gap-3 text-[#8A9A90]">
          <ImageOff className="w-10 h-10" />
          <div className="text-center">
            <p className="font-semibold text-sm text-[#55675D]">Photos not available</p>
            <p className="text-xs mt-1 max-w-sm">
              This listing has no published photographs yet. Check the source
              listing or contact the PG directly for photos before visiting.
            </p>
          </div>
        </div>
      )}

      {/* Main Content + Enquiry Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-8">
          <div className="rounded-3xl border border-[#E8DFCE] bg-white p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#143628] text-white text-xs font-semibold">
                {property.genderPreference}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  property.available
                    ? 'bg-[#E4EFE9] text-[#143628]'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {property.verificationStatus === 'unverified' && !property.isDemo
                  ? 'Listing Active — Confirm Availability'
                  : property.available
                    ? 'Beds Available'
                    : 'Currently Full'}
              </span>
              {property.isDemo && (
                <span className="px-3 py-1 rounded-full bg-[#FAF7F0] border border-[#E8DFCE] text-xs font-semibold text-[#55675D]">
                  Local Listing
                </span>
              )}
            </div>

            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143628]">
                {property.title}
              </h1>
              <p className="mt-2 inline-flex items-start gap-2 text-sm text-[#45584D]">
                <MapPin className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-0.5" />
                <span>{property.address}</span>
              </p>
              {property.landmark && (
                <p className="mt-1 text-xs font-medium text-[#2D6A4F] pl-6">
                  Landmark: {property.landmark}
                </p>
              )}
            </div>

            {/* Pricing Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 rounded-2xl bg-[#FAF7F0] border border-[#E8DFCE] p-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#627369]">
                  Monthly Rent
                </p>
                <p className="text-2xl font-bold text-[#143628] tabular-nums mt-0.5">
                  {property.monthlyRent ? formatINR(property.monthlyRent) : 'On request'}
                  <span className="text-xs font-normal text-[#627369]">/mo</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#627369]">
                  Security Deposit
                </p>
                <p className="text-xl font-bold text-[#15221B] tabular-nums mt-0.5">
                  {property.securityDeposit ? formatINR(property.securityDeposit) : 'Contact to confirm'}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#627369]">
                  Notice Period
                </p>
                <p className="text-lg font-semibold text-[#15221B] mt-0.5 inline-flex items-center gap-1.5">
                  <CalendarClock className="w-4 h-4 text-[#2D6A4F]" />
                  {property.noticePeriodDays ? `${property.noticePeriodDays} days` : 'Contact to confirm'}
                </p>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#143628]">
                About this Property
              </h2>
              <p className="text-sm text-[#3C4F44] leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>

            {/* Occupancy Options */}
            <div className="space-y-2.5">
              <h3 className="font-display text-lg font-semibold text-[#143628]">
                Room Occupancy Options
              </h3>
              <div className="flex flex-wrap gap-2">
                {(property.occupancies || []).map((occ) => (
                  <span
                    key={occ}
                    className="px-4 py-2 rounded-xl bg-[#FAF7F0] border border-[#E8DFCE] text-sm font-semibold text-[#143628]"
                  >
                    {occ} Sharing
                  </span>
                ))}
              </div>
            </div>

            {/* Meal Info */}
            {property.mealDetails && (
              <div className="rounded-2xl bg-[#F2F7F4] border border-[#C5DDD0] p-4 flex items-start gap-3">
                <Utensils className="w-5 h-5 text-[#2D6A4F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#143628]">
                    Meals &amp; Kitchen
                  </p>
                  <p className="text-sm text-[#2B3D33] mt-0.5">{property.mealDetails}</p>
                </div>
              </div>
            )}

            {/* Facilities Grid */}
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#143628]">
                Facilities &amp; Amenities
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FACILITY_KEYS.map(({ key, label }) => {
                  const enabled = Boolean(property.facilities?.[key]);
                  return (
                    <div
                      key={key}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                        enabled
                          ? 'bg-white border-[#C5DDD0] text-[#143628] font-medium'
                          : 'bg-[#FAF7F0]/50 border-[#E8DFCE] text-[#8B9A91]'
                      }`}
                    >
                      <span>{label}</span>
                      {enabled ? (
                        <span className="w-6 h-6 rounded-full bg-[#E4EFE9] text-[#143628] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-[#F3EDE0] text-[#8B9A91] flex items-center justify-center">
                          <X className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="text-xs text-[#627369] pt-2">
              Listed on {formatRelativeDate(property.createdAt)} · Locality: {property.locality}, Bengaluru
              {property.googleRating && (
                <span className="ml-2 font-semibold text-[#2D6A4F]">
                  ★ {property.googleRating} ({property.googleReviewCount ?? 0} Google reviews)
                </span>
              )}
              {property.rentDetails && (
                <span className="block mt-1 text-[#3C4F44]">{property.rentDetails}</span>
              )}
            </p>
          </div>

          {/* Move-in Cost Calculator */}
          <MoveInCostCalculator property={property} />
        </div>

        {/* Right Sidebar: Owner Contact & Enquiry Form */}
        <aside className="lg:col-span-5 xl:col-span-4 space-y-6 lg:sticky lg:top-24">
          {/* Owner Card */}
          <div className="rounded-3xl border border-[#E8DFCE] bg-white p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                {property.isDemo ? 'Demo Host Contact' : 'Property Host'}
              </span>
              {!property.isDemo && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#143628]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  Registered Host
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#143628] text-[#FAF7F0] flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display text-lg font-semibold text-[#143628]">
                  {property.ownerName || 'PG Owner'}
                </p>
                <p className="text-xs text-[#55675D]">
                  {property.locality} Property Manager
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#F3EDE0] text-sm">
              {property.ownerPhone && (
                <div className="flex items-center gap-2.5 text-[#2B3D33]">
                  <Phone className="w-4 h-4 text-[#2D6A4F]" />
                  <span className="tabular-nums font-medium">{property.ownerPhone}</span>
                </div>
              )}
              {property.ownerEmail && (
                <div className="flex items-center gap-2.5 text-[#2B3D33]">
                  <Mail className="w-4 h-4 text-[#2D6A4F]" />
                  <span className="truncate">{property.ownerEmail}</span>
                </div>
              )}
              {property.websiteUrl && (
                <a
                  href={property.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-[#2D6A4F] font-semibold hover:underline"
                >
                  <ExternalLink className="w-4 h-4" />
                  Visit operator website
                </a>
              )}
              {property.sourceUrl && (
                <a
                  href={property.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-[#627369] hover:text-[#143628] hover:underline text-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  View source listing
                </a>
              )}
            </div>

            {/* Contact & Share actions */}
            <div className="flex flex-wrap gap-2 pt-1">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-white hover:brightness-95 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 rounded-full border border-[#E8DFCE] bg-white px-4 py-2 text-xs font-semibold text-[#143628] hover:bg-[#F3EDE0] transition cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                {shared ? 'Copied!' : 'Share'}
              </button>
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 transition cursor-pointer"
              >
                <Flag className="w-4 h-4" />
                Report
              </button>
            </div>

            {/* Report form */}
            {showReport && (
              <div className="rounded-2xl border border-red-200 bg-red-50/50 p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-red-800">
                  Report this listing
                </p>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3 py-2 text-sm text-[#143628]"
                >
                  <option value="incorrect">Incorrect information</option>
                  <option value="fake">Suspected fake listing</option>
                  <option value="unavailable">PG no longer available</option>
                  <option value="photos">Photos don't match the PG</option>
                  <option value="other">Other</option>
                </select>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  rows={3}
                  placeholder="Tell us what's wrong (optional)"
                  className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3 py-2 text-sm text-[#143628]"
                />
                <input
                  type="email"
                  value={reportEmail}
                  onChange={(e) => setReportEmail(e.target.value)}
                  placeholder="Your email (optional)"
                  className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3 py-2 text-sm text-[#143628]"
                />
                <button
                  type="button"
                  onClick={handleReport}
                  disabled={reportSending}
                  className="w-full rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50 transition cursor-pointer"
                >
                  {reportSending ? 'Submitting…' : 'Submit Report'}
                </button>
              </div>
            )}
          </div>

          {/* Enquiry Form Card */}
          <div className="rounded-3xl border border-[#E8DFCE] bg-white p-6 space-y-4 shadow-sm">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#143628]">
                Enquire or Schedule a Visit
              </h2>
              <p className="text-xs text-[#55675D] mt-1">
                Send your move-in timeline directly to the host.
              </p>
            </div>
            <EnquiryForm property={property} />
          </div>
        </aside>
      </div>

      {/* Location & Map */}
      <section className="rounded-3xl border border-[#E8DFCE] bg-white p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#143628] inline-flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#2D6A4F]" />
              Location &amp; Directions
            </h2>
            <p className="text-xs text-[#55675D] mt-1">
              {property.locality}, Bengaluru{property.landmark ? ` · ${property.landmark}` : ''}
            </p>
          </div>
          <a
            href={buildDirectionsUrl(property)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#143628] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1E4D38] transition-colors"
          >
            <Navigation className="w-4 h-4" />
            Get Directions
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {propertyCoords ? (
          <>
            <PropertyMap properties={[property]} heightClass="h-[300px] sm:h-[360px]" />
            <p className="text-[11px] text-[#627369]">
              {property.coordinatesNote ||
                'Pin shows the approximate locality location. Exact address is shared by the host after booking confirmation.'}
            </p>
          </>
        ) : (
          <div className="rounded-2xl bg-[#FAF7F0] border border-[#E8DFCE] p-6 text-center space-y-2">
            <MapPin className="w-6 h-6 text-[#2D6A4F] mx-auto" />
            <p className="text-sm text-[#3C4F44]">
              Exact coordinates aren't available for this listing. Use the address above
              or the directions button to navigate via Google Maps.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

function MoveInCostCalculator({ property }) {
  const [rent, setRent] = useState(property.monthlyRent || 10000);
  const [deposit, setDeposit] = useState(property.securityDeposit || 0);
  const [months, setMonths] = useState(1);
  const [food, setFood] = useState(0);
  const [misc, setMisc] = useState(0);

  const total = rent * months + deposit + food * months + misc;

  const fields = [
    { label: 'Monthly rent (₹)', value: rent, set: setRent, step: 500 },
    { label: 'Security deposit (₹)', value: deposit, set: setDeposit, step: 500 },
    { label: 'Months staying', value: months, set: setMonths, step: 1 },
    { label: 'Food per month (₹, 0 = not included)', value: food, set: setFood, step: 500 },
    { label: 'One-time costs — brokerage, furniture (₹)', value: misc, set: setMisc, step: 500 },
  ];

  return (
    <div className="rounded-3xl border border-[#E8DFCE] bg-white p-6 space-y-4">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#143628]">
          Move-in Cost Calculator
        </h2>
        <p className="text-xs text-[#55675D] mt-1">
          Estimate your total upfront and monthly cost for this PG.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {fields.map((f) => (
          <label key={f.label} className="block">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#627369]">
              {f.label}
            </span>
            <input
              type="number"
              min="0"
              step={f.step}
              value={f.value}
              onChange={(e) => f.set(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0] px-3 py-2 text-sm font-semibold text-[#143628] tabular-nums"
            />
          </label>
        ))}
      </div>
      <div className="rounded-2xl bg-[#143628] text-[#FAF7F0] p-4 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-[#C5DDD0]">
          Estimated total ({months} mo{months > 1 ? 's' : ''})
        </span>
        <span className="text-2xl font-bold tabular-nums">{formatINR(total)}</span>
      </div>
      <p className="text-[11px] text-[#627369]">
        Indicative estimate only — confirm actual rent, deposit and any
        brokerage/maintenance charges with the PG before paying.
      </p>
    </div>
  );
}
