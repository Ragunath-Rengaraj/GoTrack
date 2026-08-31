/**
 * Formats distance in meters to a display string (km or mi).
 */
export const formatDistance = (
  meters: number,
  unit: 'km' | 'miles' = 'km'
): string => {
  if (!meters || meters <= 0) {
    return unit === 'miles' ? '0.00 mi' : '0.00 km';
  }
  if (unit === 'miles') {
    const miles = meters / 1609.344;
    return `${miles.toFixed(2)} mi`;
  }
  const km = meters / 1000;
  return `${km.toFixed(2)} km`;
};

/**
 * Formats duration in seconds into HH:MM:SS or MM:SS format.
 */
export const formatDuration = (totalSeconds: number): string => {
  if (!totalSeconds || totalSeconds < 0 || isNaN(totalSeconds)) {
    return '00:00';
  }

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  const pad = (n: number) => n.toString().padStart(2, '0');

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  return `${pad(minutes)}:${pad(seconds)}`;
};

/**
 * Calculates average pace (seconds per km) from total active duration (seconds) and distance (meters).
 */
export const calculatePace = (
  durationSeconds: number,
  distanceMeters: number
): number => {
  if (!distanceMeters || distanceMeters <= 0 || !durationSeconds || durationSeconds <= 0) {
    return 0;
  }
  const distanceKm = distanceMeters / 1000;
  return Math.round(durationSeconds / distanceKm);
};

/**
 * Formats pace in seconds per kilometer to MM:SS /km.
 */
export const formatPace = (secondsPerKm: number): string => {
  if (!secondsPerKm || secondsPerKm <= 0 || !isFinite(secondsPerKm)) {
    return '--:-- /km';
  }

  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = Math.floor(secondsPerKm % 60);

  // Filter out unrealistically huge pace numbers (e.g. > 99 mins/km)
  if (minutes > 99) {
    return '--:-- /km';
  }

  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(minutes)}:${pad(seconds)} /km`;
};

/**
 * Formats calories burned to display string.
 */
export const formatCalories = (kcal: number): string => {
  if (!kcal || kcal <= 0) return '0 kcal';
  return `${Math.round(kcal)} kcal`;
};

/**
 * Formats Firestore timestamp or Date object into human-readable string.
 */
export const formatDate = (dateOrTimestamp: any): string => {
  if (!dateOrTimestamp) return '';

  let date: Date;
  if (dateOrTimestamp.toDate && typeof dateOrTimestamp.toDate === 'function') {
    date = dateOrTimestamp.toDate();
  } else if (dateOrTimestamp instanceof Date) {
    date = dateOrTimestamp;
  } else if (typeof dateOrTimestamp === 'number') {
    date = new Date(dateOrTimestamp);
  } else {
    return '';
  }

  const day = date.getDate();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const year = date.getFullYear();

  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');

  return `${day} ${month} ${year}, ${hours}:${minutes}`;
};
