import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { labelYM, shiftYM } from '../utils';
import { useFinance } from '../store';

export default function MonthPicker() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { month, setMonth } = useFinance();
  return (
    <View style={s.row}>
      <TouchableOpacity style={s.btn} onPress={() => setMonth(shiftYM(month, -1))} accessibilityRole="button" accessibilityLabel="Mês anterior">
        <Ionicons name="chevron-back" size={22} color={C.ink} />
      </TouchableOpacity>
      <Text style={s.label} accessibilityRole="header">{labelYM(month)}</Text>
      <TouchableOpacity style={s.btn} onPress={() => setMonth(shiftYM(month, 1))} accessibilityRole="button" accessibilityLabel="Próximo mês">
        <Ionicons name="chevron-forward" size={22} color={C.ink} />
      </TouchableOpacity>
    </View>
  );
}
const makeStyles = (C) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  btn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '700', color: C.ink },
});
