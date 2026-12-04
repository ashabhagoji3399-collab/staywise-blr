import { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  BENGALURU_LOCALITIES,
  FACILITY_KEYS,
  GENDER_OPTIONS,
  OCCUPANCY_OPTIONS,
} from '../data/localities';
import { FALLBACK_PROPERTY_IMAGE } from '../lib/formatters';
import { uploadPropertyImages } from '../services/dataService';

const DEFAULT_FACILITIES = {
  food: true,
  wifi: true,
  laundry: true,
  ac: false,
  powerBackup: true,
  cctv: true,
  housekeeping: true,
  parking: false,
};

export default function PropertyFormModal({
  isOpen,
  onClose,
  initialProperty,
  owner,
  onSave,
}) {
  const isEditing = Boolean(initialProperty);

  const [title, setTitle] = useState('');
  const [locality, setLocality] = useState(BENGALURU_LOCALITIES[0].name);
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [description, setDescription] = useState('');
  const [monthlyRent, setMonthlyRent] = useState('12000');
  const [securityDeposit, setSecurityDeposit] = useState('20000');
  const [noticePeriodDays, setNoticePeriodDays] = useState('30');
  const [genderPreference, setGenderPreference] = useState('Co-living');
  const [occupancies, setOccupancies] = useState(['Single', 'Double']);
  const [facilities, setFacilities] = useState(DEFAULT_FACILITIES);
  const [mealDetails, setMealDetails] = useState('');
  const [available, setAvailable] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');

  // Existing URLs + newly selected File objects
  const [existingImages, setExistingImages] = useState([]);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setPendingFiles([]);
    setImageUrlInput('');

    if (initialProperty) {
      setTitle(initialProperty.title || '');
      setLocality(initialProperty.locality || BENGALURU_LOCALITIES[0].name);
      setAddress(initialProperty.address || '');
      setLandmark(initialProperty.landmark || '');
      setDescription(initialProperty.description || '');
      setMonthlyRent(String(initialProperty.monthlyRent || 12000));
      setSecurityDeposit(String(initialProperty.securityDeposit || 0));
      setNoticePeriodDays(String(initialProperty.noticePeriodDays || 30));
      setGenderPreference(initialProperty.genderPreference || 'Co-living');
      setOccupancies(initialProperty.occupancies || ['Double']);
      setFacilities({ ...DEFAULT_FACILITIES, ...(initialProperty.facilities || {}) });
      setMealDetails(initialProperty.mealDetails || '');
      setAvailable(initialProperty.available !== false);
      setFeatured(Boolean(initialProperty.featured));
      setOwnerName(initialProperty.ownerName || owner?.name || '');
      setOwnerPhone(initialProperty.ownerPhone || owner?.phone || '');
      setExistingImages(initialProperty.images || []);
    } else {
      setTitle('');
      setLocality(BENGALURU_LOCALITIES[0].name);
      setAddress('');
      setLandmark('');
      setDescription('');
      setMonthlyRent('12000');
      setSecurityDeposit('20000');
      setNoticePeriodDays('30');
      setGenderPreference('Co-living');
      setOccupancies(['Single', 'Double']);
      setFacilities(DEFAULT_FACILITIES);
      setMealDetails('Breakfast & Dinner included');
      setAvailable(true);
      setFeatured(false);
      setOwnerName(owner?.name || '');
      setOwnerPhone(owner?.phone || '');
      setExistingImages([]);
    }
  }, [isOpen, initialProperty, owner]);

  if (!isOpen) return null;

  const toggleOccupancy = (occ) => {
    setOccupancies((prev) =>
      prev.includes(occ) ? prev.filter((item) => item !== occ) : [...prev, occ]
    );
  };

  const toggleFacility = (key) => {
    setFacilities((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    const valid = selected.filter((file) => file.type.startsWith('image/'));
    if (valid.length !== selected.length) {
      setError('Only image files (JPG, PNG, WEBP) are allowed.');
    }
    setPendingFiles((prev) => [...prev, ...valid].slice(0, 6));
    e.target.value = '';
  };

  const handleAddUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      setError('Image URL must start with http:// or https://');
      return;
    }
    setExistingImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) return setError('Property title is required.');
    if (!address.trim()) return setError('Full Bengaluru address is required.');
    if (!description.trim()) return setError('Please provide a short property description.');
    if (!Number(monthlyRent) || Number(monthlyRent) < 2000) {
      return setError('Monthly rent must be at least ₹2,000.');
    }
    if (occupancies.length === 0) {
      return setError('Select at least one occupancy option.');
    }

    setSaving(true);
    try {
      const uploadedUrls = await uploadPropertyImages(pendingFiles, owner.uid);
      const finalImages = [...existingImages, ...uploadedUrls];
      if (finalImages.length === 0) {
        finalImages.push(FALLBACK_PROPERTY_IMAGE);
      }

      await onSave({
        title,
        locality,
        address,
        landmark,
        description,
        monthlyRent: Number(monthlyRent),
        securityDeposit: Number(securityDeposit || 0),
        noticePeriodDays: Number(noticePeriodDays || 30),
        genderPreference,
        occupancies,
        facilities,
        mealDetails,
        available,
        featured,
        ownerName,
        ownerPhone,
        images: finalImages,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save PG listing.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-3xl bg-[#FAF7F0] border border-[#E8DFCE] shadow-2xl my-8 overflow-hidden animate-fade-up">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#E8DFCE]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#143628]">
              {isEditing ? 'Edit PG Listing' : 'Add New PG / Hostel Listing'}
            </h2>
            <p className="text-xs text-[#55675D]">
              Provide accurate Bengaluru locality, rent, and facility details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#F3EDE0] text-[#143628] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                PG / Hostel Name *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Emerald Canopy Co-Living"
                className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                Bengaluru Locality *
              </label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628]"
              >
                {BENGALURU_LOCALITIES.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.name} ({loc.zone})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                Full Street Address *
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Door/Plot No, Cross, Main Road, Pincode"
                className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                Nearby Landmark / Metro
              </label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. 5 min walk from Indiranagar Metro"
                className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
              Description *
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe room sizes, study/WFH friendliness, neighbourhood atmosphere, and house guidelines..."
              className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628]"
              required
            />
          </div>

          {/* Pricing & Policy */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                Monthly Rent (₹) *
              </label>
              <input
                type="number"
                min="2000"
                step="100"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#143628]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                Security Deposit (₹)
              </label>
              <input
                type="number"
                min="0"
                step="500"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(e.target.value)}
                className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#143628]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                Notice Period (Days)
              </label>
              <input
                type="number"
                min="0"
                value={noticePeriodDays}
                onChange={(e) => setNoticePeriodDays(e.target.value)}
                className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#143628]"
              />
            </div>
          </div>

          {/* Gender & Occupancies */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-2">
                Gender Preference *
              </label>
              <div className="flex flex-wrap gap-2">
                {GENDER_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenderPreference(g)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      genderPreference === g
                        ? 'bg-[#143628] text-white border-[#143628]'
                        : 'bg-white text-[#2B3D33] border-[#E8DFCE] hover:bg-[#F3EDE0]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-2">
                Available Occupancy Types *
              </label>
              <div className="flex flex-wrap gap-2">
                {OCCUPANCY_OPTIONS.map((occ) => {
                  const selected = occupancies.includes(occ);
                  return (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => toggleOccupancy(occ)}
                      className={`px-3 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                          : 'bg-white text-[#2B3D33] border-[#E8DFCE] hover:bg-[#F3EDE0]'
                      }`}
                    >
                      {occ}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Facilities */}
          <div>
            <label className="block text-xs font-semibold text-[#2B3D33] mb-2">
              Facilities &amp; Amenities
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {FACILITY_KEYS.map(({ key, label }) => (
                <label
                  key={key}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                    facilities[key]
                      ? 'bg-[#E4EFE9] border-[#2D6A4F]/40 text-[#143628]'
                      : 'bg-white border-[#E8DFCE] text-[#4C5F54]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(facilities[key])}
                    onChange={() => toggleFacility(key)}
                    className="accent-[#143628]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                Meal Plan / Kitchen Details
              </label>
              <input
                type="text"
                value={mealDetails}
                onChange={(e) => setMealDetails(e.target.value)}
                placeholder="e.g. Breakfast & Dinner included, common fridge"
                className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                  Contact Name
                </label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                  Contact Phone
                </label>
                <input
                  type="tel"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="w-full rounded-xl border border-[#E8DFCE] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628]"
                />
              </div>
            </div>
          </div>

          {/* Image Upload */}
          <div className="rounded-2xl border border-[#E8DFCE] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#143628]">Property Photos</p>
                <p className="text-[11px] text-[#627369]">
                  Upload images (stored in Firebase Storage when configured, or locally in Demo Mode) or paste an image URL.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 rounded-full bg-[#E4EFE9] px-3.5 py-1.5 text-xs font-semibold text-[#143628] hover:bg-[#D5E6DC] cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4" />
                Upload Photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* Add by URL */}
            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste an image URL (https://...)"
                className="flex-1 rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3 py-2 text-xs focus:outline-none focus:border-[#143628]"
              />
              <button
                type="button"
                onClick={handleAddUrl}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E8DFCE] bg-[#FAF7F0] px-3 py-2 text-xs font-semibold text-[#143628] hover:bg-[#F3EDE0] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add URL
              </button>
            </div>

            {/* Previews */}
            {(existingImages.length > 0 || pendingFiles.length > 0) && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                {existingImages.map((src, idx) => (
                  <div
                    key={`${src.slice(0, 24)}-${idx}`}
                    className="relative aspect-video rounded-xl overflow-hidden border border-[#E8DFCE] group"
                  >
                    <img src={src} alt="Property" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setExistingImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/65 text-white opacity-90 hover:bg-red-600 cursor-pointer"
                      aria-label="Remove image"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {pendingFiles.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="relative aspect-video rounded-xl overflow-hidden border border-[#2D6A4F]"
                  >
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#143628]/80 text-[9px] text-white">
                      New
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/65 text-white hover:bg-red-600 cursor-pointer"
                      aria-label="Remove pending image"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Availability & Featured toggles */}
          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#15221B] cursor-pointer">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
                className="accent-[#143628]"
              />
              Beds currently available
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#15221B] cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#143628]"
              />
              Highlight in Featured section
            </label>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-[#E8DFCE] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[#E8DFCE] bg-white text-sm font-semibold text-[#2B3D33] hover:bg-[#F3EDE0] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#143628] text-sm font-semibold text-[#FAF7F0] hover:bg-[#1E4D38] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Publish Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
