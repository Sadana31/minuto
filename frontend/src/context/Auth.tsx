import { createContext, useContext, useState, type ReactNode } from 'react';
import { clearSession, hasSession, userName } from '../services/auth';

const Ctx = createContext({ signedIn: false, name: '', refresh: () => {}, signOut: () => {} });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(hasSession());
  const [name, setName] = useState(userName());
  const refresh = () => { setSignedIn(hasSession()); setName(userName()); };
  const signOut = () => { clearSession(); refresh(); };
  return <Ctx.Provider value={{ signedIn, name, refresh, signOut }}>{children}</Ctx.Provider>;
}
