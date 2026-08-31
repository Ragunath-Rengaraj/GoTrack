import { Workout, WorkoutMode } from './workout';

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};

export type AppStackParamList = {
  Home: undefined;
  Tracking: { mode: WorkoutMode };
  Summary: { workout: Workout };
  History: undefined;
  WorkoutDetails: { workout: Workout };
  Settings: undefined;
};

export type RootStackParamList = AuthStackParamList & AppStackParamList;
