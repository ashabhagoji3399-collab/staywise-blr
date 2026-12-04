import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  fetchAllProperties,
  fetchFavorites,
  loginUser,
  loginWithDemoAccount,
  logoutUser,
  registerUser,
  resetDemoWorkspace,
  subscribeToAuth,
  toggleFavoriteProperty,
} from '../services/dataService';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [properties, setProperties] = useState([]);
  const [propertiesLoading, setPropertiesLoading] = useState(true);
  const [propertiesError, setPropertiesError] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadProperties = useCallback(async () => {
    setPropertiesLoading(true);
    setPropertiesError('');
    try {
      const list = await fetchAllProperties();
      setProperties(list);
    } catch (err) {
      setPropertiesError(err?.message || 'Unable to load PG listings right now.');
    } finally {
      setPropertiesLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = subscribeToAuth((nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  useEffect(() => {
    let active = true;
    fetchFavorites(user)
      .then((favs) => {
        if (active) setFavorites(favs);
      })
      .catch(() => {
        if (active) setFavorites([]);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleToggleFavorite = useCallback(
    async (propertyId) => {
      const isSaved = favorites.includes(propertyId);
      // Optimistic update
      const optimistic = isSaved
        ? favorites.filter((id) => id !== propertyId)
        : [...favorites, propertyId];
      setFavorites(optimistic);
      try {
        const synced = await toggleFavoriteProperty(user, propertyId, isSaved);
        setFavorites(synced);
        addToast(
          isSaved ? 'Removed from saved favourites.' : 'Saved to your favourites.',
          'info'
        );
      } catch (err) {
        // Revert on failure
        setFavorites(favorites);
        addToast(err?.message || 'Could not update favourites.', 'error');
      }
    },
    [favorites, user, addToast]
  );

  const handleLogin = useCallback(
    async (creds) => {
      const loggedIn = await loginUser(creds);
      addToast(`Welcome back, ${loggedIn.name}!`);
      return loggedIn;
    },
    [addToast]
  );

  const handleRegister = useCallback(
    async (payload) => {
      const created = await registerUser(payload);
      addToast(`Account created! Welcome to StayWise BLR, ${created.name}.`);
      return created;
    },
    [addToast]
  );

  const handleDemoLogin = useCallback(
    async (role) => {
      const demoUser = await loginWithDemoAccount(role);
      addToast(`Signed in as ${demoUser.name} (Local Demo Mode).`);
      return demoUser;
    },
    [addToast]
  );

  const handleLogout = useCallback(async () => {
    await logoutUser();
    addToast('Signed out successfully.', 'info');
  }, [addToast]);

  const handleResetDemo = useCallback(async () => {
    resetDemoWorkspace();
    await loadProperties();
    addToast('Demo listings and enquiries reset to default sample data.', 'info');
  }, [loadProperties, addToast]);

  const value = {
    user,
    authLoading,
    properties,
    propertiesLoading,
    propertiesError,
    favorites,
    toasts,
    isFirebaseConfigured,
    addToast,
    dismissToast,
    loadProperties,
    toggleFavorite: handleToggleFavorite,
    login: handleLogin,
    register: handleRegister,
    demoLogin: handleDemoLogin,
    logout: handleLogout,
    resetDemo: handleResetDemo,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
