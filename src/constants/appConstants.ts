export const APP_CONSTANTS = {
  APP_NAME: 'GoTrack',
  DEFAULT_WEIGHT_KG: 70,
  DEFAULT_DISTANCE_UNIT: 'km' as const,
  
  // MET values for calorie computation
  MET_RUNNING: 9.8,
  MET_WALKING: 3.8,
  
  // Location GPS config defaults
  GPS_UPDATE_INTERVAL_MS: 2000,
  GPS_FASTEST_INTERVAL_MS: 1000,
  GPS_DISTANCE_FILTER_METERS: 5,
  GPS_MAX_ACCURACY_THRESHOLD_METERS: 30, // ignore fixes with accuracy worse than 30m
  GPS_MAX_SPEED_MPS: 15, // ~54 km/h max speed filter for running/walking
  
  STORAGE_KEYS: {
    DISTANCE_UNIT: '@gotrack_distance_unit',
    LAST_WORKOUT_MODE: '@gotrack_last_mode',
  },
};
