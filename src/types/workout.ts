export type WorkoutMode = 'running' | 'walking';

export interface RoutePoint {
  latitude: number;
  longitude: number;
  altitude?: number | null;
  speed?: number | null;
  timestamp?: number;
}

export interface Workout {
  id?: string;
  userId?: string;
  mode: WorkoutMode;
  distance: number; // Stored in meters
  duration: number; // Active workout duration in seconds
  pace: number;     // Average pace in seconds per kilometer
  calories: number; // Calculated kcal
  route: RoutePoint[];
  startedAt: any;   // Timestamp
  finishedAt: any;  // Timestamp
  createdAt: any;   // Firestore Server Timestamp
}

export interface WorkoutStats {
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  totalCalories: number;
  totalWorkouts: number;
  recentWorkout?: Workout | null;
}
