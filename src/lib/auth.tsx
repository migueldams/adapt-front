import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, tokenStore, setUnauthorizedHandler, AuthUser } from "../lib/api";

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>(null as any);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    (async () => {
      if (tokenStore.get()) {
        try { setUser(await api.get<AuthUser>("/auth/me")); }
        catch { tokenStore.clear(); }
      }
      setLoading(false);
    })();
  }, []);

  async function login(email: string, password: string) {
    const r = await api.post<{ token: string; user: AuthUser }>("/auth/login", { email, password });
    tokenStore.set(r.token);
    setUser(r.user);
  }
  function logout() { tokenStore.clear(); setUser(null); }

  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>;
}
