import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { AppStackParamList } from '../types/navigation';
import { WorkoutMode, WorkoutStats, Workout } from '../types/workout';
import { UserProfile } from '../types/auth';
import { COLORS, BORDER_RADIUS, SPACING } from '../constants/theme';
import { getCurrentUser } from '../services/authService';
import { getUserProfile, getWorkoutStats } from '../services/firestoreService';
import { formatDistance, formatDuration } from '../utils/formatters';
import { ModeSelector } from '../components/ModeSelector';
import { PrimaryButton } from '../components/PrimaryButton';
import { SecondaryButton } from '../components/SecondaryButton';
import { StatCard } from '../components/StatCard';
import { WorkoutCard } from '../components/WorkoutCard';
import { EmptyState } from '../components/EmptyState';
import { LoadingView } from '../components/LoadingView';
import {
  SettingsIcon,
  HistoryIcon,
  RunIcon,
  FlameIcon,
  ClockIcon,
} from '../components/Icons';

type Props = NativeStackScreenProps<AppStackParamList, 'Home'>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const [selectedMode, setSelectedMode] = useState<WorkoutMode>('running');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);

    const currentUser = getCurrentUser();
    if (currentUser?.uid) {
      try {
        const [userProfile, workoutStats] = await Promise.all([
          getUserProfile(currentUser.uid),
          getWorkoutStats(currentUser.uid),
        ]);

        if (userProfile) {
          setProfile(userProfile);
        } else {
          setProfile({
            uid: currentUser.uid,
            name: currentUser.displayName || 'Runner',
            email: currentUser.email || '',
            weight: 70,
            createdAt: new Date(),
          });
        }

        setStats(workoutStats);
      } catch (error) {
        console.warn('Error loading home data:', error);
      }
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleStartWorkout = () => {
    navigation.navigate('Tracking', { mode: selectedMode });
  };

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good Morning';
    if (hours < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  if (loading && !refreshing) {
    return <LoadingView message="Getting ready..." />;
  }

  const isRunning = selectedMode === 'running';
  const userName = profile?.name ? profile.name.split(' ')[0] : 'Athlete';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Header Bar */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingText}>{getGreeting()},</Text>
            <Text style={styles.nameText}>{userName} 👋</Text>
          </View>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => navigation.navigate('Settings')}
          >
            <SettingsIcon size={22} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        {/* Workout Mode Selector Card */}
        <View style={styles.workoutCard}>
          <Text style={styles.sectionTitle}>Select Workout Mode</Text>
          <ModeSelector
            selectedMode={selectedMode}
            onSelectMode={setSelectedMode}
          />

          <PrimaryButton
            title={isRunning ? 'Start Run 🏃‍♂️' : 'Start Walk 🚶‍♂️'}
            onPress={handleStartWorkout}
            variant={isRunning ? 'primary' : 'secondary'}
            style={styles.startButton}
          />
        </View>

        {/* Stats Overview */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Your Overview</Text>
          <View style={styles.statsGrid}>
            <StatCard
              label="Total Distance"
              value={formatDistance(stats?.totalDistanceMeters || 0)}
              icon={<RunIcon size={18} color={COLORS.primary} />}
              highlight
            />
            <StatCard
              label="Workouts"
              value={`${stats?.totalWorkouts || 0}`}
              icon={<ClockIcon size={18} color={COLORS.accentBlue} />}
            />
          </View>
          <View style={styles.statsGrid}>
            <StatCard
              label="Total Calories"
              value={`${stats?.totalCalories || 0}`}
              unit="kcal"
              icon={<FlameIcon size={18} color={COLORS.accentOrange} />}
            />
            <StatCard
              label="Total Time"
              value={formatDuration(stats?.totalDurationSeconds || 0)}
              icon={<ClockIcon size={18} color={COLORS.secondary} />}
            />
          </View>
        </View>

        {/* Recent Workout or Empty State */}
        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate('History')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>

          {stats?.recentWorkout ? (
            <WorkoutCard
              workout={stats.recentWorkout}
              onPress={() =>
                navigation.navigate('WorkoutDetails', {
                  workout: stats.recentWorkout as Workout,
                })
              }
            />
          ) : (
            <EmptyState
              title="No workouts recorded yet"
              description="Select Running or Walking above to start your first session and track your progress!"
              actionTitle={isRunning ? 'Start Run Now' : 'Start Walk Now'}
              onAction={handleStartWorkout}
            />
          )}
        </View>

        {/* Secondary Action: History */}
        <SecondaryButton
          title="View Full Workout History"
          onPress={() => navigation.navigate('History')}
          icon={<HistoryIcon size={20} color={COLORS.text} />}
          style={styles.historyButton}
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
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
    paddingTop: SPACING.xs,
  },
  greetingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  nameText: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  workoutCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  startButton: {
    marginTop: SPACING.lg,
    height: 56,
  },
  statsSection: {
    marginBottom: SPACING.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    marginHorizontal: -SPACING.xs,
  },
  recentSection: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  historyButton: {
    marginTop: SPACING.xs,
  },
});
