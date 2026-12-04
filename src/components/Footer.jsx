import { Link } from 'react-router-dom';
import { Building2, MapPin } from 'lucide-react';
import { BENGALURU_LOCALITIES } from '../data/localities';

export default function Footer() {
  const quickLocalities = BENGALURU_LOCALITIES.slice(0, 6);

  return (
    <footer className="bg-[#143628] text-[#FAF7F0] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FAF7F0] flex items-center justify-center">
                <Building2 className="w-5 h-5 text-[#143628]" />
              </div>
              <span className="font-display text-2xl font-semibold tracking-tight">
                StayWise BLR
              </span>
            </div>
            <p className="text-sm text-[#C8DDD2] leading-relaxed max-w-md">
              A Bengaluru-wide PG and hostel discovery platform built for students and working professionals—helping you compare neighbourhoods, transparent rents, and daily facilities with ease.
            </p>
            <p className="text-xs text-[#9ABBAE]">
              Note: Directory listings are compiled from public PG platforms and are not verified by StayWise BLR. Confirm rent, availability and deposits directly with the PG before booking.
            </p>
          </div>

          <div className="md:col-span-4">
            <h4 className="font-sans text-xs font-bold uppercase tracking-widest text-[#A7D7BE] mb-4">
              Popular Localities
            </h4>
            <ul className="grid grid-cols-2 gap-2.5 text-sm">
              {quickLocalities.map((loc) => (
                <li key={loc.name}>
                  <Link
                    to={`/listings?locality=${encodeURIComponent(loc.name)}`}
                    className="inline-flex items-center gap-1.5 text-[#E4EFE9] hover:text-white transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#A7D7BE]" />
                    {loc.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-sans text-xs font-bold uppercase tracking-widest text-[#A7D7BE] mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-[#E4EFE9]">
              <li>
                <Link to="/listings" className="hover:text-white transition-colors">
                  Browse All PGs
                </Link>
              </li>
              <li>
                <Link to="/favourites" className="hover:text-white transition-colors">
                  Saved Favourites
                </Link>
              </li>
              <li>
                <Link to="/owner" className="hover:text-white transition-colors">
                  List Your Property
                </Link>
              </li>
              <li>
                <Link to="/setup" className="hover:text-white transition-colors">
                  Firebase Setup Guide
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#A7C4B6]">
          <p>© {new Date().getFullYear()} StayWise BLR. Built for Bengaluru students &amp; professionals.</p>
          <p>React · Vite · Tailwind CSS · Firebase</p>
        </div>
      </div>
    </footer>
  );
}
