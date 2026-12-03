import React, { useCallback } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { router } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, Bell, Check } from 'lucide-react-native';
import { AppDispatch, RootState } from '@/src/store';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/src/store/slices/notificationsSlice';
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';

export default function NotificationsScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { profile } = useSelector((state: RootState) => state.auth);
  const { notifications, loading, error } = useSelector((state: RootState) => state.notifications);

  useFocusEffect(useCallback(() => {
    if (profile?.id) void dispatch(fetchNotifications(profile.id));
  }, [dispatch, profile?.id]));

  return <View style={{flex: 1, backgroundColor: COLORS.background}}>
    <View style={{backgroundColor: COLORS.primary, padding: SPACING.lg, paddingTop: SPACING.xl + 20, flexDirection: 'row', alignItems: 'center', gap: SPACING.md}}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}>
        <ArrowLeft size={24} color={COLORS.white} />
      </TouchableOpacity>
      <Text style={{...TYPOGRAPHY.h3, color: COLORS.white, flex: 1}}>Notifications</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Mark all notifications as read" onPress={() => profile?.id && void dispatch(markAllNotificationsRead(profile.id))}>
        <Check size={22} color={COLORS.white} />
      </TouchableOpacity>
    </View>
    <FlatList
      data={notifications}
      keyExtractor={item => item.id}
      refreshing={loading}
      onRefresh={() => profile?.id && void dispatch(fetchNotifications(profile.id))}
      contentContainerStyle={{padding: SPACING.md, gap: SPACING.sm, flexGrow: 1}}
      ListEmptyComponent={<Text style={{...TYPOGRAPHY.body2, color: COLORS.textSecondary}}>{error || (loading ? 'Loading notifications…' : 'No notifications yet.')}</Text>}
      renderItem={({item}) => <TouchableOpacity
        accessibilityRole="button"
        onPress={() => !item.is_read && void dispatch(markNotificationRead(item.id))}
        style={{backgroundColor: item.is_read ? COLORS.surface : COLORS.primary + '12', borderRadius: 10, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border}}
      >
        <View style={{flexDirection: 'row', gap: SPACING.sm}}>
          <Bell size={20} color={item.is_read ? COLORS.textSecondary : COLORS.primary} />
          <View style={{flex: 1}}>
            <Text style={{...TYPOGRAPHY.body1, color: COLORS.text, fontWeight: item.is_read ? '400' : '700'}}>{item.title}</Text>
            <Text style={{...TYPOGRAPHY.body2, color: COLORS.textSecondary, marginTop: 4}}>{item.message}</Text>
            <Text style={{...TYPOGRAPHY.caption, color: COLORS.textSecondary, marginTop: 6}}>{new Date(item.created_at).toLocaleString()}</Text>
          </View>
        </View>
      </TouchableOpacity>}
    />
  </View>;
}
