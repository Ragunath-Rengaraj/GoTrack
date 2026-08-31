import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../types/navigation';
import { RoutePoint, Workout } from '../types/workout';
import { COLORS, BORDER_RADIUS, SPACING } from '../constants/theme';
import { APP_CONSTANTS } from '../constants/appConstants';
import { getCurrentUser } from '../services/authService';
import { getUserProfile } from '../services/firestoreService';
import {
  requestLocationPermission,
  getCurrentPosition,
  startLocationWatch,
  stopLocationWatch,
} from '../services/locationService';
import { calculateDistance, isValidGpsPoint } from '../utils/distance';
import { calculateCalories } from '../utils/calories';
import {
  formatDistance,
  formatDuration,
  formatPace,
  formatCalories,
  calculatePace,
} from '../utils/formatters';
import { LoadingView } from '../components/LoadingView';
import { PrimaryButton } from '../components/PrimaryButton';
import { SecondaryButton } from '../components/SecondaryButton';
import { ErrorMessage } from '../components/ErrorMessage';
import { OpenStreetMap } from '../components/OpenStreetMap';
import {
  PlayIcon,
  PauseIcon,
  StopIcon,
  CompassIcon,
  RunIcon,
  WalkIcon,
} from '../components/Icons';

type Props = NativeStackScreenProps<AppStackParamList, 'Tracking'>;

type TrackingState = 'initializing' | 'tracking' | 'paused' | 'permission_denied' | 'error';

