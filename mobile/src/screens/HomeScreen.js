// Landing screen. Shows balance, jumps to the dial pad, top-up (Phase 2),
// and a scroll of recent calls / top-ups.
import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api, { clearToken } from '../api';

export default function HomeScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const r = await api.get('/me');
      setData(r.data);
    } catch (e) {
      if (e.response?.status === 401) {
        await clearToken();
        navigation.replace('Otp');
        return;
      }
      Alert.alert('Could not load', e.response?.data?.error || e.message);
    } finally { setRefreshing(false); }
  }, [navigation]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const user = data?.user;
  const balanceZmw = user ? user.balance_ngwee / 100 : 0;

  return (
    <ScrollView
      style={styles.wrap}
      contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <Text style={styles.hello}>Hi {user?.name || user?.phone || 'there'} 👋</Text>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Your balance</Text>
        <Text style={styles.balanceValue}>K {balanceZmw.toFixed(2)}</Text>
        <TouchableOpacity
          style={styles.topupBtn}
          onPress={() => Alert.alert('Top up', 'Lenco top-up ships in Phase 2 — you\'ll pay via Airtel or MTN Money right here.')}
        >
          <Text style={styles.topupText}>＋  Top up</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.callBtn} onPress={() => navigation.navigate('DialPad')}>
        <Text style={styles.callText}>📞  Make a call</Text>
      </TouchableOpacity>

      <Text style={styles.section}>Recent calls</Text>
      {(data?.calls || []).length === 0 ? (
        <Text style={styles.muted}>No calls yet. Tap Make a call to try one.</Text>
      ) : (data?.calls || []).map(c => (
        <View key={c.id} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowMain}>{c.dest_number}</Text>
            <Text style={styles.rowSub}>{c.dest_country || '—'} · {c.duration_sec}s · {c.status}</Text>
          </View>
          <Text style={styles.rowRight}>K {(c.cost_ngwee / 100).toFixed(2)}</Text>
        </View>
      ))}

      <Text style={styles.section}>Recent top-ups &amp; charges</Text>
      {(data?.transactions || []).length === 0 ? (
        <Text style={styles.muted}>No transactions yet.</Text>
      ) : (data?.transactions || []).map(t => (
        <View key={t.id} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowMain}>{t.kind === 'topup' ? 'Top-up' : t.kind === 'call' ? 'Call charge' : t.kind}</Text>
            <Text style={styles.rowSub}>{t.created_at}</Text>
          </View>
          <Text style={[styles.rowRight, { color: t.amount_ngwee >= 0 ? '#16a34a' : '#dc2626' }]}>
            {t.amount_ngwee >= 0 ? '+' : ''}K {(t.amount_ngwee / 100).toFixed(2)}
          </Text>
        </View>
      ))}

      <TouchableOpacity style={styles.logout} onPress={async () => { await clearToken(); navigation.replace('Otp'); }}>
        <Text style={styles.logoutText}>Log out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#f8fafc' },
  hello: { fontSize: 20, fontWeight: '700', color: '#1e1b4b', marginBottom: 16 },
  balanceCard: { backgroundColor: '#4f46e5', padding: 20, borderRadius: 14, marginBottom: 16 },
  balanceLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },
  balanceValue: { color: '#fff', fontSize: 40, fontWeight: '800', marginTop: 4, marginBottom: 14 },
  topupBtn: { backgroundColor: 'rgba(255,255,255,0.2)', padding: 12, borderRadius: 8, alignItems: 'center' },
  topupText: { color: '#fff', fontWeight: '700' },
  callBtn: { backgroundColor: '#16a34a', padding: 18, borderRadius: 12, alignItems: 'center', marginBottom: 24 },
  callText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  section: { fontSize: 12, letterSpacing: 1, color: '#6b7280', fontWeight: '700', textTransform: 'uppercase', marginTop: 8, marginBottom: 8 },
  row: { flexDirection: 'row', padding: 12, backgroundColor: '#fff', borderRadius: 8, marginBottom: 8, alignItems: 'center' },
  rowMain: { color: '#111827', fontWeight: '600' },
  rowSub: { color: '#6b7280', fontSize: 12, marginTop: 2 },
  rowRight: { color: '#111827', fontWeight: '700' },
  muted: { color: '#9ca3af', fontStyle: 'italic', padding: 12 },
  logout: { padding: 12, alignItems: 'center', marginTop: 20 },
  logoutText: { color: '#6b7280' },
});
