import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, catById } from '../theme';
import { formatBRL } from '../utils';
import { useFinance } from '../store';
import MonthPicker from '../components/MonthPicker';
import TxRow from '../components/TxRow';

export default function Dashboard() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { totals, monthTx, budgets, accountsTotal, cardsOwed, state } = useFinance();
  const near = Object.entries(budgets)
    .filter(([id, lim]) => lim > 0 && (totals.byCat[id] || 0) >= lim * 0.8)
    .map(([id, lim]) => ({ id, lim, spent: totals.byCat[id] || 0 }));

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150 }}>
        <MonthPicker />
        <View style={s.hero} accessible accessibilityLabel={`Saldo do mês ${formatBRL(totals.saldo)}. Entradas ${formatBRL(totals.in)}. Saídas ${formatBRL(totals.out)}.`}>
          <Text style={s.heroLabel}>Saldo do mês</Text>
          <Text style={[s.heroValue, totals.saldo < 0 && { color: C.heroOut }]}>{formatBRL(totals.saldo)}</Text>
          <View style={s.heroRow}>
            <View>
              <Text style={s.heroSub}>Entradas</Text>
              <Text style={[s.heroNum, { color: C.heroIn }]}>{formatBRL(totals.in)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={s.heroSub}>Saídas</Text>
              <Text style={[s.heroNum, { color: C.heroOut }]}>{formatBRL(totals.out)}</Text>
            </View>
          </View>
        </View>

        <View style={s.tiles}>
          <View style={s.tile} accessible accessibilityLabel={`Em contas: ${formatBRL(accountsTotal)}`}>
            <Text style={s.tileLabel}>Em contas</Text>
            <Text style={[s.tileValue, accountsTotal < 0 && { color: C.out }]}>{formatBRL(accountsTotal)}</Text>
          </View>
          {state.cards.length > 0 && (
            <View style={s.tile} accessible accessibilityLabel={`Nos cartões: ${formatBRL(cardsOwed)}`}>
              <Text style={s.tileLabel}>Nos cartões</Text>
              <Text style={s.tileValue}>{formatBRL(cardsOwed)}</Text>
            </View>
          )}
        </View>

        {near.length > 0 && (
          <View style={s.alert}>
            <Text style={s.alertTitle}>Atenção aos orçamentos</Text>
            {near.map((o) => (
              <Text key={o.id} style={s.alertTxt}>
                {catById(o.id).nome}: {formatBRL(o.spent)} de {formatBRL(o.lim)} ({Math.round((o.spent / o.lim) * 100)}%)
              </Text>
            ))}
          </View>
        )}

        <Text style={s.section} accessibilityRole="header">Últimos lançamentos</Text>
        {monthTx.length === 0 ? (
          <Text style={s.empty}>Nenhum lançamento neste mês. Toque em + para adicionar o primeiro.</Text>
        ) : (
          monthTx.slice(0, 6).map((t) => <TxRow key={t.id} tx={t} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const makeStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.paper },
  hero: { backgroundColor: C.hero, borderRadius: 20, padding: 20, marginTop: 8 },
  heroLabel: { color: C.heroMuted, fontSize: 13 },
  heroValue: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', marginTop: 4 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  heroSub: { color: C.heroMuted, fontSize: 12 },
  heroNum: { fontSize: 16, fontWeight: '700', marginTop: 2 },
  tiles: { flexDirection: 'row', gap: 12, marginTop: 12 },
  tile: { flex: 1, backgroundColor: C.card, borderRadius: 14, padding: 14 },
  tileLabel: { color: C.muted, fontSize: 12 },
  tileValue: { color: C.ink, fontSize: 16, fontWeight: '700', marginTop: 4 },
  alert: { backgroundColor: C.alertBg, borderRadius: 14, padding: 14, marginTop: 16, gap: 4 },
  alertTitle: { fontWeight: '700', color: C.alertText },
  alertTxt: { color: C.alertText, fontSize: 13 },
  section: { fontSize: 16, fontWeight: '700', color: C.ink, marginTop: 24, marginBottom: 4 },
  empty: { color: C.muted, marginTop: 12, lineHeight: 20 },
});
