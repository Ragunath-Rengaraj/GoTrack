import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { AppStackParamList } from '../types/navigation';
import { Workout } from '../types/workout';
import { COLORS, SPACING } from '../constants/theme';
import { getCurrentUser } from '../services/authService';
import { getUserWorkouts } from '../services/firestoreService';
import { WorkoutCard } from '../components/WorkoutCard';
import { EmptyState } from '../components/EmptyState';
import { LoadingView } from '../components/LoadingView';
import { ErrorMessage } from '../components/ErrorMessage';
import { HistoryIcon } from '../components/Icons';

type Props = NativeStackScreenProps<AppStackParamList, 'History'>;

export const HistoryScreen: React.FC<Props> = ({ navigation }) => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchWorkouts = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setErrorMessage(null);

    const currentUser = getCurrentUser();
    if (currentUser?.uid) {
      try {
        const data = await getUserWorkouts(currentUser.uid);
        setWorkouts(data);
      } catch (err: any) {
        console.error('Fetch workouts error:', err);
        setErrorMessage(err.message || 'Failed to load workout history.');
      }
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchWorkouts();
    }, [fetchWorkouts])
  );

  const renderWorkoutItem = ({ item }: { item: Workout }) => (
    <WorkoutCard
      workout={item}
      onPress={() => navigation.navigate('WorkoutDetails', { workout: item })}
    />
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Workout History</Text>
          <Text style={styles.headerSubtitle}>
            {workouts.length} recorded session{workouts.length === 1 ? '' : 's'}
          </Text>
        </View>

        {loading && !refreshing ? (
          <LoadingView message="Loading workout history..." fullScreen={false} />
        ) : errorMessage ? (
          <View style={styles.errorContainer}>
            <ErrorMessage message={errorMessage} onRetry={() => fetchWorkouts(true)} />
          </View>
        ) : (
          <FlatList
            data={workouts}
            keyExtractor={(item, index) => item.id || `workout-${index}`}
            renderItem={renderWorkoutItem}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchWorkouts(true)}
                tintColor={COLORS.primary}
                colors={[COLORS.primary]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                title="No Workouts Found"
                description="You haven't recorded any running or walking sessions yet. Start your first workout from the Home screen!"
                actionTitle="Go to Home"
                onAction={() => navigation.navigate('Home')}
                icon={<HistoryIcon size={40} color={COLORS.primary} />}
              />
            }
          />
        )}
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
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  errorContainer: {
    padding: SPACING.lg,
  },
});
