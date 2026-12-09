import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, catById } from '../theme';
import { formatBRL } from '../utils';
import { useFinance } from '../store';
import MonthPicker from '../components/MonthPicker';
import TxRow from '../components/TxRow';

export default function Dashboard() {
  const { totals, monthTx, state } = useFinance();
  const over = Object.entries(state.budgets)
    .filter(([id, lim]) => lim > 0 && (totals.byCat[id] || 0) >= lim * 0.8)
    .map(([id, lim]) => ({ id, lim, spent: totals.byCat[id] || 0 }));

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }}>
        <MonthPicker />
        <View style={s.hero}>
          <Text style={s.heroLabel}>Saldo do mês</Text>
          <Text style={[s.heroValue, totals.saldo < 0 && { color: '#FFB4B8' }]}>{formatBRL(totals.saldo)}</Text>
          <View style={s.heroRow}>
            <View>
              <Text style={s.heroSub}>Entradas</Text>
              <Text style={[s.heroNum, { color: '#7BE0B5' }]}>{formatBRL(totals.in)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={s.heroSub}>Saídas</Text>
              <Text style={[s.heroNum, { color: '#FFB4B8' }]}>{formatBRL(totals.out)}</Text>
            </View>
          </View>
        </View>

        {over.length > 0 && (
          <View style={s.alert}>
            <Text style={s.alertTitle}>Atenção aos orçamentos</Text>
            {over.map((o) => (
              <Text key={o.id} style={s.alertTxt}>
                {catById(o.id).nome}: {formatBRL(o.spent)} de {formatBRL(o.lim)} ({Math.round((o.spent / o.lim) * 100)}%)
              </Text>
            ))}
          </View>
        )}

        <Text style={s.section}>Últimos lançamentos</Text>
        {monthTx.length === 0 ? (
          <Text style={s.empty}>Nenhum lançamento neste mês. Toque em + para adicionar o primeiro.</Text>
        ) : (
          monthTx.slice(0, 6).map((t) => <TxRow key={t.id} tx={t} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.paper },
  hero: { backgroundColor: C.ink, borderRadius: 20, padding: 20, marginTop: 8 },
  heroLabel: { color: '#9FB0BA', fontSize: 13 },
  heroValue: { color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 4 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  heroSub: { color: '#9FB0BA', fontSize: 12 },
  heroNum: { fontSize: 16, fontWeight: '700', marginTop: 2 },
  alert: { backgroundColor: '#FFF6DB', borderRadius: 14, padding: 14, marginTop: 16, gap: 4 },
  alertTitle: { fontWeight: '700', color: '#7A5A00' },
  alertTxt: { color: '#7A5A00', fontSize: 13 },
  section: { fontSize: 16, fontWeight: '700', color: C.ink, marginTop: 24, marginBottom: 4 },
  empty: { color: C.muted, marginTop: 12, lineHeight: 20 },
});
