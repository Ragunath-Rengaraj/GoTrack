import { WorkoutMode } from '../types/workout';
import { APP_CONSTANTS } from '../constants/appConstants';

/**
 * Calculates estimated burned calories using MET formula:
 * Calories (kcal) = MET * weight (kg) * duration (hours)
 */
export const calculateCalories = (
  mode: WorkoutMode,
  weightKg: number,
  durationSeconds: number
): number => {
  if (!weightKg || weightKg <= 0 || !durationSeconds || durationSeconds <= 0) {
    return 0;
  }

  const met =
    mode === 'running'
      ? APP_CONSTANTS.MET_RUNNING
      : APP_CONSTANTS.MET_WALKING;

  const durationHours = durationSeconds / 3600;
  const burnedKcal = met * weightKg * durationHours;

  return Math.round(burnedKcal);
};
