import { useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitEnquiry } from '../services/dataService';

export default function EnquiryForm({ property }) {
  const { user, addToast } = useApp();

  const [tenantName, setTenantName] = useState(user?.name || '');
  const [tenantPhone, setTenantPhone] = useState(user?.phone || '');
  const [tenantEmail, setTenantEmail] = useState(user?.email || '');
  const [preferredOccupancy, setPreferredOccupancy] = useState(
    property.occupancies?.[0] || 'Double'
  );
  const [moveInDate, setMoveInDate] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!tenantName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!tenantPhone.trim() || tenantPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!tenantEmail.trim() || !tenantEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!message.trim()) {
      setError('Please add a brief note about your stay requirements.');
      return;
    }

    setSubmitting(true);
    try {
      await submitEnquiry({
        propertyId: property.id,
        propertyTitle: property.title,
        propertyLocality: property.locality,
        ownerId: property.ownerId,
        tenantId: user?.uid || null,
        tenantName,
        tenantPhone,
        tenantEmail,
        preferredOccupancy,
        moveInDate,
        message,
      });
      setSubmitted(true);
      addToast('Enquiry sent to the property owner!');
    } catch (err) {
      setError(err?.message || 'Unable to send enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl bg-[#F2F7F4] border border-[#C5DDD0] p-6 text-center space-y-3 animate-fade-in">
        <div className="w-12 h-12 rounded-full bg-[#143628] text-white mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h4 className="font-display text-lg font-semibold text-[#143628]">
          Enquiry Sent Successfully
        </h4>
        <p className="text-sm text-[#3C4F44]">
          Your interest in <strong>{property.title}</strong> has been logged for the owner to review in their dashboard.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setMessage('');
          }}
          className="text-xs font-semibold text-[#143628] underline underline-offset-4 hover:text-[#2D6A4F] cursor-pointer"
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
          Your Name *
        </label>
        <input
          type="text"
          value={tenantName}
          onChange={(e) => setTenantName(e.target.value)}
          placeholder="e.g. Rohan Sharma"
          className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm text-[#15221B] focus:outline-none focus:border-[#143628] focus:bg-white transition-colors"
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
            Mobile Number *
          </label>
          <input
            type="tel"
            value={tenantPhone}
            onChange={(e) => setTenantPhone(e.target.value)}
            placeholder="+91 98XXX XXXXX"
            className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm text-[#15221B] focus:outline-none focus:border-[#143628] focus:bg-white transition-colors"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
            Email *
          </label>
          <input
            type="email"
            value={tenantEmail}
            onChange={(e) => setTenantEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm text-[#15221B] focus:outline-none focus:border-[#143628] focus:bg-white transition-colors"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
            Preferred Occupancy
          </label>
          <select
            value={preferredOccupancy}
            onChange={(e) => setPreferredOccupancy(e.target.value)}
            className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm text-[#15221B] focus:outline-none focus:border-[#143628] focus:bg-white transition-colors"
          >
            {(property.occupancies?.length ? property.occupancies : ['Single', 'Double', 'Triple']).map(
              (occ) => (
                <option key={occ} value={occ}>
                  {occ} Sharing
                </option>
              )
            )}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
            Target Move-in Date
          </label>
          <input
            type="date"
            value={moveInDate}
            onChange={(e) => setMoveInDate(e.target.value)}
            className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm text-[#15221B] focus:outline-none focus:border-[#143628] focus:bg-white transition-colors"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
          Message / Questions *
        </label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask about room availability, visit timings, food menu, or WFH setup..."
          className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm text-[#15221B] focus:outline-none focus:border-[#143628] focus:bg-white transition-colors resize-none"
          required
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#143628] px-5 py-3 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1E4D38] disabled:opacity-60 transition-colors cursor-pointer"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Sending Enquiry...
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            Request Visit / Send Enquiry
          </>
        )}
      </button>
    </form>
  );
}
