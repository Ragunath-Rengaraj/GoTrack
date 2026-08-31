import { RoutePoint } from '../types/workout';
import { APP_CONSTANTS } from '../constants/appConstants';

/**
 * Calculates Haversine distance between two geographic points in meters.
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Validates whether a new GPS point is reasonable to add to route.
 * Filters out extreme GPS noise/jumps.
 */
export const isValidGpsPoint = (
  newPoint: RoutePoint,
  lastPoint?: RoutePoint
): boolean => {
  if (!newPoint || typeof newPoint.latitude !== 'number' || typeof newPoint.longitude !== 'number') {
    return false;
  }
  if (isNaN(newPoint.latitude) || isNaN(newPoint.longitude)) {
    return false;
  }
  if (newPoint.latitude === 0 && newPoint.longitude === 0) {
    return false;
  }

  if (!lastPoint) {
    return true;
  }

  const distMeters = calculateDistance(
    lastPoint.latitude,
    lastPoint.longitude,
    newPoint.latitude,
    newPoint.longitude
  );

  // If timestamps exist, check speed
  if (newPoint.timestamp && lastPoint.timestamp && newPoint.timestamp > lastPoint.timestamp) {
    const timeDeltaSeconds = (newPoint.timestamp - lastPoint.timestamp) / 1000;
    if (timeDeltaSeconds > 0) {
      const calculatedSpeed = distMeters / timeDeltaSeconds; // m/s
      if (calculatedSpeed > APP_CONSTANTS.GPS_MAX_SPEED_MPS) {
        return false; // Skip unreasonably fast jump (e.g. GPS teleportation)
      }
    }
  }

  return true;
};

/**
 * Calculates total accumulated distance for an array of route points in meters.
 */
export const calculateTotalDistance = (route: RoutePoint[]): number => {
  if (!route || route.length < 2) return 0;
  let totalMeters = 0;
  for (let i = 1; i < route.length; i++) {
    totalMeters += calculateDistance(
      route[i - 1].latitude,
      route[i - 1].longitude,
      route[i].latitude,
      route[i].longitude
    );
  }
  return totalMeters;
};
