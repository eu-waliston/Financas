import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, CATEGORIES } from '../theme';
import { formatBRL } from '../utils';
import { useFinance } from '../store';
import MonthPicker from '../components/MonthPicker';

function Row({ cat }) {
  const { state, totals, setBudget } = useFinance();
  const limit = state.budgets[cat.id] || 0;
  const spent = totals.byCat[cat.id] || 0;
  const pct = limit > 0 ? spent / limit : 0;
  const color = pct >= 1 ? C.out : pct >= 0.8 ? C.warn : C.in;
  const [txt, setTxt] = useState(limit ? String(limit) : '');
  useEffect(() => setTxt(limit ? String(limit) : ''), [limit]);

  return (
    <View style={s.card}>
      <View style={s.top}>
        <Text style={s.name}>{cat.nome}</Text>
        <View style={s.inputWrap}>
          <Text style={s.rs}>R$</Text>
          <TextInput
            style={s.input} value={txt} keyboardType="decimal-pad" placeholder="Limite" placeholderTextColor={C.muted}
            onChangeText={(v) => setTxt(v.replace(/[^0-9.,]/g, ''))}
            onEndEditing={() => setBudget(cat.id, parseFloat(txt.replace(',', '.')) || 0)}
          />
        </View>
      </View>
      {limit > 0 ? (
        <>
          <View style={s.track}><View style={[s.fill, { width: `${Math.min(pct, 1) * 100}%`, backgroundColor: color }]} /></View>
          <Text style={s.sub}>{formatBRL(spent)} de {formatBRL(limit)} · {pct >= 1 ? `estourou ${formatBRL(spent - limit)}` : `restam ${formatBRL(limit - spent)}`}</Text>
        </>
      ) : (
        <Text style={s.sub}>Gasto no mês: {formatBRL(spent)}. Defina um limite para acompanhar.</Text>
      )}
    </View>
  );
}

export default function Budgets() {
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140, gap: 12 }} keyboardShouldPersistTaps="handled">
        <MonthPicker />
        {CATEGORIES.out.map((c) => <Row key={c.id} cat={c} />)}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.paper },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 14 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontWeight: '700', color: C.ink, fontSize: 15 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.paper, borderRadius: 10, paddingHorizontal: 10 },
  rs: { color: C.muted, fontSize: 13 },
  input: { minWidth: 80, paddingVertical: 8, textAlign: 'right', color: C.ink, fontWeight: '600' },
  track: { height: 8, backgroundColor: C.line, borderRadius: 4, overflow: 'hidden', marginTop: 12 },
  fill: { height: 8, borderRadius: 4 },
  sub: { color: C.muted, fontSize: 12, marginTop: 8 },
});
