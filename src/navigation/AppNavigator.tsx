import React, { useState, useEffect } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthUser } from '../types/auth';
import { AuthStackParamList, AppStackParamList } from '../types/navigation';
import { COLORS } from '../constants/theme';
import { subscribeToAuthState } from '../services/authService';
import { LoadingView } from '../components/LoadingView';

// Screens
import { LoginScreen } from '../screens/LoginScreen';
import { SignupScreen } from '../screens/SignupScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { TrackingScreen } from '../screens/TrackingScreen';
import { SummaryScreen } from '../screens/SummaryScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { WorkoutDetailsScreen } from '../screens/WorkoutDetailsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();

// Custom Dark Navigation Theme
const NavTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    background: COLORS.background,
    card: COLORS.surface,
    text: COLORS.text,
    border: COLORS.border,
    notification: COLORS.primary,
  },
};

export const AppNavigator: React.FC = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authInitializing, setAuthInitializing] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((authUser) => {
      setUser(authUser);
      if (authInitializing) {
        setAuthInitializing(false);
      }
    });

    return () => unsubscribe();
  }, [authInitializing]);

  if (authInitializing) {
    return <LoadingView message="Initializing GoTrack..." />;
  }

  return (
    <NavigationContainer theme={NavTheme}>
      {user ? (
        // Authenticated App Stack
        <AppStack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerStyle: {
              backgroundColor: COLORS.background,
            },
            headerTintColor: COLORS.text,
            headerTitleStyle: {
              fontWeight: '700',
            },
            headerShadowVisible: false,
            contentStyle: {
              backgroundColor: COLORS.background,
            },
          }}
        >
          <AppStack.Screen
            name="Home"
            component={HomeScreen}
            options={{ headerShown: false }}
          />
          <AppStack.Screen
            name="Tracking"
            component={TrackingScreen}
            options={{
              headerShown: false,
              gestureEnabled: false,
            }}
          />
          <AppStack.Screen
            name="Summary"
            component={SummaryScreen}
            options={{
              title: 'Workout Summary',
              headerBackVisible: false,
              gestureEnabled: false,
            }}
          />
          <AppStack.Screen
            name="History"
            component={HistoryScreen}
            options={{ title: 'Workout History' }}
          />
          <AppStack.Screen
            name="WorkoutDetails"
            component={WorkoutDetailsScreen}
            options={{ title: 'Session Details' }}
          />
          <AppStack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ title: 'Settings' }}
          />
        </AppStack.Navigator>
      ) : (
        // Unauthenticated Auth Stack
        <AuthStack.Navigator
          initialRouteName="Login"
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: COLORS.background,
            },
          }}
        >
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Signup" component={SignupScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
};
