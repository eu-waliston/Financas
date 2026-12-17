import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet } from 'react-native';
import { useTheme, CATEGORIES } from '../theme';
import { formatBRL, parseMoneyToCents, centsToInput } from '../utils';
import { useFinance } from '../store';
import MonthPicker from '../components/MonthPicker';
import { ProgressBar } from '../components/ui';

function Row({ cat, C, s }) {
  const { budgets, totals, setBudget } = useFinance();
  const limit = budgets[cat.id] || 0;
  const spent = totals.byCat[cat.id] || 0;
  const pct = limit > 0 ? spent / limit : 0;
  const color = pct >= 1 ? C.out : pct >= 0.8 ? C.warn : C.in;
  const [txt, setTxt] = useState(centsToInput(limit));
  useEffect(() => setTxt(centsToInput(limit)), [limit]);

  return (
    <View style={s.card}>
      <View style={s.top}>
        <Text style={s.name}>{cat.nome}</Text>
        <View style={s.inputWrap}>
          <Text style={s.rs}>R$</Text>
          <TextInput
            style={s.input} value={txt} keyboardType="decimal-pad" placeholder="Limite" placeholderTextColor={C.muted}
            accessibilityLabel={`Limite mensal de ${cat.nome}`}
            onChangeText={(v) => setTxt(v.replace(/[^0-9.,]/g, ''))}
            onEndEditing={() => setBudget(cat.id, parseMoneyToCents(txt))}
          />
        </View>
      </View>
      {limit > 0 ? (
        <>
          <View style={{ marginTop: 12 }}><ProgressBar pct={Math.min(pct, 1)} color={color} /></View>
          <Text style={s.sub}>{formatBRL(spent)} de {formatBRL(limit)} · {pct >= 1 ? `estourou ${formatBRL(spent - limit)}` : `restam ${formatBRL(limit - spent)}`}</Text>
        </>
      ) : (
        <Text style={s.sub}>Gasto no mês: {formatBRL(spent)}. Defina um limite para acompanhar.</Text>
      )}
    </View>
  );
}

export default function BudgetsView() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150, gap: 12 }} keyboardShouldPersistTaps="handled">
      <MonthPicker />
      <Text style={s.note}>Um limite vale a partir do mês em que você o define, até você alterá-lo de novo. Compras no cartão contam na data da compra.</Text>
      {CATEGORIES.out.map((c) => <Row key={c.id} cat={c} C={C} s={s} />)}
    </ScrollView>
  );
}
const makeStyles = (C) => StyleSheet.create({
  note: { color: C.muted, fontSize: 13, lineHeight: 18 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 14 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontWeight: '700', color: C.ink, fontSize: 15 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.paper, borderRadius: 10, paddingHorizontal: 10, minHeight: 44 },
  rs: { color: C.muted, fontSize: 13 },
  input: { minWidth: 80, paddingVertical: 8, textAlign: 'right', color: C.ink, fontWeight: '600' },
  sub: { color: C.muted, fontSize: 12, marginTop: 8 },
});
