import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../types/navigation';
import { COLORS, BORDER_RADIUS, SPACING } from '../constants/theme';
import { getCurrentUser } from '../services/authService';
import { saveWorkout } from '../services/firestoreService';
import {
  formatDistance,
  formatDuration,
  formatPace,
  formatCalories,
} from '../utils/formatters';
import { PrimaryButton } from '../components/PrimaryButton';
import { SecondaryButton } from '../components/SecondaryButton';
import { ErrorMessage } from '../components/ErrorMessage';
import { StatCard } from '../components/StatCard';
import { OpenStreetMap } from '../components/OpenStreetMap';
import {
  RunIcon,
  WalkIcon,
  CheckIcon,
  FlameIcon,
  ClockIcon,
  SpeedometerIcon,
} from '../components/Icons';

type Props = NativeStackScreenProps<AppStackParamList, 'Summary'>;

export const SummaryScreen: React.FC<Props> = ({ route, navigation }) => {
  const { workout } = route.params;
  const isRunning = workout.mode === 'running';

  const [savingState, setSavingState] = useState<'saving' | 'saved' | 'error'>('saving');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSaveWorkout = useCallback(async () => {
    setSavingState('saving');
    setErrorMessage(null);

    const currentUser = getCurrentUser();
    if (!currentUser?.uid) {
      setSavingState('error');
      setErrorMessage('User session expired. Could not save to database.');
      return;
    }

    try {
      await saveWorkout(currentUser.uid, {
        mode: workout.mode,
        distance: workout.distance,
        duration: workout.duration,
        pace: workout.pace,
        calories: workout.calories,
        route: workout.route,
        startedAt: workout.startedAt,
        finishedAt: workout.finishedAt,
        createdAt: new Date(),
      });
      setSavingState('saved');
    } catch (err: any) {
      console.error('Save workout error:', err);
      setSavingState('error');
      setErrorMessage(err.message || 'Failed to save workout to cloud.');
    }
  }, [workout]);

  useEffect(() => {
    handleSaveWorkout();
  }, [handleSaveWorkout]);

  // Compute map bounding region to fit route nicely
  const getInitialRegion = () => {
    if (!workout.route || workout.route.length === 0) {
      return {
        latitude: 37.78825,
        longitude: -122.4324,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
    }

    let minLat = workout.route[0].latitude;
    let maxLat = workout.route[0].latitude;
    let minLng = workout.route[0].longitude;
    let maxLng = workout.route[0].longitude;

    workout.route.forEach((pt) => {
      minLat = Math.min(minLat, pt.latitude);
      maxLat = Math.max(maxLat, pt.latitude);
      minLng = Math.min(minLng, pt.longitude);
      maxLng = Math.max(maxLng, pt.longitude);
    });

    const midLat = (minLat + maxLat) / 2;
    const midLng = (minLng + maxLng) / 2;
    const latDelta = Math.max(0.005, (maxLat - minLat) * 1.4);
    const lngDelta = Math.max(0.005, (maxLng - minLng) * 1.4);

    return {
      latitude: midLat,
      longitude: midLng,
      latitudeDelta: latDelta,
      longitudeDelta: lngDelta,
    };
  };

  const startPoint = workout.route.length > 0 ? workout.route[0] : null;
  const endPoint = workout.route.length > 0 ? workout.route[workout.route.length - 1] : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Banner */}
        <View style={styles.banner}>
          <View style={styles.checkBadge}>
            <CheckIcon size={32} color={COLORS.white} />
          </View>
          <Text style={styles.bannerTitle}>Workout Complete!</Text>
          <View style={styles.modePill}>
            {isRunning ? (
              <RunIcon size={16} color={COLORS.primary} />
            ) : (
              <WalkIcon size={16} color={COLORS.secondary} />
            )}
            <Text style={styles.modePillText}>
              {isRunning ? 'RUNNING SESSION' : 'WALKING SESSION'}
            </Text>
          </View>

          {/* Cloud Save Status Indicator */}
          <View style={styles.saveStatusContainer}>
            {savingState === 'saving' && (
              <View style={styles.savingRow}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.savingText}>Saving session to Firestore...</Text>
              </View>
            )}

            {savingState === 'saved' && (
              <View style={styles.savedRow}>
                <CheckIcon size={16} color={COLORS.primary} />
                <Text style={styles.savedText}>Saved to Cloud</Text>
              </View>
            )}

            {savingState === 'error' && (
              <ErrorMessage
                message={errorMessage || 'Failed to sync with cloud.'}
                onRetry={handleSaveWorkout}
                retryTitle="Retry Save"
              />
            )}
          </View>
        </View>

        {/* Route Map Preview */}
        {workout.route.length > 0 && (
          <View style={styles.mapContainer}>
            <Text style={styles.sectionTitle}>Route Map</Text>
            <View style={styles.mapWrapper}>
              <OpenStreetMap
                routePoints={workout.route}
                routeColor={isRunning ? COLORS.primary : COLORS.secondary}
              />
            </View>
          </View>
        )}

        {/* Workout Stats Grid */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Performance Summary</Text>
          <View style={styles.statsGrid}>
            <StatCard
              label="Distance"
              value={formatDistance(workout.distance)}
              icon={<RunIcon size={18} color={COLORS.primary} />}
              highlight
            />
            <StatCard
              label="Duration"
              value={formatDuration(workout.duration)}
              icon={<ClockIcon size={18} color={COLORS.accentBlue} />}
            />
          </View>
          <View style={styles.statsGrid}>
            <StatCard
              label="Avg Pace"
              value={formatPace(workout.pace)}
              icon={<SpeedometerIcon size={18} color={COLORS.secondary} />}
            />
            <StatCard
              label="Calories"
              value={formatCalories(workout.calories)}
              icon={<FlameIcon size={18} color={COLORS.accentOrange} />}
            />
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <PrimaryButton
            title="Done"
            onPress={() => navigation.navigate('Home')}
            style={styles.doneBtn}
          />
          <SecondaryButton
            title="View History"
            onPress={() => navigation.navigate('History')}
            style={styles.historyBtn}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  banner: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  checkBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    elevation: 4,
  },
  bannerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginTop: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginLeft: SPACING.xs,
    letterSpacing: 0.5,
  },
  saveStatusContainer: {
    marginTop: SPACING.sm,
    alignItems: 'center',
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  savingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginLeft: SPACING.xs,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.md,
  },
  savedText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginLeft: 4,
  },
  mapContainer: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  mapWrapper: {
    height: 200,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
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
  statsSection: {
    marginBottom: SPACING.xl,
  },
  statsGrid: {
    flexDirection: 'row',
    marginHorizontal: -SPACING.xs,
  },
  actionsContainer: {
    marginTop: SPACING.sm,
  },
  doneBtn: {
    marginBottom: SPACING.md,
  },
  historyBtn: {},
});
