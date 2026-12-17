import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, catById } from '../theme';
import { formatBRL, isoToBR } from '../utils';
import { useFinance } from '../store';

export default function TxRow({ tx }) {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { state, openForm, removeTx } = useFinance();
  const cat = catById(tx.category);
  const special = tx.kind === 'invoice' || tx.kind === 'goal';
  const color = special ? C.primary : tx.type === 'in' ? C.in : C.out;
  const title = tx.description || cat.nome;
  const card = tx.cardId && state.cards.find((c) => c.id === tx.cardId);
  const account = tx.accountId && state.accounts.length > 1 ? state.accounts.find((a) => a.id === tx.accountId) : null;
  const where = card ? card.name : account ? account.name : '';

  const confirmDelete = () =>
    Alert.alert('Excluir lançamento', `Excluir "${title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => removeTx(tx.id) },
    ]);
  const onPress = () =>
    special
      ? Alert.alert('Lançamento automático', 'Pagamentos de fatura e aportes de metas não são editados aqui. Segure para excluir e crie de novo.')
      : openForm(tx);

  return (
    <TouchableOpacity
      style={s.row} onPress={onPress} onLongPress={confirmDelete} accessibilityRole="button"
      accessibilityLabel={`${tx.type === 'in' ? 'Entrada' : 'Saída'} de ${formatBRL(tx.cents)}, ${title}, ${cat.nome}${where ? `, ${where}` : ''}, ${isoToBR(tx.date)}`}
      accessibilityHint="Toque para editar. Segure para excluir."
      accessibilityActions={[{ name: 'delete', label: 'Excluir' }]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'delete' && confirmDelete()}
    >
      <View style={[s.icon, { backgroundColor: color + '24' }]}>
        <Ionicons name={cat.icon} size={20} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.title} numberOfLines={1}>{title}</Text>
        <Text style={s.sub} numberOfLines={1}>{cat.nome} · {isoToBR(tx.date)}{where ? ` · ${where}` : ''}</Text>
      </View>
      <Text style={[s.amount, { color }]}>{tx.type === 'out' ? '-' : '+'}{formatBRL(tx.cents)}</Text>
    </TouchableOpacity>
  );
}
const makeStyles = (C) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 64, borderBottomWidth: 1, borderBottomColor: C.line },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '600', color: C.ink },
  sub: { fontSize: 12, color: C.muted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '700' },
});
