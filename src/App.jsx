import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';
import Chatbot from './components/Chatbot';
import HomePage from './pages/HomePage';
import ListingsPage from './pages/ListingsPage';
import PropertyDetailPage from './pages/PropertyDetailPage';
import FavouritesPage from './pages/FavouritesPage';
import AuthPage from './pages/AuthPage';
import OwnerDashboardPage from './pages/OwnerDashboardPage';
import FirebaseSetupPage from './pages/FirebaseSetupPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
      <p className="text-xs font-bold uppercase tracking-widest text-[#2D6A4F]">404</p>
      <h1 className="font-display text-3xl font-semibold text-[#143628]">
        Page Not Found
      </h1>
      <p className="text-sm text-[#55675D]">
        The page you requested does not exist on StayWise BLR.
      </p>
      <Link
        to="/"
        className="inline-block rounded-full bg-[#143628] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E4D38]"
      >
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#15221B]">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/listings" element={<ListingsPage />} />
              <Route path="/property/:id" element={<PropertyDetailPage />} />
              <Route path="/favourites" element={<FavouritesPage />} />
              <Route path="/login" element={<AuthPage defaultMode="login" />} />
              <Route path="/register" element={<AuthPage defaultMode="register" />} />
              <Route path="/owner" element={<OwnerDashboardPage />} />
              <Route path="/setup" element={<FirebaseSetupPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
          <ToastContainer />
          <Chatbot />
        </div>
      </AppProvider>
    </BrowserRouter>
  );
}
