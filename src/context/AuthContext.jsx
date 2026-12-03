import { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

const AuthContext = createContext(null);

function sanitizeDisplayName(rawName) {
  const cleaned = (rawName || '').trim().slice(0, 50);
  return cleaned.length >= 2 ? cleaned : 'Artist';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeProfile = null;
    let unsubscribeAdmin = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }
      if (unsubscribeAdmin) {
        unsubscribeAdmin();
        unsubscribeAdmin = null;
      }

      if (!firebaseUser) {
        setUser(null);
        setUserProfile(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      setUser(firebaseUser);

      let profileLoaded = false;
      let adminLoaded = false;
      const finishIfReady = () => {
        if (profileLoaded && adminLoaded) {
          setLoading(false);
        }
      };

      const adminRef = doc(db, 'admins', firebaseUser.uid);
      unsubscribeAdmin = onSnapshot(
        adminRef,
        (snapshot) => {
          setIsAdmin(snapshot.exists() && snapshot.data()?.isAdmin === true);
          adminLoaded = true;
          finishIfReady();
        },
        (error) => {
          console.error('Failed to verify admin status:', error);
          setIsAdmin(false);
          adminLoaded = true;
          finishIfReady();
        }
      );

      const userRef = doc(db, 'users', firebaseUser.uid);
      unsubscribeProfile = onSnapshot(
        userRef,
        (snapshot) => {
          if (snapshot.exists()) {
            setUserProfile({ id: snapshot.id, ...snapshot.data() });
          } else {
            setUserProfile(null);
          }
          profileLoaded = true;
          finishIfReady();
        },
        (error) => {
          console.error('Failed to subscribe to user profile:', error);
          profileLoaded = true;
          finishIfReady();
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
      if (unsubscribeAdmin) unsubscribeAdmin();
    };
  }, []);

  const signup = async ({ email, password, displayName }) => {
    const trimmedName = sanitizeDisplayName(displayName);
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);

    await updateProfile(credential.user, { displayName: trimmedName });

    const userRef = doc(db, 'users', credential.user.uid);
    const existing = await getDoc(userRef);
    if (!existing.exists()) {
      await setDoc(userRef, {
        uid: credential.user.uid,
        displayName: trimmedName,
        username: '',
        specialty: '',
        email: credential.user.email,
        photoURL: '',
        bio: '',
        location: '',
        websiteUrl: '',
        role: 'artist',
        approvedArtworkCount: 0,
        disabled: false,
        createdAt: serverTimestamp(),
      });
    }

    return credential.user;
  };

  const login = (email, password) => signInWithEmailAndPassword(auth, email.trim(), password);

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const credential = await signInWithPopup(auth, provider);
    const firebaseUser = credential.user;

    const userRef = doc(db, 'users', firebaseUser.uid);
    const existing = await getDoc(userRef);
    const isNewUser = !existing.exists();

    if (isNewUser) {
      await setDoc(userRef, {
        uid: firebaseUser.uid,
        displayName: sanitizeDisplayName(firebaseUser.displayName),
        username: '',
        specialty: '',
        email: firebaseUser.email || '',
        photoURL: firebaseUser.photoURL || '',
        bio: '',
        location: '',
        websiteUrl: '',
        role: 'artist',
        approvedArtworkCount: 0,
        disabled: false,
        createdAt: serverTimestamp(),
      });
    }

    return { user: firebaseUser, isNewUser };
  };

  const logout = () => signOut(auth);

  const resetPassword = (email) => sendPasswordResetEmail(auth, email.trim());

  const value = {
    user,
    userProfile,
    isAdmin,
    loading,
    signup,
    login,
    loginWithGoogle,
    logout,
    resetPassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}