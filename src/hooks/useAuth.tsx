import { useState, useEffect, createContext, useContext, ReactNode } from 'react';

import { apiFetch } from '@/lib/api';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

type AppRole = 'admin' | 'teacher' | 'student';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: AppRole | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, role: AppRole) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchUserRole = async (userId: string) => {
    try {
      const response = await apiFetch(`/api/user_roles/${userId}`);
      const data = await response.json();
      return data?.role as AppRole;
    } catch (error) {
      console.error('Error fetching role:', error);
      return null;
    }
  };

  useEffect(() => {
    // Fetch user and role from backend session
    async function fetchSession() {
      setLoading(true);
      try {
        const response = await apiFetch('/api/session');
        const data = await response.json();
        setUser(data.user || null);
        setSession(data.session || null);
        if (data.user) {
          fetchUserRole(data.user.id).then(setRole);
        } else {
          setRole(null);
        }
      } catch (error) {
        setUser(null);
        setSession(null);
        setRole(null);
      }
      setLoading(false);
    }
    fetchSession();
  }, []);

  const signUp = async (email: string, password: string, fullName: string, role: AppRole) => {
    try {
      await apiFetch('/api/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, full_name: fullName, role }),
      });
      if (window.__refreshDashboardStats) window.__refreshDashboardStats();
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const response = await apiFetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      setUser(data.user || null);
      setSession(data.session || null);
      if (data.user) {
        fetchUserRole(data.user.id).then(setRole);
      }
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  };

  const signOut = async () => {
    try {
      await apiFetch('/api/logout', { method: 'POST' });
    } catch {}
    setUser(null);
    setSession(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, role, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
