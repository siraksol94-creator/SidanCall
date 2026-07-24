// Dial pad. As the user types, GET /rates/lookup fires (debounced) and shows
// the country + per-minute price. Green Call button is a placeholder until
// Phase 4 wires the SIP client to Asterisk.
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import api from '../api';

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['+', '0', '⌫'],
];

export default function DialPadScreen() {
  const [number, setNumber] = useState('');
  const [rate, setRate] = useState(null);
  const [rateError, setRateError] = useState(null);

  const digits = useMemo(() => number.replace(/\D/g, ''), [number]);

  useEffect(() => {
    setRate(null); setRateError(null);
    if (digits.length < 4) return;
    const t = setTimeout(() => {
      api.get('/rates/lookup', { params: { number: digits } })
        .then(r => setRate(r.data))
        .catch(e => setRateError(e.response?.data?.error || 'No rate'));
    }, 250);
    return () => clearTimeout(t);
  }, [digits]);

  const press = (k) => {
    if (k === '⌫') setNumber(number.slice(0, -1));
    else setNumber(number + k);
  };

  const call = () => {
    if (!rate) return Alert.alert('Not ready', 'Pick a supported destination first.');
    Alert.alert('Not yet', 'The SIP client wires in during Phase 4. Right now this only shows the rate.');
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.display}>
        <Text style={styles.number}>{number || '+'}</Text>
        {rate && (
          <Text style={styles.rate}>{rate.destination} · K{(rate.rate_ngwee_min / 100).toFixed(2)}/min</Text>
        )}
        {!rate && digits.length >= 4 && rateError && (
          <Text style={styles.err}>{rateError}</Text>
        )}
      </View>

      <View style={styles.pad}>
        {KEYS.map((row, i) => (
          <View key={i} style={styles.row}>
            {row.map(k => (
              <TouchableOpacity key={k} style={styles.key} onPress={() => press(k)}>
                <Text style={styles.keyText}>{k}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      <TouchableOpacity style={[styles.call, !rate && styles.callDisabled]} onPress={call} disabled={!rate}>
        <Text style={styles.callText}>📞  Call</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0f172a', padding: 20, justifyContent: 'space-between' },
  display: { paddingVertical: 40, alignItems: 'center' },
  number: { color: '#fff', fontSize: 34, letterSpacing: 2, fontWeight: '300' },
  rate: { color: '#a5b4fc', marginTop: 12, fontSize: 13 },
  err: { color: '#f87171', marginTop: 12, fontSize: 13 },
  pad: { marginBottom: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
  key: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  keyText: { color: '#fff', fontSize: 26, fontWeight: '300' },
  call: { backgroundColor: '#16a34a', padding: 20, borderRadius: 40, alignItems: 'center' },
  callDisabled: { backgroundColor: '#374151' },
  callText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
