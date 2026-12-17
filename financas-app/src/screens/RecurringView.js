import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, CATEGORIES, catById } from '../theme';
import { formatBRL, isoToBR } from '../utils';
import { describeSchedule, nextOccurrence } from '../logic';
import { useFinance } from '../store';
import { Sheet, TextField, MoneyField, Chips, Label, Button } from '../components/ui';

function RuleSheet({ rule, onClose }) {
  const C = useTheme();
  const { state, saveRecurring, removeRecurring } = useFinance();
  const [cents, setCents] = useState(0);
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('');
  const [source, setSource] = useState('');

  useEffect(() => {
    if (!rule) return;
    setCents(rule.cents); setDesc(rule.description); setCategory(rule.category);
    setSource(rule.cardId ? `card:${rule.cardId}` : `acc:${rule.accountId || state.accounts[0].id}`);
  }, [rule]);

  if (!rule) return null;
  const color = rule.type === 'in' ? C.in : C.out;
  const sources = [
    ...state.accounts.map((a) => ({ id: `acc:${a.id}`, label: a.name, icon: 'wallet-outline' })),
    ...(rule.type === 'out' ? state.cards.map((c) => ({ id: `card:${c.id}`, label: c.name, icon: 'card-outline' })) : []),
  ];

  const save = () => {
    if (cents <= 0) return Alert.alert('Valor inválido', 'Informe um valor maior que zero.');
    const onCard = source.startsWith('card:');
    const ref = source.slice(source.indexOf(':') + 1);
    saveRecurring({ ...rule, cents, description: desc.trim(), category, accountId: onCard ? null : ref, cardId: onCard ? ref : null });
    onClose();
  };
  const del = () =>
    Alert.alert('Excluir recorrência', 'A regra para de gerar novos lançamentos. Os que já foram criados continuam no histórico.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir regra', style: 'destructive', onPress: () => { removeRecurring(rule.id); onClose(); } },
    ]);

  return (
    <Sheet
      visible onClose={onClose} onSave={save} saveColor={color} title="Editar recorrência"
      footer={<Button label="Parar e excluir regra" variant="danger" onPress={del} />}
    >
      <Text style={{ color: C.muted, lineHeight: 19 }}>
        {describeSchedule(rule)}. A mudança vale para os próximos lançamentos; os já criados não são alterados. Para mudar a data ou as parcelas, exclua a regra e crie outra.
      </Text>
      <MoneyField cents={cents} onChange={setCents} color={color} />
      <TextField label="Descrição" value={desc} onChangeText={setDesc} />
      <Label>{rule.type === 'out' ? 'Pago com' : 'Recebido em'}</Label>
      <Chips options={sources} value={source} onChange={setSource} color={color} />
      <Label>Categoria</Label>
      <Chips options={CATEGORIES[rule.type].map((c) => ({ id: c.id, label: c.nome, icon: c.icon }))} value={category} onChange={setCategory} color={color} />
    </Sheet>
  );
}

export default function RecurringView() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { state, openForm } = useFinance();
  const [rule, setRule] = useState(null);

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150, gap: 12 }}>
      {state.recurring.length === 0 && (
        <Text style={s.empty}>Aluguel, salário, assinaturas e compras parceladas: cadastre uma vez e o app cria os lançamentos sozinho na data certa.</Text>
      )}
      {state.recurring.map((r) => {
        const cat = catById(r.category);
        const color = r.type === 'in' ? C.in : C.out;
        const next = nextOccurrence(r);
        const where = r.cardId ? state.cards.find((c) => c.id === r.cardId)?.name : state.accounts.find((a) => a.id === r.accountId)?.name;
        return (
          <TouchableOpacity
            key={r.id} style={s.card} onPress={() => setRule(r)} accessibilityRole="button"
            accessibilityLabel={`${r.description || cat.nome}, ${formatBRL(r.cents)}, ${describeSchedule(r)}. Toque para editar.`}
          >
            <View style={[s.icon, { backgroundColor: color + '24' }]}><Ionicons name={cat.icon} size={20} color={color} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1}>{r.description || cat.nome}</Text>
              <Text style={s.sub}>{describeSchedule(r)}{where ? ` · ${where}` : ''}</Text>
              <Text style={s.sub}>{next ? `Próximo: ${isoToBR(next)}` : 'Todas as parcelas já foram lançadas'}</Text>
            </View>
            <Text style={[s.amount, { color }]}>{r.type === 'out' ? '-' : '+'}{formatBRL(r.cents)}</Text>
          </TouchableOpacity>
        );
      })}
      <Button label="Nova recorrência" icon="add" variant="outline" onPress={() => openForm(null, { repeat: 'monthly' })} />
      <Text style={s.note}>Os lançamentos são criados quando você abre o app, até a data de hoje. Lançamentos apagados não são recriados.</Text>
      <RuleSheet rule={rule} onClose={() => setRule(null)} />
    </ScrollView>
  );
}
const makeStyles = (C) => StyleSheet.create({
  empty: { color: C.muted, lineHeight: 20 },
  note: { color: C.muted, fontSize: 12, lineHeight: 17 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 16, padding: 14, minHeight: 72 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '700', color: C.ink, fontSize: 15 },
  sub: { color: C.muted, fontSize: 12, marginTop: 2 },
  amount: { fontWeight: '800', fontSize: 14 },
});
