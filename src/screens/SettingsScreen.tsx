import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppStackParamList } from '../types/navigation';
import { UserProfile } from '../types/auth';
import { COLORS, BORDER_RADIUS, SPACING } from '../constants/theme';
import { APP_CONSTANTS } from '../constants/appConstants';
import { getCurrentUser, logout } from '../services/authService';
import { getUserProfile, updateUserProfile } from '../services/firestoreService';
import { PrimaryButton } from '../components/PrimaryButton';
import { SecondaryButton } from '../components/SecondaryButton';
import { LoadingView } from '../components/LoadingView';
import { ErrorMessage } from '../components/ErrorMessage';
import {
  UserIcon,
  ScaleIcon,
  LogOutIcon,
  CheckIcon,
} from '../components/Icons';

type Props = NativeStackScreenProps<AppStackParamList, 'Settings'>;

export const SettingsScreen: React.FC<Props> = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [weight, setWeight] = useState<string>('');
  const [distanceUnit, setDistanceUnit] = useState<'km' | 'miles'>('km');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      const currentUser = getCurrentUser();
      if (currentUser?.uid) {
        try {
          const userProfile = await getUserProfile(currentUser.uid);
          if (userProfile) {
            setProfile(userProfile);
            setWeight(userProfile.weight ? userProfile.weight.toString() : '70');
            setDistanceUnit(userProfile.distanceUnit || 'km');
          } else {
            setProfile({
              uid: currentUser.uid,
              name: currentUser.displayName || 'User',
              email: currentUser.email || '',
              weight: APP_CONSTANTS.DEFAULT_WEIGHT_KG,
              distanceUnit: 'km',
              createdAt: new Date(),
            });
            setWeight('70');
          }
        } catch (err: any) {
          console.warn('Settings profile load error:', err);
        }
      }
      setLoading(false);
    };

    fetchProfile();
  }, []);

  const handleSaveSettings = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const numericWeight = parseFloat(weight);
    if (isNaN(numericWeight) || numericWeight <= 0 || numericWeight > 300) {
      setErrorMessage('Please enter a valid weight in kg (e.g. 70).');
      return;
    }

    setSaving(true);
    const currentUser = getCurrentUser();
    if (currentUser?.uid) {
      try {
        await updateUserProfile(currentUser.uid, {
          weight: numericWeight,
          distanceUnit: distanceUnit,
        });
        setSuccessMessage('Profile settings updated successfully!');
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to update profile.');
      }
    }
    setSaving(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of GoTrack?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (err) {
              console.warn('Logout error:', err);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return <LoadingView message="Loading profile settings..." />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.headerTitle}>Account Settings</Text>

        {/* Profile Info Card */}
        <View style={styles.card}>
          <View style={styles.avatarSection}>
            <View style={styles.avatarCircle}>
              <UserIcon size={36} color={COLORS.primary} />
            </View>
            <Text style={styles.profileName}>{profile?.name || 'Athlete'}</Text>
            <Text style={styles.profileEmail}>{profile?.email}</Text>
          </View>
        </View>

        {/* Settings Form Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>Body & Preferences</Text>

          {errorMessage && <ErrorMessage message={errorMessage} />}

          {successMessage && (
            <View style={styles.successBanner}>
              <CheckIcon size={18} color={COLORS.primary} />
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          )}

          {/* Weight Field */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Weight (kg) — for calorie calculations</Text>
            <View style={styles.inputContainer}>
              <ScaleIcon size={20} color={COLORS.textSecondary} />
              <TextInput
                style={styles.input}
                placeholder="70"
                placeholderTextColor={COLORS.textMuted}
                value={weight}
                onChangeText={setWeight}
                keyboardType="numeric"
              />
              <Text style={styles.unitText}>kg</Text>
            </View>
          </View>

          {/* Distance Unit Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Distance Unit</Text>
            <View style={styles.unitSelectorContainer}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.unitOption,
                  distanceUnit === 'km' && styles.selectedUnitOption,
                ]}
                onPress={() => setDistanceUnit('km')}
              >
                <Text
                  style={[
                    styles.unitOptionText,
                    distanceUnit === 'km' && styles.selectedUnitText,
                  ]}
                >
                  Kilometers (km)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                style={[
                  styles.unitOption,
                  distanceUnit === 'miles' && styles.selectedUnitOption,
                ]}
                onPress={() => setDistanceUnit('miles')}
              >
                <Text
                  style={[
                    styles.unitOptionText,
                    distanceUnit === 'miles' && styles.selectedUnitText,
                  ]}
                >
                  Miles (mi)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <PrimaryButton
            title="Save Preferences"
            onPress={handleSaveSettings}
            loading={saving}
            style={styles.saveBtn}
          />
        </View>

        {/* Logout Section */}
        <View style={styles.card}>
          <SecondaryButton
            title="Log Out"
            onPress={handleLogout}
            icon={<LogOutIcon size={20} color={COLORS.accentRed} />}
            textStyle={{ color: COLORS.accentRed }}
            style={styles.logoutBtn}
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
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.lg,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  profileEmail: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cardSectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  successText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: SPACING.xs,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    height: 50,
  },
  input: {
    flex: 1,
    marginLeft: SPACING.sm,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  unitText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  unitSelectorContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  unitOption: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.md,
  },
  selectedUnitOption: {
    backgroundColor: COLORS.surfaceElevated,
  },
  unitOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  selectedUnitText: {
    color: COLORS.text,
    fontWeight: '700',
  },
  saveBtn: {
    marginTop: SPACING.md,
  },
  logoutBtn: {
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
});
