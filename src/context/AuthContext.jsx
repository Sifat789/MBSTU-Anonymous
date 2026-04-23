import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          }
        } catch (err) {
          // Error fetching user data
        }
      } else {
        setUserData(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);


  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(auth, provider);
    const email = res.user.email;

    if (!email.endsWith('@mbstu.ac.bd')) {
      await signOut(auth);
      throw new Error('Please use your official MBSTU Google account (@mbstu.ac.bd)');
    }

    const userDocRef = doc(db, 'users', res.user.uid);
    const userDoc = await getDoc(userDocRef);

    if (!userDoc.exists()) {
      const initialData = {
        email,
        role: 'student',
        createdAt: new Date().toISOString(),
      };
      await setDoc(userDocRef, initialData);
      setUserData(initialData);
    } else {
      setUserData(userDoc.data());
    }

    return res;
  };


  const logout = () => {
    return signOut(auth);
  };

  const value = {
    user,
    userData,
    loginWithGoogle,
    logout,
    isAdmin: userData?.role === 'admin'
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
