import {
  getFirestore,
  doc,
  collection,
  setDoc,
  getDoc,
  updateDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  QueryDocumentSnapshot,
} from '@react-native-firebase/firestore';
import { UserProfile } from '../types/auth';
import { Workout, WorkoutStats } from '../types/workout';
import { APP_CONSTANTS } from '../constants/appConstants';

const USERS_COLLECTION = 'users';
const WORKOUTS_COLLECTION = 'workouts';

/**
 * Creates user profile document in Firestore users/{uid}.
 */
export const createUserProfile = async (
  uid: string,
  data: { name: string; email: string; weight?: number }
): Promise<UserProfile> => {
  try {
    const db = getFirestore();
    const userDocRef = doc(db, USERS_COLLECTION, uid);

    const profile: UserProfile = {
      uid,
      name: data.name,
      email: data.email,
      weight: data.weight || APP_CONSTANTS.DEFAULT_WEIGHT_KG,
      distanceUnit: APP_CONSTANTS.DEFAULT_DISTANCE_UNIT,
      createdAt: serverTimestamp(),
    };

    await setDoc(userDocRef, profile);
    return profile;
  } catch (error) {
    console.error('Error creating user profile:', error);
    throw new Error('Failed to save user profile to database.');
  }
};

/**
 * Gets user profile from Firestore users/{uid}.
 */
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const db = getFirestore();
    const userDocRef = doc(db, USERS_COLLECTION, uid);
    const docSnap = await getDoc(userDocRef);

    if (!docSnap.exists()) {
      return null;
    }

    return docSnap.data() as UserProfile;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw new Error('Failed to fetch user profile.');
  }
};

/**
 * Updates user profile (e.g. weight, distanceUnit).
 */
export const updateUserProfile = async (
  uid: string,
  data: Partial<UserProfile>
): Promise<void> => {
  try {
    const db = getFirestore();
    const userDocRef = doc(db, USERS_COLLECTION, uid);

    await updateDoc(userDocRef, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw new Error('Failed to update settings in database.');
  }
};

/**
 * Saves a completed workout document in users/{uid}/workouts/{workoutId}.
 */
export const saveWorkout = async (
  uid: string,
  workoutData: Omit<Workout, 'id'>
): Promise<Workout> => {
  try {
    const db = getFirestore();
    const workoutsColRef = collection(db, USERS_COLLECTION, uid, WORKOUTS_COLLECTION);
    const newWorkoutDocRef = doc(workoutsColRef);

    const workout: Workout = {
      ...workoutData,
      id: newWorkoutDocRef.id,
      userId: uid,
      createdAt: serverTimestamp(),
    };

    await setDoc(newWorkoutDocRef, workout);
    return workout;
  } catch (error) {
    console.error('Error saving workout to Firestore:', error);
    throw new Error('Failed to save workout data to cloud storage.');
  }
};

/**
 * Retrieves list of user's past workouts ordered by creation time descending.
 */
export const getUserWorkouts = async (uid: string): Promise<Workout[]> => {
  try {
    const db = getFirestore();
    const workoutsColRef = collection(db, USERS_COLLECTION, uid, WORKOUTS_COLLECTION);
    const q = query(workoutsColRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);

    const workouts: Workout[] = snapshot.docs.map((docSnap: QueryDocumentSnapshot) => ({
      id: docSnap.id,
      ...(docSnap.data() as Workout),
    }));

    return workouts;
  } catch (error) {
    console.error('Error fetching user workouts:', error);
    throw new Error('Failed to load workout history.');
  }
};

/**
 * Retrieves aggregate statistics for the user.
 */
export const getWorkoutStats = async (uid: string): Promise<WorkoutStats> => {
  try {
    const workouts = await getUserWorkouts(uid);
    
    let totalDistanceMeters = 0;
    let totalDurationSeconds = 0;
    let totalCalories = 0;

    workouts.forEach((w) => {
      totalDistanceMeters += w.distance || 0;
      totalDurationSeconds += w.duration || 0;
      totalCalories += w.calories || 0;
    });

    return {
      totalDistanceMeters,
      totalDurationSeconds,
      totalCalories,
      totalWorkouts: workouts.length,
      recentWorkout: workouts.length > 0 ? workouts[0] : null,
    };
  } catch (error) {
    console.error('Error fetching workout stats:', error);
    return {
      totalDistanceMeters: 0,
      totalDurationSeconds: 0,
      totalCalories: 0,
      totalWorkouts: 0,
      recentWorkout: null,
    };
  }
};