export const TrackingScreen: React.FC<Props> = ({ route, navigation }) => {
  const { mode } = route.params;

  // Tracking state & metrics
  const [trackingState, setTrackingState] = useState<TrackingState>('initializing');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [currentLocation, setCurrentLocation] = useState<RoutePoint | null>(null);
  const [totalDistanceMeters, setTotalDistanceMeters] = useState<number>(0);
  const [activeDurationSeconds, setActiveDurationSeconds] = useState<number>(0);
  const [currentPace, setCurrentPace] = useState<number>(0);
  const [burnedCalories, setBurnedCalories] = useState<number>(0);

  const [userWeight, setUserWeight] = useState<number>(APP_CONSTANTS.DEFAULT_WEIGHT_KG);
  const [showFinishModal, setShowFinishModal] = useState<boolean>(false);
  const [isFinishing, setIsFinishing] = useState<boolean>(false);

  // References for tracking state & refs across renders
  const watchIdRef = useRef<number | null>(null);
  const isTrackingRef = useRef<boolean>(false);
  const startTimeRef = useRef<number>(Date.now());
  const accumulatedTimeRef = useRef<number>(0);
  const lastActiveTimestampRef = useRef<number>(Date.now());
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Keep tracking mode ref to avoid stale state in callbacks
  const modeRef = useRef(mode);
  const weightRef = useRef(userWeight);
  weightRef.current = userWeight;

  // Timer tick effect using timestamps
  const startTimer = useCallback(() => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    lastActiveTimestampRef.current = Date.now();

    timerIntervalRef.current = setInterval(() => {
      if (isTrackingRef.current) {
        const now = Date.now();
        const deltaSeconds = Math.floor((now - lastActiveTimestampRef.current) / 1000);
        const newTotalDuration = accumulatedTimeRef.current + deltaSeconds;
        setActiveDurationSeconds(newTotalDuration);

        // Recalculate calories live
        const calories = calculateCalories(modeRef.current, weightRef.current, newTotalDuration);
        setBurnedCalories(calories);
      }
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  // Start continuous GPS tracking session
  const startTrackingSession = useCallback(() => {
    startTimer();

    watchIdRef.current = startLocationWatch(
      (newPoint: RoutePoint) => {
        if (!isTrackingRef.current) return;

        setRoutePoints((prevRoute) => {
          const lastPoint = prevRoute.length > 0 ? prevRoute[prevRoute.length - 1] : undefined;

          if (isValidGpsPoint(newPoint, lastPoint)) {
            setCurrentLocation(newPoint);

            let addedDistance = 0;
            if (lastPoint) {
              addedDistance = calculateDistance(
                lastPoint.latitude,
                lastPoint.longitude,
                newPoint.latitude,
                newPoint.longitude
              );
            }

            setTotalDistanceMeters((prevDist) => {
              const newTotalDist = prevDist + addedDistance;

              // Recalculate pace live
              const paceSecPerKm = calculatePace(accumulatedTimeRef.current, newTotalDist);
              setCurrentPace(paceSecPerKm);

              return newTotalDist;
            });

            return [...prevRoute, newPoint];
          }

          return prevRoute;
        });
      },
      (error) => {
        console.warn('GPS watch error during tracking:', error);
      }
    );
  }, [startTimer]);

  // Stop tracking session and clear listeners
  const stopTrackingSession = useCallback(() => {
    stopTimer();
    if (watchIdRef.current !== null) {
      stopLocationWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, [stopTimer]);

  // 1. Fetch user weight for calories computation
  useEffect(() => {
    const fetchProfile = async () => {
      const currentUser = getCurrentUser();
      if (currentUser?.uid) {
        try {
          const profile = await getUserProfile(currentUser.uid);
          if (profile?.weight) {
            setUserWeight(profile.weight);
          }
        } catch (e) {
          console.warn('Failed to load profile weight:', e);
        }
      }
    };
    fetchProfile();
  }, []);

  // 2. Initialize tracking & location permissions
  useEffect(() => {
    let isMounted = true;

    const initLocation = async () => {
      const hasPermission = await requestLocationPermission();
      if (!hasPermission) {
        if (isMounted) {
          setTrackingState('permission_denied');
        }
        return;
      }

      try {
        const initialPos = await getCurrentPosition();
        if (isMounted) {
          setCurrentLocation(initialPos);
          setRoutePoints([initialPos]);
          setTrackingState('tracking');
          isTrackingRef.current = true;
          startTimeRef.current = Date.now();
          lastActiveTimestampRef.current = Date.now();

          // Start GPS watch & timer
          startTrackingSession();
        }
      } catch {
        if (isMounted) {
          setErrorMessage('Could not acquire GPS position. Please ensure location services are enabled.');
          setTrackingState('error');
        }
      }
    };

    initLocation();

    return () => {
      isMounted = false;
      stopTrackingSession();
    };
  }, [startTrackingSession, stopTrackingSession]);

  // Pause tracking action
  const handlePause = () => {
    if (trackingState !== 'tracking') return;

    // Accumulate current duration before pausing
    const now = Date.now();
    const elapsedSinceLastActive = Math.floor((now - lastActiveTimestampRef.current) / 1000);
    accumulatedTimeRef.current += elapsedSinceLastActive;

    isTrackingRef.current = false;
    stopTimer();
    setTrackingState('paused');
  };

  // Resume tracking action
  const handleResume = () => {
    if (trackingState !== 'paused') return;

    isTrackingRef.current = true;
    lastActiveTimestampRef.current = Date.now();
    setTrackingState('tracking');
    startTimer();
  };

  // Trigger finish confirmation modal
  const handlePressFinish = () => {
    if (trackingState === 'tracking') {
      handlePause();
    }
    setShowFinishModal(true);
  };

  // Confirm and finish workout
  const handleConfirmFinish = () => {
    if (isFinishing) return;
    setIsFinishing(true);

    stopTrackingSession();
    setShowFinishModal(false);

    // Compute final pace and calories
    const finalPace = calculatePace(activeDurationSeconds, totalDistanceMeters);
    const finalCalories = calculateCalories(mode, userWeight, activeDurationSeconds);

    const completedWorkout: Workout = {
      mode,
      distance: totalDistanceMeters,
      duration: activeDurationSeconds,
      pace: finalPace,
      calories: finalCalories,
      route: routePoints,
      startedAt: new Date(startTimeRef.current),
      finishedAt: new Date(),
      createdAt: new Date(),
    };

    navigation.replace('Summary', { workout: completedWorkout });
  };

  // Handle Location Permission Denied State
  if (trackingState === 'permission_denied') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.stateContainer}>
          <View style={styles.iconCircle}>
            <CompassIcon size={48} color={COLORS.accentRed} />
          </View>
          <Text style={styles.stateTitle}>Location Permission Required</Text>
          <Text style={styles.stateDescription}>
            GoTrack requires access to your device GPS location to track your route, distance, speed, and workout stats accurately.
          </Text>
          <PrimaryButton
            title="Grant Permission"
            onPress={async () => {
              setTrackingState('initializing');
              const granted = await requestLocationPermission();
              if (!granted) setTrackingState('permission_denied');
            }}
            style={styles.actionButton}
          />
          <SecondaryButton
            title="Return to Home"
            onPress={() => navigation.navigate('Home')}
            style={styles.secondaryActionButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  // Handle GPS Error State
  if (trackingState === 'error') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.stateContainer}>
          <ErrorMessage
            message={errorMessage || 'Unable to connect to GPS location services.'}
          />
          <SecondaryButton
            title="Return to Home"
            onPress={() => navigation.navigate('Home')}
            style={styles.secondaryActionButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  // Initializing state
  if (trackingState === 'initializing' || !currentLocation) {
    return (
      <LoadingView message="Acquiring satellite GPS signal..." />
    );
  }

  const isRunning = mode === 'running';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header HUD */}
        <View style={styles.headerBar}>
          <View style={styles.modeBadge}>
            {isRunning ? (
              <RunIcon size={18} color={COLORS.primary} />
            ) : (
              <WalkIcon size={18} color={COLORS.secondary} />
            )}
            <Text style={styles.modeBadgeText}>
              {isRunning ? 'RUNNING' : 'WALKING'}
            </Text>
          </View>
          {trackingState === 'paused' && (
            <View style={styles.pausedStatusBadge}>
              <Text style={styles.pausedStatusText}>PAUSED</Text>
            </View>
          )}
        </View>

        {/* Live Interactive Map View */}
        <View style={styles.mapContainer}>
          <OpenStreetMap
            routePoints={routePoints}
            currentLocation={currentLocation}
            routeColor={isRunning ? COLORS.primary : COLORS.secondary}
            followUser={trackingState === 'tracking'}
          />
        </View>

        {/* High Visibility Workout HUD Dashboard */}
        <View style={styles.hudContainer}>
          {/* Main Large Metrics: Distance & Duration */}
          <View style={styles.primaryMetricsRow}>
            <View style={styles.primaryMetricItem}>
              <Text style={styles.metricLabel}>DISTANCE</Text>
              <Text style={styles.largeMetricValue}>
                {formatDistance(totalDistanceMeters)}
              </Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.primaryMetricItem}>
              <Text style={styles.metricLabel}>DURATION</Text>
              <Text style={styles.largeMetricValue}>
                {formatDuration(activeDurationSeconds)}
              </Text>
            </View>
          </View>

          {/* Secondary Metrics: Pace & Calories */}
          <View style={styles.secondaryMetricsRow}>
            <View style={styles.secondaryMetricItem}>
              <Text style={styles.metricLabel}>PACE</Text>
              <Text style={styles.secondaryMetricValue}>
                {formatPace(currentPace)}
              </Text>
            </View>
            <View style={styles.secondaryMetricItem}>
              <Text style={styles.metricLabel}>CALORIES</Text>
              <Text style={styles.secondaryMetricValue}>
                {formatCalories(burnedCalories)}
              </Text>
            </View>
          </View>

          {/* Workout Action Controls */}
          <View style={styles.controlsRow}>
            {trackingState === 'tracking' ? (
              <TouchableOpacity
                activeOpacity={0.8}
                style={[styles.controlBtn, styles.pauseBtn]}
                onPress={handlePause}
              >
                <PauseIcon size={24} color={COLORS.white} />
                <Text style={styles.controlBtnText}>PAUSE</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                activeOpacity={0.8}
                style={[styles.controlBtn, styles.resumeBtn]}
                onPress={handleResume}
              >
                <PlayIcon size={24} color={COLORS.white} />
                <Text style={styles.controlBtnText}>RESUME</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.controlBtn, styles.finishBtn]}
              onPress={handlePressFinish}
            >
              <StopIcon size={22} color={COLORS.white} />
              <Text style={styles.controlBtnText}>FINISH</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Finish Confirmation Modal */}
        <Modal
          visible={showFinishModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowFinishModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Complete Workout?</Text>
              <Text style={styles.modalDescription}>
                Are you ready to end your current workout and save your session statistics?
              </Text>

              <View style={styles.modalSummaryBox}>
                <Text style={styles.modalSummaryText}>
                  Distance: {formatDistance(totalDistanceMeters)}
                </Text>
                <Text style={styles.modalSummaryText}>
                  Duration: {formatDuration(activeDurationSeconds)}
                </Text>
              </View>

              <View style={styles.modalActions}>
                <SecondaryButton
                  title="Resume Workout"
                  onPress={() => {
                    setShowFinishModal(false);
                    handleResume();
                  }}
                  style={styles.modalSecondaryBtn}
                />
                <PrimaryButton
                  title="Finish & Save"
                  onPress={handleConfirmFinish}
                  loading={isFinishing}
                  variant="primary"
                  style={styles.modalPrimaryBtn}
                />
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.background,
    zIndex: 10,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
    marginLeft: SPACING.xs,
    letterSpacing: 1,
  },
  pausedStatusBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.accentOrange,
  },
  pausedStatusText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.accentOrange,
    letterSpacing: 1,
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFill,
  },
  mapAttribution: {
    position: 'absolute',
    right: SPACING.xs,
    bottom: SPACING.xs,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    color: '#1F2937',
    fontSize: 10,
    paddingHorizontal: 3,
    paddingVertical: 2,
  },
  hudContainer: {
    backgroundColor: COLORS.mapOverlayBg,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  primaryMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  primaryMetricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 1,
    marginBottom: 2,
  },
  largeMetricValue: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 0.5,
  },
  secondaryMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryMetricItem: {
    alignItems: 'center',
  },
  secondaryMetricValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controlBtn: {
    flex: 1,
    height: 54,
    borderRadius: BORDER_RADIUS.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: SPACING.xs,
  },
  pauseBtn: {
    backgroundColor: COLORS.accentOrange,
  },
  resumeBtn: {
    backgroundColor: COLORS.primary,
  },
  finishBtn: {
    backgroundColor: COLORS.accentRed,
  },
  controlBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.white,
    marginLeft: SPACING.xs,
    letterSpacing: 0.5,
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  stateTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  stateDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  actionButton: {
    width: '100%',
    marginBottom: SPACING.md,
  },
  secondaryActionButton: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlayBg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  modalDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  modalSummaryBox: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  modalSummaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginVertical: 2,
  },
  modalActions: {
    flexDirection: 'column',
  },
  modalSecondaryBtn: {
    marginBottom: SPACING.sm,
  },
  modalPrimaryBtn: {
    height: 52,
  },
});
