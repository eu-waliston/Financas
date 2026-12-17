import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, catById } from '../theme';
import { formatBRL, shortMonth } from '../utils';
import { monthSeries, toCSV, exportData } from '../logic';
import { shareCSV, shareBackup, pickBackup } from '../files';
import { useFinance } from '../store';
import MonthPicker from '../components/MonthPicker';

export default function Reports() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { state, month, totals, monthTx, resetAll, importData } = useFinance();

  const series = useMemo(() => monthSeries(state.transactions, month), [state.transactions, month]);
  const max = Math.max(1, ...series.flatMap((r) => [r.in, r.out]));
  const cats = Object.entries(totals.byCat).sort((a, b) => b[1] - a[1]);

  const run = (fn, msg) => async () => {
    try { await fn(); } catch (e) { Alert.alert('Não foi possível concluir', msg || e.message); }
  };

  const sourceName = (t) =>
    t.cardId ? state.cards.find((c) => c.id === t.cardId)?.name || '' : state.accounts.find((a) => a.id === t.accountId)?.name || '';
  const exportCSV = run(() => shareCSV(month, toCSV(monthTx, (id) => catById(id).nome, sourceName)));
  const exportBackup = run(() => shareBackup(exportData(state)));
  const importBackup = run(async () => {
    const data = await pickBackup();
    if (!data) return;
    Alert.alert('Importar backup', `Substituir os dados atuais por ${data.transactions.length} lançamentos do arquivo?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Importar', style: 'destructive', onPress: () => importData(data) },
    ]);
  }, 'O arquivo escolhido não é um backup válido.');

  const confirmReset = () =>
    Alert.alert('Apagar todos os dados', 'Todos os lançamentos e orçamentos serão removidos deste aparelho. Essa ação não pode ser desfeita. Faça um backup antes, se precisar.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar tudo', style: 'destructive', onPress: resetAll },
    ]);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150 }}>
        <MonthPicker />
        <Text style={s.section} accessibilityRole="header">Entradas e saídas, 6 meses</Text>
        <View style={s.chart}>
          {series.map((r) => (
            <View key={r.m} style={s.col} accessible accessibilityLabel={`${shortMonth(r.m)}: entradas ${formatBRL(r.in)}, saídas ${formatBRL(r.out)}`}>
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

        <Text style={s.section} accessibilityRole="header">Gastos por categoria</Text>
        {cats.length === 0 && <Text style={s.empty}>Sem saídas neste mês.</Text>}
        {cats.map(([id, v]) => (
          <View key={id} style={{ marginBottom: 12 }} accessible accessibilityLabel={`${catById(id).nome}: ${formatBRL(v)}, ${Math.round((v / totals.out) * 100)} por cento`}>
            <View style={s.catRow}>
              <Text style={s.catName}>{catById(id).nome}</Text>
              <Text style={s.catVal}>{formatBRL(v)} · {Math.round((v / totals.out) * 100)}%</Text>
            </View>
            <View style={s.track}><View style={[s.fill, { width: `${(v / totals.out) * 100}%` }]} /></View>
          </View>
        ))}

        <Text style={s.section} accessibilityRole="header">Dados</Text>
        <TouchableOpacity style={s.btn} onPress={exportCSV} accessibilityRole="button"><Text style={s.btnTxt}>Exportar mês em CSV</Text></TouchableOpacity>
        <TouchableOpacity style={[s.btn, s.outline]} onPress={exportBackup} accessibilityRole="button"><Text style={[s.btnTxt, { color: C.primary }]}>Fazer backup (JSON)</Text></TouchableOpacity>
        <TouchableOpacity style={[s.btn, s.outline]} onPress={importBackup} accessibilityRole="button"><Text style={[s.btnTxt, { color: C.primary }]}>Importar backup</Text></TouchableOpacity>
        <TouchableOpacity style={[s.btn, s.danger]} onPress={confirmReset} accessibilityRole="button"><Text style={[s.btnTxt, { color: C.out }]}>Apagar todos os dados</Text></TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
const makeStyles = (C) => StyleSheet.create({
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
  btn: { minHeight: 48, justifyContent: 'center', marginTop: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center' },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.primary },
  danger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.out, marginTop: 20 },
  btnTxt: { color: C.onColor, fontWeight: '700' },
});
