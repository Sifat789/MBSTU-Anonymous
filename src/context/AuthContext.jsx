import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  sendEmailVerification,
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

  const signup = async (email, password) => {
    if (!email.endsWith('@mbstu.ac.bd')) {
      throw new Error('Please use your official MBSTU email (@mbstu.ac.bd)');
    }
    const res = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(res.user);
    
    const initialData = {
      email,
      role: 'student',
      createdAt: new Date().toISOString(),
    };
    
    await setDoc(doc(db, 'users', res.user.uid), initialData);
    setUserData(initialData);
    return res;
  };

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

  const login = (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const logout = () => {
    return signOut(auth);
  };

  const value = {
    user,
    userData,
    signup,
    login,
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
