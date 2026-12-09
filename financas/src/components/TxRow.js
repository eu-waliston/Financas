import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, catById } from '../theme';
import { formatBRL, isoToBR } from '../utils';
import { useFinance } from '../store';

export default function TxRow({ tx }) {
  const { openForm, removeTx } = useFinance();
  const cat = catById(tx.category);
  const color = tx.type === 'in' ? C.in : C.out;
  const confirmDelete = () =>
    Alert.alert('Excluir lançamento', `Excluir "${tx.description || cat.nome}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => removeTx(tx.id) },
    ]);
  return (
    <TouchableOpacity style={s.row} onPress={() => openForm(tx)} onLongPress={confirmDelete}>
      <View style={[s.icon, { backgroundColor: color + '1A' }]}>
        <Ionicons name={cat.icon} size={20} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.title} numberOfLines={1}>{tx.description || cat.nome}</Text>
        <Text style={s.sub}>{cat.nome} · {isoToBR(tx.date)}</Text>
      </View>
      <Text style={[s.amount, { color }]}>{tx.type === 'out' ? '-' : '+'}{formatBRL(tx.amount)}</Text>
    </TouchableOpacity>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '600', color: C.ink },
  sub: { fontSize: 12, color: C.muted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '700' },
});
