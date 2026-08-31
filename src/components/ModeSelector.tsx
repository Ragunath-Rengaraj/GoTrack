import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { WorkoutMode } from '../types/workout';
import { COLORS, BORDER_RADIUS, SPACING } from '../constants/theme';
import { RunIcon, WalkIcon } from './Icons';

interface ModeSelectorProps {
  selectedMode: WorkoutMode;
  onSelectMode: (mode: WorkoutMode) => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  selectedMode,
  onSelectMode,
}) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        activeOpacity={0.8}
        style={[
          styles.option,
          selectedMode === 'running' && styles.selectedRunningOption,
        ]}
        onPress={() => onSelectMode('running')}
      >
        <RunIcon
          size={22}
          color={selectedMode === 'running' ? COLORS.white : COLORS.textSecondary}
        />
        <Text
          style={[
            styles.label,
            selectedMode === 'running' && styles.selectedText,
          ]}
        >
          Running
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.8}
        style={[
          styles.option,
          selectedMode === 'walking' && styles.selectedWalkingOption,
        ]}
        onPress={() => onSelectMode('walking')}
      >
        <WalkIcon
          size={22}
          color={selectedMode === 'walking' ? COLORS.white : COLORS.textSecondary}
        />
        <Text
          style={[
            styles.label,
            selectedMode === 'walking' && styles.selectedText,
          ]}
        >
          Walking
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  option: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.lg,
  },
  selectedRunningOption: {
    backgroundColor: COLORS.primary,
  },
  selectedWalkingOption: {
    backgroundColor: COLORS.secondary,
  },
  label: {
    marginLeft: SPACING.xs,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  selectedText: {
    color: COLORS.white,
  },
});
