
'use client';
import { createContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { verifySession } from '@/lib/session';


export interface AuthContextType {
  user: any | null;
  loading: boolean;
  refetchUser: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  refetchUser: () => {},
});

export const AuthProvider = ({ children, user: initialUser }: { children: ReactNode, user: any | null }) => {
  const [user, setUser] = useState<any | null>(initialUser);
  const [loading, setLoading] = useState(true);

  // Function to be called to refetch user data from the server
  const refetchUser = useCallback(async () => {
    setLoading(true);
     // Since we can't directly call the server function with cookies from the client,
     // we'll make a fetch request to an API route that can.
     try {
        const res = await fetch('/api/auth/session');
        if (res.ok) {
            const { user: refreshedUser } = await res.json();
            setUser(refreshedUser);
        } else {
            setUser(null);
        }
     } catch (error) {
        setUser(null);
     }

    setLoading(false);
  }, []);


  useEffect(() => {
    setUser(initialUser);
    setLoading(false);
  }, [initialUser]);


  return (
    <AuthContext.Provider value={{ user, loading, refetchUser }}>
      {children}
    </AuthContext.Provider>
  );
};
