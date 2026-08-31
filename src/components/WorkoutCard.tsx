import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Workout } from '../types/workout';
import { COLORS, BORDER_RADIUS, SPACING } from '../constants/theme';
import {
  formatDistance,
  formatDuration,
  formatPace,
  formatCalories,
  formatDate,
} from '../utils/formatters';
import { RunIcon, WalkIcon, ChevronRightIcon } from './Icons';

interface WorkoutCardProps {
  workout: Workout;
  onPress?: () => void;
}

export const WorkoutCard: React.FC<WorkoutCardProps> = ({ workout, onPress }) => {
  const isRunning = workout.mode === 'running';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={!onPress}
      style={styles.card}
    >
      <View style={styles.header}>
        <View style={styles.modeContainer}>
          <View
            style={[
              styles.iconBadge,
              isRunning ? styles.runningBadge : styles.walkingBadge,
            ]}
          >
            {isRunning ? (
              <RunIcon size={18} color={COLORS.white} />
            ) : (
              <WalkIcon size={18} color={COLORS.white} />
            )}
          </View>
          <View>
            <Text style={styles.modeTitle}>
              {isRunning ? 'Running' : 'Walking'}
            </Text>
            <Text style={styles.dateText}>{formatDate(workout.createdAt)}</Text>
          </View>
        </View>
        {onPress && <ChevronRightIcon size={20} color={COLORS.textMuted} />}
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Distance</Text>
          <Text style={styles.statValue}>
            {formatDistance(workout.distance)}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Time</Text>
          <Text style={styles.statValue}>
            {formatDuration(workout.duration)}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Pace</Text>
          <Text style={styles.statValue}>{formatPace(workout.pace)}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Calories</Text>
          <Text style={styles.statValue}>
            {formatCalories(workout.calories)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  modeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  runningBadge: {
    backgroundColor: COLORS.primary,
  },
  walkingBadge: {
    backgroundColor: COLORS.secondary,
  },
  modeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.border,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
});
