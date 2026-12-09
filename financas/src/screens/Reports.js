import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Share, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, catById } from '../theme';
import { formatBRL, shiftYM, shortMonth, isoToBR } from '../utils';
import { useFinance } from '../store';
import MonthPicker from '../components/MonthPicker';

export default function Reports() {
  const { state, month, totals, monthTx, resetAll } = useFinance();

  const series = useMemo(() => {
    const months = [-5, -4, -3, -2, -1, 0].map((d) => shiftYM(month, d));
    return months.map((m) => {
      const r = { m, in: 0, out: 0 };
      state.transactions.forEach((t) => { if (t.date.startsWith(m)) r[t.type] += t.amount; });
      return r;
    });
  }, [state.transactions, month]);
  const max = Math.max(1, ...series.flatMap((r) => [r.in, r.out]));

  const cats = Object.entries(totals.byCat).sort((a, b) => b[1] - a[1]);

  const exportCSV = () => {
    const rows = ['data;tipo;categoria;descricao;valor'].concat(
      monthTx.map((t) => `${isoToBR(t.date)};${t.type === 'in' ? 'entrada' : 'saida'};${catById(t.category).nome};${(t.description || '').replace(/;/g, ',')};${t.amount.toFixed(2).replace('.', ',')}`)
    );
    Share.share({ message: rows.join('\n'), title: `financas-${month}.csv` });
  };

  const confirmReset = () =>
    Alert.alert('Apagar todos os dados', 'Todos os lançamentos e orçamentos serão removidos deste aparelho. Essa ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar tudo', style: 'destructive', onPress: resetAll },
    ]);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }}>
        <MonthPicker />
        <Text style={s.section}>Entradas e saídas, 6 meses</Text>
        <View style={s.chart}>
          {series.map((r) => (
            <View key={r.m} style={s.col}>
              <View style={s.bars}>
                <View style={[s.bar, { height: (r.in / max) * 110, backgroundColor: C.in }]} />
                <View style={[s.bar, { height: (r.out / max) * 110, backgroundColor: C.out }]} />
              </View>
              <Text style={[s.mLabel, r.m === month && { color: C.ink, fontWeight: '800' }]}>{shortMonth(r.m)}</Text>
            </View>
          ))}
        </View>
        <View style={s.legend}>
          <Text style={[s.lg, { color: C.in }]}>● Entradas</Text>
          <Text style={[s.lg, { color: C.out }]}>● Saídas</Text>
        </View>

        <Text style={s.section}>Gastos por categoria</Text>
        {cats.length === 0 && <Text style={s.empty}>Sem saídas neste mês.</Text>}
        {cats.map(([id, v]) => (
          <View key={id} style={{ marginBottom: 12 }}>
            <View style={s.catRow}>
              <Text style={s.catName}>{catById(id).nome}</Text>
              <Text style={s.catVal}>{formatBRL(v)} · {Math.round((v / totals.out) * 100)}%</Text>
            </View>
            <View style={s.track}><View style={[s.fill, { width: `${(v / totals.out) * 100}%` }]} /></View>
          </View>
        ))}

        <TouchableOpacity style={s.btn} onPress={exportCSV}><Text style={s.btnTxt}>Compartilhar mês em CSV</Text></TouchableOpacity>
        <TouchableOpacity style={[s.btn, s.danger]} onPress={confirmReset}><Text style={[s.btnTxt, { color: C.out }]}>Apagar todos os dados</Text></TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.paper },
  section: { fontSize: 16, fontWeight: '700', color: C.ink, marginTop: 20, marginBottom: 12 },
  chart: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.card, borderRadius: 16, padding: 16 },
  col: { alignItems: 'center', flex: 1 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 110 },
  bar: { width: 11, borderRadius: 4, minHeight: 2 },
  mLabel: { marginTop: 8, fontSize: 12, color: C.muted },
  legend: { flexDirection: 'row', gap: 16, marginTop: 8 },
  lg: { fontSize: 12, fontWeight: '600' },
  empty: { color: C.muted },
  catRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  catName: { fontWeight: '600', color: C.ink },
  catVal: { color: C.muted, fontSize: 13 },
  track: { height: 8, backgroundColor: C.line, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: C.primary, borderRadius: 4 },
  btn: { marginTop: 20, padding: 14, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center' },
  danger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.out, marginTop: 10 },
  btnTxt: { color: '#fff', fontWeight: '700' },
});
