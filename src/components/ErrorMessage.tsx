import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BORDER_RADIUS, SPACING } from '../constants/theme';
import { SecondaryButton } from './SecondaryButton';

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
  retryTitle?: string;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  onRetry,
  retryTitle = 'Try Again',
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{message}</Text>
      {onRetry && (
        <SecondaryButton
          title={retryTitle}
          onPress={onRetry}
          style={styles.retryButton}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    padding: SPACING.md,
    marginVertical: SPACING.sm,
    alignItems: 'center',
  },
  text: {
    color: '#FCA5A5',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  retryButton: {
    marginTop: SPACING.xs,
    height: 40,
    backgroundColor: 'transparent',
    borderColor: '#EF4444',
  },
});
