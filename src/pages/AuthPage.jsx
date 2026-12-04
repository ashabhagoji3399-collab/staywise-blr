import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  KeyRound,
  Loader2,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function AuthPage({ defaultMode = 'login' }) {
  const { user, login, register, demoLogin, isFirebaseConfigured } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState(defaultMode);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('tenant');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(defaultMode);
    setError('');
  }, [defaultMode]);

  useEffect(() => {
    if (user) {
      const target = location.state?.from || (user.role === 'owner' ? '/owner' : '/listings');
      navigate(target, { replace: true });
    }
  }, [user, navigate, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({ name, email, password, phone, role });
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (demoRole) => {
    setError('');
    setSubmitting(true);
    try {
      await demoLogin(demoRole);
    } catch (err) {
      setError(err?.message || 'Unable to start demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Editorial Panel */}
        <div className="lg:col-span-5 rounded-3xl bg-[#143628] text-[#FAF7F0] p-8 sm:p-10 flex flex-col justify-between space-y-8">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-[#FAF7F0] text-[#143628] flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl font-semibold leading-tight">
              {mode === 'login'
                ? 'Welcome back to StayWise BLR'
                : 'Join Bengaluru’s trusted PG community'}
            </h1>
            <p className="text-sm text-[#C8DDD2] leading-relaxed">
              {mode === 'login'
                ? 'Sign in to access your saved PG favourites, send quick visit enquiries, or manage your Bengaluru property listings.'
                : 'Create a Tenant account to shortlist PGs and contact owners, or register as a PG Owner to publish listings and track enquiries.'}
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A7D7BE]">
                <Sparkles className="w-3.5 h-3.5" />
                Instant Local Demo Access
              </div>
              <p className="text-xs text-[#E4EFE9] leading-relaxed">
                Firebase credentials are not configured yet. Jump straight in with a demo profile or create your own local demo account.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemo('tenant')}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FAF7F0] text-[#143628] py-2.5 px-3 text-xs font-bold hover:bg-white transition-colors cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  Sign in as Demo Tenant
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemo('owner')}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2D6A4F] text-white py-2.5 px-3 text-xs font-bold hover:bg-[#387D5E] transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  Sign in as Demo PG Owner
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 rounded-3xl border border-[#E8DFCE] bg-white p-8 sm:p-10 shadow-sm">
          {/* Tabs */}
          <div className="inline-flex rounded-full bg-[#FAF7F0] border border-[#E8DFCE] p-1 mb-6">
            <Link
              to="/login"
              className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-[#143628] text-white'
                  : 'text-[#2B3D33] hover:text-[#143628]'
              }`}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className={`px-5 py-2 rounded-full text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-[#143628] text-white'
                  : 'text-[#2B3D33] hover:text-[#143628]'
              }`}
            >
              Create Account
            </Link>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#2B3D33] mb-1.5">
                    I am registering as *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('tenant')}
                      className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                        role === 'tenant'
                          ? 'border-[#143628] bg-[#E4EFE9]/60'
                          : 'border-[#E8DFCE] bg-[#FAF7F0]/40 hover:bg-[#FAF7F0]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#143628]">Tenant / Student</p>
                      <p className="text-[11px] text-[#55675D] mt-0.5">
                        Looking for a PG or hostel
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('owner')}
                      className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                        role === 'owner'
                          ? 'border-[#143628] bg-[#E4EFE9]/60'
                          : 'border-[#E8DFCE] bg-[#FAF7F0]/40 hover:bg-[#FAF7F0]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#143628]">PG / Hostel Owner</p>
                      <p className="text-[11px] text-[#55675D] mt-0.5">
                        List stays &amp; manage enquiries
                      </p>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628] focus:bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628] focus:bg-white"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628] focus:bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B3D33] mb-1">
                Password *
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-[#E8DFCE] bg-[#FAF7F0]/60 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#143628] focus:bg-white"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#143628] py-3 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1E4D38] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
