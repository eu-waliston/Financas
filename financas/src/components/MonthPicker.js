import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { labelYM, shiftYM } from '../utils';
import { useFinance } from '../store';

export default function MonthPicker() {
  const { month, setMonth } = useFinance();
  return (
    <View style={s.row}>
      <TouchableOpacity onPress={() => setMonth(shiftYM(month, -1))} hitSlop={12} accessibilityLabel="Mês anterior">
        <Ionicons name="chevron-back" size={22} color={C.ink} />
      </TouchableOpacity>
      <Text style={s.label}>{labelYM(month)}</Text>
      <TouchableOpacity onPress={() => setMonth(shiftYM(month, 1))} hitSlop={12} accessibilityLabel="Próximo mês">
        <Ionicons name="chevron-forward" size={22} color={C.ink} />
      </TouchableOpacity>
    </View>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  label: { fontSize: 17, fontWeight: '700', color: C.ink },
});
