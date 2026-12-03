import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// Configure how notifications are handled when the app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface NotificationPayload {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, any>;
}

class NotificationService {
  /**
   * Register the device for push notifications and return the token.
   */
  async registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'web') return;

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notification!');
        return;
      }
      
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (!projectId) {
        console.warn('No EAS Project ID found in app.json');
        return;
      }

      token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    } else {
      console.warn('Must use physical device for Push Notifications');
    }

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    return token;
  }

  /**
   * Save the push token for the current user in Supabase.
   */
  async savePushToken(userId: string, token: string) {
    try {
      const { error } = await supabase
        .rpc('register_push_token', {device_token: token});

      if (error) throw error;
      console.log('[NotificationService] Push token saved for user:', userId);
    } catch (error) {
      console.error('[NotificationService] Error saving push token:', error);
    }
  }

}

export const notificationService = new NotificationService();
