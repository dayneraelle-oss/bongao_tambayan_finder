import { createContext, useState } from 'react';

// Lightweight UI-level user prefs (separate from auth identity in AuthContext).
export const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [lastSearch, setLastSearch] = useState({ q: '', category: '', barangay: '' });
  return (
    <UserContext.Provider value={{ lastSearch, setLastSearch }}>
      {children}
    </UserContext.Provider>
  );
}
