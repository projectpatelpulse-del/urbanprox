import React, { useEffect } from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { useAppDispatch, useAppSelector } from '@/store';
import { loadUserFromStorage } from '@/store/slices/authSlice';

// Navigation
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';

// Components
import LoadingScreen from '@/components/LoadingScreen';
import BookingRequestModal from '@/components/BookingRequestModal';
import PendingApprovalScreen from '@/screens/app/PendingApprovalScreen';

// Types
import { RootStackParamList } from '@/types';

const Stack = createStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const dispatch = useAppDispatch();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);
  const { isRequestVisible } = useAppSelector((state) => state.booking);

  useEffect(() => {
    // Try to load user from storage on app start
    dispatch(loadUserFromStorage());
  }, [dispatch]);

  // Check if vendor is verified
  const isVendorVerified = user?.isVerified !== false;

  return (
    <>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : !isVendorVerified ? (
          <Stack.Screen name="PendingApproval" component={PendingApprovalScreen} />
        ) : (
          <Stack.Screen name="App" component={AppNavigator} />
        )}
      </Stack.Navigator>

      {/* Global Booking Request Modal */}
      {isRequestVisible && <BookingRequestModal />}
    </>
  );
}
