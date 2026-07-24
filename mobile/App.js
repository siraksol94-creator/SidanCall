// Nav stack. On boot we check SecureStore for a saved token — if present,
// jump straight to Home; if not, land on the OTP flow.
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';

import OtpScreen from './src/screens/OtpScreen';
import HomeScreen from './src/screens/HomeScreen';
import DialPadScreen from './src/screens/DialPadScreen';
import { readToken } from './src/api';

const Stack = createNativeStackNavigator();

export default function App() {
  const [initial, setInitial] = useState(null);

  useEffect(() => {
    readToken().then(t => setInitial(t ? 'Home' : 'Otp'));
  }, []);

  if (!initial) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Stack.Navigator initialRouteName={initial}>
        <Stack.Screen name="Otp" component={OtpScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'SidanCall' }} />
        <Stack.Screen name="DialPad" component={DialPadScreen} options={{ title: 'Dial' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
});
