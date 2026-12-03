import React from 'react';
import { Stack } from 'expo-router';
import { useSelector } from 'react-redux';
import { RootState } from '@/src/store';
import { router } from 'expo-router';
import { useEffect } from 'react';

export default function AdminLayout() {
  const { profile, initialized, isAuthenticated } = useSelector((state: RootState) => state.auth);

  const isAdmin = profile?.role === "super_admin" || profile?.role === "state_admin";
  useEffect(() => {
    if (!initialized) return;
    if (!isAuthenticated) {
      router.replace('/auth');
      return;
    }

    if (!isAdmin) {
      router.replace('/(tabs)');
      return;
    }
  }, [isAuthenticated, initialized, isAdmin]);

  if (!isAuthenticated || !isAdmin) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="feedback" />
      <Stack.Screen name="users" />
      <Stack.Screen name="analytics" />
    </Stack>
  );
}