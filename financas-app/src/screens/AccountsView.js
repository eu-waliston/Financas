import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, ACCOUNT_TYPES, accountTypeById } from '../theme';
import { formatBRL, uid } from '../utils';
import { useFinance } from '../store';
import { Sheet, TextField, MoneyField, Chips, Label, Button } from '../components/ui';

function AccountSheet({ editing, visible, onClose }) {
  const { saveAccount, removeAccount } = useFinance();
  const [name, setName] = useState('');
  const [type, setType] = useState('checking');
  const [initial, setInitial] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setName(editing?.name || '');
    setType(editing?.type || 'checking');
    setInitial(editing?.initialCents || 0);
  }, [visible, editing]);

  const save = () => {
    if (!name.trim()) return Alert.alert('Nome obrigatório', 'Dê um nome para a conta.');
    saveAccount({ id: editing?.id || uid(), name: name.trim(), type, initialCents: initial });
    onClose();
  };
  const del = () =>
    Alert.alert('Excluir conta', `Excluir "${editing.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir', style: 'destructive',
        onPress: () => {
          const reason = removeAccount(editing.id);
          if (reason) Alert.alert('Não foi possível excluir', reason);
          else onClose();
        },
      },
    ]);

  return (
    <Sheet
      visible={visible} onClose={onClose} onSave={save} title={editing ? 'Editar conta' : 'Nova conta'}
      footer={editing ? <Button label="Excluir conta" variant="danger" onPress={del} /> : null}
    >
      <TextField label="Nome" value={name} onChangeText={setName} placeholder="Ex.: Nubank, Carteira" />
      <Label>Tipo</Label>
      <Chips options={ACCOUNT_TYPES.map((t) => ({ id: t.id, label: t.nome, icon: t.icon }))} value={type} onChange={setType} />
      <MoneyField label="Saldo inicial" cents={initial} onChange={setInitial} hint="O saldo que a conta tinha quando você começou a usar o app. Os lançamentos são somados a ele." />
    </Sheet>
  );
}

export default function AccountsView() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { state, balances, accountsTotal } = useFinance();
  const [sheet, setSheet] = useState({ visible: false, editing: null });

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150, gap: 12 }}>
      <View style={s.hero} accessible accessibilityLabel={`Saldo total em contas: ${formatBRL(accountsTotal)}`}>
        <Text style={s.heroLabel}>Saldo total em contas</Text>
        <Text style={[s.heroValue, accountsTotal < 0 && { color: C.heroOut }]}>{formatBRL(accountsTotal)}</Text>
      </View>

      {state.accounts.map((a) => {
        const t = accountTypeById(a.type);
        const bal = balances[a.id] || 0;
        return (
          <TouchableOpacity
            key={a.id} style={s.card} onPress={() => setSheet({ visible: true, editing: a })} accessibilityRole="button"
            accessibilityLabel={`${a.name}, ${t.nome}, saldo ${formatBRL(bal)}. Toque para editar.`}
          >
            <View style={s.icon}><Ionicons name={t.icon} size={22} color={C.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{a.name}</Text>
              <Text style={s.sub}>{t.nome}</Text>
            </View>
            <Text style={[s.bal, bal < 0 && { color: C.out }]}>{formatBRL(bal)}</Text>
          </TouchableOpacity>
        );
      })}
      <Button label="Nova conta" icon="add" variant="outline" onPress={() => setSheet({ visible: true, editing: null })} />
      <Text style={s.note}>O saldo considera lançamentos até hoje. Compras no cartão só saem da conta quando você paga a fatura.</Text>

      <AccountSheet {...sheet} onClose={() => setSheet({ visible: false, editing: null })} />
    </ScrollView>
  );
}
const makeStyles = (C) => StyleSheet.create({
  hero: { backgroundColor: C.hero, borderRadius: 20, padding: 20 },
  heroLabel: { color: C.heroMuted, fontSize: 13 },
  heroValue: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 4 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 16, padding: 14, minHeight: 64 },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.primary + '24', alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '700', color: C.ink, fontSize: 15 },
  sub: { color: C.muted, fontSize: 12, marginTop: 2 },
  bal: { fontWeight: '800', color: C.ink, fontSize: 15 },
  note: { color: C.muted, fontSize: 12, lineHeight: 17 },
});
