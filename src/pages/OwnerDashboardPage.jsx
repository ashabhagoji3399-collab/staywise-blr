import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  Edit3,
  ExternalLink,
  Inbox,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FALLBACK_PROPERTY_IMAGE, formatINR, formatRelativeDate } from '../lib/formatters';
import {
  createProperty,
  deleteProperty,
  fetchOwnerEnquiries,
  fetchOwnerProperties,
  updateEnquiry,
  updateProperty,
} from '../services/dataService';
import PropertyFormModal from '../components/PropertyFormModal';

const ENQUIRY_STATUSES = ['New', 'Contacted', 'Visit Scheduled', 'Closed'];

const STATUS_BADGE = {
  New: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  Contacted: 'bg-sky-100 text-sky-900 border-sky-200',
  'Visit Scheduled': 'bg-amber-100 text-amber-900 border-amber-200',
  Closed: 'bg-stone-200 text-stone-700 border-stone-300',
};

export default function OwnerDashboardPage() {
  const {
    user,
    authLoading,
    isFirebaseConfigured,
    demoLogin,
    logout,
    loadProperties,
    resetDemo,
    addToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState('listings');
  const [ownerProperties, setOwnerProperties] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Enquiry filtering & note edits
  const [statusFilter, setStatusFilter] = useState('All');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [updatingEnquiryId, setUpdatingEnquiryId] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!user || user.role !== 'owner') {
      setLoadingData(false);
      return;
    }
    setLoadingData(true);
    setError('');
    try {
      const [propsList, enqList] = await Promise.all([
        fetchOwnerProperties(user.uid),
        fetchOwnerEnquiries(user.uid),
      ]);
      setOwnerProperties(propsList);
      setEnquiries(enqList);
      const drafts = {};
      enqList.forEach((e) => {
        drafts[e.id] = e.ownerNote || '';
      });
      setNoteDrafts(drafts);
    } catch (err) {
      setError(err?.message || 'Failed to load owner dashboard data.');
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveProperty = async (payload) => {
    if (editingProperty) {
      await updateProperty(editingProperty.id, payload, user.uid);
      addToast(`Updated "${payload.title}".`);
    } else {
      await createProperty(payload, user);
      addToast(`Published "${payload.title}"!`);
    }
    await Promise.all([loadDashboard(), loadProperties()]);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProperty(deleteTarget.id, user.uid);
      addToast(`Deleted "${deleteTarget.title}".`, 'info');
      setDeleteTarget(null);
      await Promise.all([loadDashboard(), loadProperties()]);
    } catch (err) {
      addToast(err?.message || 'Failed to delete listing.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleAvailability = async (prop) => {
    try {
      await updateProperty(prop.id, { available: !prop.available }, user.uid);
      addToast(
        `${prop.title} marked as ${!prop.available ? 'Available' : 'Currently Full'}.`,
        'info'
      );
      await Promise.all([loadDashboard(), loadProperties()]);
    } catch (err) {
      addToast(err?.message || 'Could not update availability.', 'error');
    }
  };

  const handleStatusChange = async (enquiryId, nextStatus) => {
    setUpdatingEnquiryId(enquiryId);
    try {
      await updateEnquiry(enquiryId, { status: nextStatus });
      setEnquiries((prev) =>
        prev.map((e) => (e.id === enquiryId ? { ...e, status: nextStatus } : e))
      );
      addToast(`Enquiry marked as "${nextStatus}".`, 'info');
    } catch (err) {
      addToast(err?.message || 'Failed to update status.', 'error');
    } finally {
      setUpdatingEnquiryId('');
    }
  };

  const handleSaveNote = async (enquiryId) => {
    setUpdatingEnquiryId(enquiryId);
    try {
      const ownerNote = noteDrafts[enquiryId] || '';
      await updateEnquiry(enquiryId, { ownerNote });
      setEnquiries((prev) =>
        prev.map((e) => (e.id === enquiryId ? { ...e, ownerNote } : e))
      );
      addToast('Owner note saved.');
    } catch (err) {
      addToast(err?.message || 'Failed to save note.', 'error');
    } finally {
      setUpdatingEnquiryId('');
    }
  };

  const filteredEnquiries = useMemo(() => {
    if (statusFilter === 'All') return enquiries;
    return enquiries.filter((e) => e.status === statusFilter);
  }, [enquiries, statusFilter]);

  const stats = useMemo(() => {
    const newCount = enquiries.filter((e) => e.status === 'New').length;
    const availableCount = ownerProperties.filter((p) => p.available).length;
    return {
      totalListings: ownerProperties.length,
      availableCount,
      totalEnquiries: enquiries.length,
      newEnquiries: newCount,
    };
  }, [ownerProperties, enquiries]);

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#143628] mx-auto" />
      </div>
    );
  }

  // Gate: Not logged in
  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-3xl border border-[#E8DFCE] bg-white p-8 sm:p-10 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-[#143628] text-white mx-auto flex items-center justify-center">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#143628]">
            PG Owner Dashboard
          </h1>
          <p className="text-sm text-[#55675D] max-w-md mx-auto leading-relaxed">
            Sign in with a PG Owner account to add, edit, or delete Bengaluru property listings and respond to tenant enquiries.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/login"
              state={{ from: '/owner' }}
              className="rounded-full bg-[#143628] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4D38]"
            >
              Sign In as Owner
            </Link>
            <Link
              to="/register"
              state={{ from: '/owner' }}
              className="rounded-full border border-[#143628] px-6 py-2.5 text-sm font-semibold text-[#143628] hover:bg-[#F3EDE0]"
            >
              Register Owner Account
            </Link>
            {!isFirebaseConfigured && (
              <button
                type="button"
                onClick={() => demoLogin('owner')}
                className="rounded-full bg-[#2D6A4F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#245740] cursor-pointer"
              >
                One-Click Demo Owner Login
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Gate: Signed in as Tenant
  if (user.role !== 'owner') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-3xl border border-[#E8DFCE] bg-white p-8 sm:p-10 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF7F0] border border-[#E8DFCE] text-[#143628] mx-auto flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#143628]">
            Owner Account Required
          </h1>
          <p className="text-sm text-[#55675D] max-w-md mx-auto">
            You are currently signed in as <strong>{user.name}</strong> (Tenant). To list PGs and manage enquiries, please switch to or register an Owner account.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!isFirebaseConfigured && (
              <button
                type="button"
                onClick={() => demoLogin('owner')}
                className="rounded-full bg-[#143628] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4D38] cursor-pointer"
              >
                Switch to Demo PG Owner
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="rounded-full border border-[#E8DFCE] bg-white px-5 py-2.5 text-sm font-semibold text-[#143628] hover:bg-[#F3EDE0] cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E8DFCE]">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#2D6A4F]">
            Host Management Console
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#143628] mt-1">
            Owner Dashboard
          </h1>
          <p className="text-sm text-[#55675D] mt-1">
            Signed in as <strong>{user.name}</strong> ({user.email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isFirebaseConfigured && (
            <button
              type="button"
              onClick={async () => {
                await resetDemo();
                await loadDashboard();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DFCE] bg-white px-4 py-2.5 text-xs font-semibold text-[#2B3D33] hover:bg-[#F3EDE0] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingProperty(null);
              setFormModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#143628] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1E4D38] shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add PG Listing
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
          <p className="text-xs font-semibold text-[#627369]">My PG Listings</p>
          <p className="text-3xl font-bold text-[#143628] tabular-nums mt-1">
            {stats.totalListings}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
          <p className="text-xs font-semibold text-[#627369]">Currently Available</p>
          <p className="text-3xl font-bold text-[#2D6A4F] tabular-nums mt-1">
            {stats.availableCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
          <p className="text-xs font-semibold text-[#627369]">Total Enquiries</p>
          <p className="text-3xl font-bold text-[#143628] tabular-nums mt-1">
            {stats.totalEnquiries}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8DFCE] bg-white p-5">
          <p className="text-xs font-semibold text-[#627369]">New / Unread</p>
          <p className="text-3xl font-bold text-amber-700 tabular-nums mt-1">
            {stats.newEnquiries}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E8DFCE]">
        <button
          type="button"
          onClick={() => setActiveTab('listings')}
          className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'listings'
              ? 'border-[#143628] text-[#143628]'
              : 'border-transparent text-[#627369] hover:text-[#143628]'
          }`}
        >
          <Building2 className="w-4 h-4" />
          My Listings ({ownerProperties.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('enquiries')}
          className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'enquiries'
              ? 'border-[#143628] text-[#143628]'
              : 'border-transparent text-[#627369] hover:text-[#143628]'
          }`}
        >
          <Inbox className="w-4 h-4" />
          Tenant Enquiries ({enquiries.length})
          {stats.newEnquiries > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#143628] text-white text-[11px] tabular-nums">
              {stats.newEnquiries}
            </span>
          )}
        </button>
      </div>

      {/* TAB CONTENT */}
      {loadingData ? (
        <div className="py-16 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#143628] mx-auto" />
          <p className="text-sm text-[#55675D] mt-2">Loading your dashboard...</p>
        </div>
      ) : activeTab === 'listings' ? (
        ownerProperties.length === 0 ? (
          <div className="rounded-3xl border border-[#E8DFCE] bg-white p-12 text-center space-y-4">
            <Building2 className="w-10 h-10 text-[#2D6A4F] mx-auto" />
            <h2 className="font-display text-2xl font-semibold text-[#143628]">
              No PG listings yet
            </h2>
            <p className="text-sm text-[#55675D] max-w-md mx-auto">
              Publish your first Bengaluru PG or hostel with room photos, monthly rent, and facilities so tenants can discover and enquire.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingProperty(null);
                setFormModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#143628] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E4D38] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Your First PG
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ownerProperties.map((prop) => (
              <div
                key={prop.id}
                className="rounded-3xl border border-[#E8DFCE] bg-white overflow-hidden flex flex-col sm:flex-row shadow-xs"
              >
                <div className="sm:w-44 aspect-video sm:aspect-auto bg-[#F3EDE0] shrink-0">
                  <img
                    src={prop.images?.[0] || FALLBACK_PROPERTY_IMAGE}
                    alt={prop.title}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F]">
                        <MapPin className="w-3.5 h-3.5" />
                        {prop.locality}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(prop)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                          prop.available
                            ? 'bg-[#E4EFE9] text-[#143628]'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {prop.available ? 'Available' : 'Full'}
                      </button>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-[#143628]">
                      {prop.title}
                    </h3>

                    <p className="text-sm font-bold text-[#15221B] tabular-nums">
                      {formatINR(prop.monthlyRent)}
                      <span className="text-xs font-normal text-[#627369]">/mo · {prop.genderPreference}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F3EDE0]">
                    <Link
                      to={`/property/${prop.id}`}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E8DFCE] px-3 py-1.5 text-xs font-semibold text-[#143628] hover:bg-[#FAF7F0]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProperty(prop);
                        setFormModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#E4EFE9] px-3 py-1.5 text-xs font-semibold text-[#143628] hover:bg-[#D5E6DC] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(prop)}
                      className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* ENQUIRIES TAB */
        <div className="space-y-5">
          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {['All', ...ENQUIRY_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#143628] text-white border-[#143628]'
                    : 'bg-white text-[#2B3D33] border-[#E8DFCE] hover:bg-[#F3EDE0]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredEnquiries.length === 0 ? (
            <div className="rounded-3xl border border-[#E8DFCE] bg-white p-12 text-center space-y-3">
              <Inbox className="w-10 h-10 text-[#2D6A4F] mx-auto" />
              <h2 className="font-display text-xl font-semibold text-[#143628]">
                No enquiries {statusFilter !== 'All' ? `with status "${statusFilter}"` : 'yet'}
              </h2>
              <p className="text-sm text-[#55675D] max-w-md mx-auto">
                When prospective tenants submit an enquiry on your property pages, they will appear here for follow-up.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEnquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="rounded-3xl border border-[#E8DFCE] bg-white p-6 space-y-4 shadow-xs"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-semibold text-[#143628]">
                          {enq.tenantName}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            STATUS_BADGE[enq.status] || STATUS_BADGE.New
                          }`}
                        >
                          {enq.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#2D6A4F] font-semibold mt-0.5">
                        Property: {enq.propertyTitle} ({enq.propertyLocality})
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-xs font-medium text-[#627369]">Status:</label>
                      <select
                        value={enq.status}
                        disabled={updatingEnquiryId === enq.id}
                        onChange={(e) => handleStatusChange(enq.id, e.target.value)}
                        className="rounded-full border border-[#E8DFCE] bg-[#FAF7F0] px-3.5 py-1.5 text-xs font-semibold text-[#143628] focus:outline-none focus:border-[#143628]"
                      >
                        {ENQUIRY_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#2B3D33] bg-[#FAF7F0] rounded-2xl p-3.5 border border-[#E8DFCE]">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#2D6A4F]" />
                      <span className="font-medium tabular-nums">{enq.tenantPhone}</span>
                    </div>
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
                      <span className="truncate">{enq.tenantEmail}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#2D6A4F]" />
                      <span>
                        {enq.preferredOccupancy} ·{' '}
                        {enq.moveInDate ? `Move-in: ${enq.moveInDate}` : `Sent ${formatRelativeDate(enq.createdAt)}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 text-sm text-[#15221B]">
                    <MessageSquare className="w-4 h-4 text-[#2D6A4F] shrink-0 mt-1" />
                    <p className="leading-relaxed">{enq.message}</p>
                  </div>

                  {/* Owner Internal Note */}
                  <div className="pt-3 border-t border-[#F3EDE0] flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={noteDrafts[enq.id] ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))
                      }
                      placeholder="Add internal follow-up note (e.g. Visit confirmed for Saturday 5 PM)..."
                      className="flex-1 rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2 text-xs focus:outline-none focus:border-[#143628] focus:bg-white"
                    />
                    <button
                      type="button"
                      disabled={updatingEnquiryId === enq.id}
                      onClick={() => handleSaveNote(enq.id)}
                      className="rounded-xl bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E4D38] disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add/Edit Modal */}
      <PropertyFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        initialProperty={editingProperty}
        owner={user}
        onSave={handleSaveProperty}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-[#E8DFCE] p-6 space-y-4 shadow-2xl animate-fade-up">
            <h3 className="font-display text-xl font-semibold text-[#143628]">
              Delete PG Listing?
            </h3>
            <p className="text-sm text-[#55675D]">
              Are you sure you want to remove <strong>{deleteTarget.title}</strong>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full border border-[#E8DFCE] text-xs font-semibold text-[#2B3D33] hover:bg-[#FAF7F0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-red-600 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Delete Listing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
