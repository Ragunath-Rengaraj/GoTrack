export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  weight: number; // in kg
  distanceUnit?: 'km' | 'miles';
  createdAt: any;
  updatedAt?: any;
}
