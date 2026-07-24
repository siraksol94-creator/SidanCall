// Onboarding + login in one screen. Two steps:
//   1. Enter phone → POST /auth/request-otp → get 6-digit code (in dev the
//      code prints in the response so we don't need a real SMS provider yet)
//   2. Enter code → POST /auth/verify-otp → save JWT → navigate to Home
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import api, { saveToken } from '../api';

export default function OtpScreen({ navigation }) {
  const [phone, setPhone] = useState('+260');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('phone');
  const [busy, setBusy] = useState(false);
  const [devCode, setDevCode] = useState(null);

  const requestOtp = async () => {
    if (!phone || phone.length < 8) return Alert.alert('Phone required', 'Enter a valid phone number including country code.');
    setBusy(true);
    try {
      const r = await api.post('/auth/request-otp', { phone });
      setStep('code');
      // Dev builds echo the code so you don't need SMS for now.
      if (r.data?.dev_code) setDevCode(r.data.dev_code);
    } catch (e) {
      Alert.alert('Could not send code', e.response?.data?.error || e.message);
    } finally { setBusy(false); }
  };

  const verifyOtp = async () => {
    if (code.length !== 6) return Alert.alert('Code required', 'Enter the 6-digit code.');
    setBusy(true);
    try {
      const r = await api.post('/auth/verify-otp', { phone, code });
      await saveToken(r.data.token);
      navigation.replace('Home');
    } catch (e) {
      Alert.alert('Verification failed', e.response?.data?.error || e.message);
    } finally { setBusy(false); }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.brand}>SidanCall</Text>
      <Text style={styles.tag}>Cheap calls to Eritrea, straight from your phone.</Text>

      {step === 'phone' ? (
        <>
          <Text style={styles.label}>Your phone number</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="+260 97 xxx xxxx"
            keyboardType="phone-pad"
            autoFocus
          />
          <TouchableOpacity style={styles.btn} onPress={requestOtp} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send code</Text>}
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.label}>6-digit code sent to {phone}</Text>
          {devCode && (
            <Text style={styles.devHint}>DEV: {devCode}</Text>
          )}
          <TextInput
            style={styles.input}
            value={code}
            onChangeText={setCode}
            placeholder="000000"
            keyboardType="number-pad"
            maxLength={6}
            autoFocus
          />
          <TouchableOpacity style={styles.btn} onPress={verifyOtp} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Verify &amp; continue</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setStep('phone'); setCode(''); setDevCode(null); }}>
            <Text style={styles.link}>Change phone</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: '#fff' },
  brand: { fontSize: 34, fontWeight: '800', color: '#4f46e5', textAlign: 'center' },
  tag: { color: '#6b7280', textAlign: 'center', marginBottom: 40 },
  label: { color: '#374151', marginBottom: 6, fontWeight: '600' },
  input: {
    borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10,
    padding: 14, fontSize: 18, marginBottom: 16, letterSpacing: 2,
  },
  btn: {
    backgroundColor: '#4f46e5', padding: 16, borderRadius: 10,
    alignItems: 'center', marginBottom: 12,
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  link: { textAlign: 'center', color: '#4f46e5', marginTop: 8 },
  devHint: { color: '#b45309', backgroundColor: '#fef3c7', padding: 8, borderRadius: 6, marginBottom: 12, fontFamily: 'monospace', textAlign: 'center' },
});
