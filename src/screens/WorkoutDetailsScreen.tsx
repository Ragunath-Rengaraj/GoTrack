import React from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../types/navigation';
import { COLORS, BORDER_RADIUS, SPACING } from '../constants/theme';
import {
  formatDistance,
  formatDuration,
  formatPace,
  formatCalories,
  formatDate,
} from '../utils/formatters';
import { StatCard } from '../components/StatCard';
import { OpenStreetMap } from '../components/OpenStreetMap';
import { SecondaryButton } from '../components/SecondaryButton';
import {
  RunIcon,
  WalkIcon,
  ClockIcon,
  SpeedometerIcon,
  FlameIcon,
} from '../components/Icons';

type Props = NativeStackScreenProps<AppStackParamList, 'WorkoutDetails'>;

export const WorkoutDetailsScreen: React.FC<Props> = ({ route, navigation }) => {
  const { workout } = route.params;
  const isRunning = workout.mode === 'running';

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

  const startPoint = workout.route && workout.route.length > 0 ? workout.route[0] : null;
  const endPoint =
    workout.route && workout.route.length > 0
      ? workout.route[workout.route.length - 1]
      : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header Badge */}
        <View style={styles.header}>
          <View
            style={[
              styles.modeBadge,
              isRunning ? styles.runningBadge : styles.walkingBadge,
            ]}
          >
            {isRunning ? (
              <RunIcon size={20} color={COLORS.white} />
            ) : (
              <WalkIcon size={20} color={COLORS.white} />
            )}
            <Text style={styles.modeBadgeText}>
              {isRunning ? 'RUNNING SESSION' : 'WALKING SESSION'}
            </Text>
          </View>
          <Text style={styles.dateText}>{formatDate(workout.createdAt)}</Text>
        </View>

        {/* Route Map */}
        {workout.route && workout.route.length > 0 ? (
          <View style={styles.mapCard}>
            <OpenStreetMap
              routePoints={workout.route}
              routeColor={isRunning ? COLORS.primary : COLORS.secondary}
            />
          </View>
        ) : null}

        {/* Statistics Grid */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Workout Metrics</Text>
          <View style={styles.statsGrid}>
            <StatCard
              label="Distance"
              value={formatDistance(workout.distance)}
              icon={<RunIcon size={18} color={COLORS.primary} />}
              highlight
            />
            <StatCard
              label="Active Duration"
              value={formatDuration(workout.duration)}
              icon={<ClockIcon size={18} color={COLORS.accentBlue} />}
            />
          </View>

          <View style={styles.statsGrid}>
            <StatCard
              label="Average Pace"
              value={formatPace(workout.pace)}
              icon={<SpeedometerIcon size={18} color={COLORS.secondary} />}
            />
            <StatCard
              label="Calories Burned"
              value={formatCalories(workout.calories)}
              icon={<FlameIcon size={18} color={COLORS.accentOrange} />}
            />
          </View>
        </View>

        <SecondaryButton
          title="Back to History"
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        />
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
  header: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.xs,
  },
  runningBadge: {
    backgroundColor: COLORS.primary,
  },
  walkingBadge: {
    backgroundColor: COLORS.secondary,
  },
  modeBadgeText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
    marginLeft: SPACING.xs,
    letterSpacing: 0.5,
  },
  dateText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  mapCard: {
    height: 240,
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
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
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    marginHorizontal: -SPACING.xs,
  },
  backButton: {
    marginTop: SPACING.md,
  },
});
