import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
  User,
} from '@react-native-firebase/auth';
import { AuthUser } from '../types/auth';

/**
 * Translates Firebase Auth error codes to user-friendly error messages.
 */
export const getFriendlyAuthErrorMessage = (error: any): string => {
  if (!error) return 'An unexpected error occurred. Please try again.';
  
  const code = error.code || '';
  
  switch (code) {
    case 'auth/invalid-email':
      return 'The email address format is invalid.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address.';
    case 'auth/weak-password':
      return 'The password is too weak. Please use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network connection failed. Please check your internet connection.';
    case 'auth/user-disabled':
      return 'This user account has been disabled.';
    default:
      return error.message || 'Authentication failed. Please try again.';
  }
};

/**
 * Sign up a new user with Email & Password.
 */
export const signUp = async (
  email: string,
  password: string,
  fullName: string
): Promise<AuthUser> => {
  try {
    const authInstance = getAuth();
    const userCredential = await createUserWithEmailAndPassword(
      authInstance,
      email.trim(),
      password
    );

    const firebaseUser = userCredential.user;

    // Update display name
    if (fullName) {
      await updateProfile(firebaseUser, {
        displayName: fullName.trim(),
      });
    }

    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      displayName: fullName.trim() || firebaseUser.displayName,
    };
  } catch (error) {
    throw new Error(getFriendlyAuthErrorMessage(error));
  }
};

/**
 * Log in an existing user with Email & Password.
 */
export const login = async (
  email: string,
  password: string
): Promise<AuthUser> => {
  try {
    const authInstance = getAuth();
    const userCredential = await signInWithEmailAndPassword(
      authInstance,
      email.trim(),
      password
    );

    const firebaseUser = userCredential.user;
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      displayName: firebaseUser.displayName,
    };
  } catch (error) {
    throw new Error(getFriendlyAuthErrorMessage(error));
  }
};

/**
 * Log out current user.
 */
export const logout = async (): Promise<void> => {
  try {
    const authInstance = getAuth();
    await firebaseSignOut(authInstance);
  } catch (error) {
    throw new Error(getFriendlyAuthErrorMessage(error));
  }
};

/**
 * Get current authenticated Firebase user.
 */
export const getCurrentUser = (): AuthUser | null => {
  const authInstance = getAuth();
  const firebaseUser = authInstance.currentUser;
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName: firebaseUser.displayName,
  };
};

/**
 * Subscribe to Auth state changes.
 */
export const subscribeToAuthState = (
  onStateChanged: (user: AuthUser | null) => void
) => {
  const authInstance = getAuth();
  return onAuthStateChanged(authInstance, (firebaseUser: User | null) => {
    if (firebaseUser) {
      onStateChanged({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
      });
    } else {
      onStateChanged(null);
    }
  });
};
