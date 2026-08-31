import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation, { GeoPosition, GeoError } from 'react-native-geolocation-service';
import { APP_CONSTANTS } from '../constants/appConstants';
import { RoutePoint } from '../types/workout';

/**
 * Requests location permission for foreground tracking on Android/iOS.
 */
export const requestLocationPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'ios') {
    const auth = await Geolocation.requestAuthorization('whenInUse');
    return auth === 'granted';
  }

  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission Required',
          message:
            'GoTrack needs access to your GPS location to track your distance, speed, route, and workout statistics in real-time.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'Grant Permission',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn('Location permission request error:', err);
      return false;
    }
  }

  return true;
};

/**
 * Retrieves initial/one-time current GPS position.
 */
export const getCurrentPosition = (): Promise<RoutePoint> => {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (position: GeoPosition) => {
        const routePoint: RoutePoint = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          altitude: position.coords.altitude,
          speed: position.coords.speed,
          timestamp: position.timestamp,
        };
        resolve(routePoint);
      },
      (error: GeoError) => {
        console.warn('Geolocation getCurrentPosition error:', error);
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );
  });
};

/**
 * Continuous GPS location listener.
 */
export const startLocationWatch = (
  onLocation: (point: RoutePoint) => void,
  onError?: (error: GeoError) => void
): number => {
  return Geolocation.watchPosition(
    (position: GeoPosition) => {
      // Filter fixes with very low accuracy if present
      if (
        position.coords.accuracy &&
        position.coords.accuracy > APP_CONSTANTS.GPS_MAX_ACCURACY_THRESHOLD_METERS
      ) {
        return; // Ignore inaccurate fix
      }

      const routePoint: RoutePoint = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        altitude: position.coords.altitude,
        speed: position.coords.speed,
        timestamp: position.timestamp,
      };

      onLocation(routePoint);
    },
    (error: GeoError) => {
      console.warn('Geolocation watchPosition error:', error);
      if (onError) onError(error);
    },
    {
      enableHighAccuracy: true,
      distanceFilter: APP_CONSTANTS.GPS_DISTANCE_FILTER_METERS,
      interval: APP_CONSTANTS.GPS_UPDATE_INTERVAL_MS,
      fastestInterval: APP_CONSTANTS.GPS_FASTEST_INTERVAL_MS,
      forceRequestLocation: true,
      showLocationDialog: true,
    }
  );
};

/**
 * Clears active GPS location watch subscription.
 */
export const stopLocationWatch = (watchId: number): void => {
  if (watchId !== undefined && watchId !== null) {
    Geolocation.clearWatch(watchId);
  }
};
