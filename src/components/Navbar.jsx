import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  Heart,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Navbar() {
  const { user, favorites, isFirebaseConfigured, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
      isActive
        ? 'bg-[#143628] text-[#FAF7F0]'
        : 'text-[#2B3D33] hover:bg-[#F3EDE0] hover:text-[#143628]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8DFCE] bg-[#FAF7F0]/90 backdrop-blur-md">
      {/* Demo / Live Status Strip */}
      {!isFirebaseConfigured && (
        <div className="bg-[#143628] text-[#FAF7F0] text-xs py-1.5 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#A7D7BE] shrink-0" />
              <span>
                <strong>Offline Mode</strong> — Showing real PG directory listings and your saved data locally in your browser.
              </span>
            </span>
            <Link
              to="/setup"
              className="underline underline-offset-2 text-[#C8E6D6] hover:text-white font-medium"
            >
              Connect Firebase →
            </Link>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#143628] flex items-center justify-center shadow-sm group-hover:bg-[#1E4D38] transition-colors">
              <Building2 className="w-5 h-5 text-[#FAF7F0]" />
            </div>
            <div className="leading-tight">
              <span className="font-display text-xl font-semibold tracking-tight text-[#143628]">
                StayWise
              </span>
              <span className="ml-1.5 inline-block rounded-md bg-[#E4EFE9] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#143628] uppercase align-middle">
                BLR
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/listings" className={navLinkClass}>
              Explore PGs
            </NavLink>
            <NavLink to="/favourites" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <Heart className="w-4 h-4" />
                Favourites
                {favorites.length > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 text-[11px] font-semibold rounded-full bg-[#2D6A4F] text-white tabular-nums">
                    {favorites.length}
                  </span>
                )}
              </span>
            </NavLink>
            <NavLink to="/owner" className={navLinkClass}>
              Owner Dashboard
            </NavLink>
          </nav>

          {/* Desktop Auth & Status */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {isFirebaseConfigured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E4EFE9] px-2.5 py-1 text-xs font-medium text-[#143628] whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2D6A4F]" />
                Firebase Live
              </span>
            )}

            {user ? (
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-2 rounded-full bg-white border border-[#E8DFCE] pl-2 pr-3 py-1 shadow-xs">
                  <div className="w-7 h-7 rounded-full bg-[#143628] text-[#FAF7F0] flex items-center justify-center text-xs font-semibold shrink-0">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="text-left leading-tight">
                    <p className="text-xs font-semibold text-[#15221B] max-w-[120px] truncate">
                      {user.name}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[#2D6A4F] font-semibold">
                      {user.role === 'owner' ? 'PG Owner' : 'Tenant'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DFCE] bg-white px-3 py-1.5 text-xs font-medium text-[#2B3D33] hover:bg-[#F3EDE0] hover:text-[#143628] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-sm font-medium text-[#143628] hover:bg-[#F3EDE0] transition-colors whitespace-nowrap"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-full text-sm font-semibold bg-[#143628] text-[#FAF7F0] hover:bg-[#1E4D38] transition-colors shadow-xs whitespace-nowrap"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile & Tablet Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center p-2 rounded-xl border border-[#E8DFCE] bg-white text-[#143628]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E8DFCE] bg-[#FAF7F0] px-4 py-4 space-y-2 animate-fade-in">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                isActive ? 'bg-[#143628] text-white' : 'text-[#15221B] hover:bg-[#F3EDE0]'
              }`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/listings"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                isActive ? 'bg-[#143628] text-white' : 'text-[#15221B] hover:bg-[#F3EDE0]'
              }`
            }
          >
            Explore PGs
          </NavLink>
          <NavLink
            to="/favourites"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium ${
                isActive ? 'bg-[#143628] text-white' : 'text-[#15221B] hover:bg-[#F3EDE0]'
              }`
            }
          >
            <span>Saved Favourites</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#2D6A4F] text-white">
              {favorites.length}
            </span>
          </NavLink>
          <NavLink
            to="/owner"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                isActive ? 'bg-[#143628] text-white' : 'text-[#15221B] hover:bg-[#F3EDE0]'
              }`
            }
          >
            Owner Dashboard
          </NavLink>
          <NavLink
            to="/setup"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `block px-4 py-2.5 rounded-xl text-sm font-medium ${
                isActive ? 'bg-[#143628] text-white' : 'text-[#15221B] hover:bg-[#F3EDE0]'
              }`
            }
          >
            Firebase Setup Guide
          </NavLink>

          <div className="pt-3 border-t border-[#E8DFCE]">
            {user ? (
              <div className="flex items-center justify-between gap-3 px-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#143628] text-white flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#15221B]">{user.name}</p>
                    <p className="text-xs text-[#2D6A4F] capitalize">{user.role}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3.5 py-2 rounded-xl border border-[#E8DFCE] bg-white text-xs font-semibold text-[#143628]"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center py-2.5 rounded-xl border border-[#E8DFCE] bg-white text-sm font-semibold text-[#143628]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="text-center py-2.5 rounded-xl bg-[#143628] text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
