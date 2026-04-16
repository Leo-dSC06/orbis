import { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../firebase';
import { getCurrentAuthUser, logoutUser, subscribeToAuthState } from '../services/firebaseApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    try {
      const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
        if (!firebaseUser) {
          setToken(null);
          setUser(null);
          setAuthReady(true);
          return;
        }

        try {
          const data = await getCurrentAuthUser();
          setToken(auth.currentUser ? 'firebase-session' : null);
          setUser(data.user);
        } catch (error) {
          setToken(null);
          setUser(null);
        } finally {
          setAuthReady(true);
        }
      });

      return unsubscribe;
    } catch (error) {
        setToken(null);
        setUser(null);
        setAuthReady(true);
        return undefined;
    }
  }, []);

  const value = {
    token,
    user,
    authReady,
    login: ({ token: nextToken = null, user: nextUser }) => {
      setToken(nextToken);
      setUser(nextUser);
    },
    logout: async () => {
      await logoutUser();
      setToken(null);
      setUser(null);
    },
    updateUser: (nextUser) => {
      setUser(nextUser);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
