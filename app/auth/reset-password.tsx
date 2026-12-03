import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from '@/src/services/supabase';
import { FormInput } from '@/src/components/FormInput';
import { Button } from '@/src/components/Button';

export default function ResetPassword() {
  const { code, token_hash } = useLocalSearchParams<{code?: string; token_hash?: string}>();
  const url = Linking.useURL();
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('Verifying recovery link…');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    async function verify() {
      const link = Platform.OS === 'web' ? window.location.href : url;
      const params = new URLSearchParams(link?.split('#')[1] || '');
      if (!code && !token_hash && !link) return;
      const access = params.get('access_token');
      const refresh = params.get('refresh_token');
      const result = token_hash ? await supabase.auth.verifyOtp({type:'recovery', token_hash})
        : code ? await supabase.auth.exchangeCodeForSession(code)
        : access && refresh && params.get('type') === 'recovery'
          ? await supabase.auth.setSession({access_token:access, refresh_token:refresh})
          : {error:new Error('Open the recovery link from your email.')};
      if (active) {
        setReady(!result.error);
        setMessage(result.error?.message || 'Enter your new password.');
      }
    }
    verify().catch(() => {if (active) setMessage('Recovery failed. Request another link.');});
    return () => {active = false;};
  }, [url, code, token_hash]);
  async function save() {
    if (password.length < 6) {setMessage('Use at least six characters.'); return;}
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({password});
      if (error) {setMessage(error.message); return;}
      await supabase.auth.signOut();
      router.replace('/auth');
    } catch (error) {setMessage(error instanceof Error ? error.message : 'Unable to update password.');}
    finally {setBusy(false);}
  }
  return <View style={{padding:24, gap:16}}>
    <Text>{message}</Text>
    {ready && <><FormInput label="New password" value={password} onChangeText={setPassword} secureTextEntry />
      <Button title="Save password" onPress={save} loading={busy} /></>}
  </View>;
}
