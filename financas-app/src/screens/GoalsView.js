import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { formatBRL, isoToBR, labelYM, uid, addDays } from '../utils';
import { goalSaved, goalPlan } from '../logic';
import { useFinance } from '../store';
import { Sheet, TextField, MoneyField, DateField, Chips, Label, Button, ProgressBar, Segmented } from '../components/ui';

function GoalSheet({ editing, visible, onClose }) {
  const { saveGoal, removeGoal, today } = useFinance();
  const [name, setName] = useState('');
  const [target, setTarget] = useState(0);
  const [hasDeadline, setHasDeadline] = useState('no');
  const [deadline, setDeadline] = useState(today);

  useEffect(() => {
    if (!visible) return;
    setName(editing?.name || '');
    setTarget(editing?.targetCents || 0);
    setHasDeadline(editing?.deadline ? 'yes' : 'no');
    setDeadline(editing?.deadline || addDays(today, 180));
  }, [visible, editing]);

  const save = () => {
    if (!name.trim()) return Alert.alert('Nome obrigatório', 'Dê um nome para a meta.');
    if (target <= 0) return Alert.alert('Valor inválido', 'Informe o valor que você quer juntar.');
    saveGoal({ id: editing?.id || uid(), name: name.trim(), targetCents: target, deadline: hasDeadline === 'yes' ? deadline : null });
    onClose();
  };
  const del = () =>
    Alert.alert('Excluir meta', `Excluir "${editing.name}"? Os aportes serão desfeitos e o dinheiro volta para as contas de origem.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => { removeGoal(editing.id); onClose(); } },
    ]);

  return (
    <Sheet
      visible={visible} onClose={onClose} onSave={save} title={editing ? 'Editar meta' : 'Nova meta'}
      footer={editing ? <Button label="Excluir meta" variant="danger" onPress={del} /> : null}
    >
      <TextField label="Nome" value={name} onChangeText={setName} placeholder="Ex.: Viagem, Reserva de emergência" />
      <MoneyField label="Quanto quero juntar" cents={target} onChange={setTarget} />
      <Label>Prazo</Label>
      <Chips options={[{ id: 'no', label: 'Sem prazo' }, { id: 'yes', label: 'Definir prazo' }]} value={hasDeadline} onChange={setHasDeadline} />
      {hasDeadline === 'yes' ? <DateField label="Quero concluir até" value={deadline} onChange={setDeadline} /> : null}
    </Sheet>
  );
}

function MoveSheet({ goal, saved, onClose }) {
  const { state, saveTx, today } = useFinance();
  const [mode, setMode] = useState('deposit');
  const [cents, setCents] = useState(0);
  const [accountId, setAccountId] = useState('');
  const [date, setDate] = useState(today);

  useEffect(() => {
    if (!goal) return;
    setMode('deposit'); setCents(0); setDate(today); setAccountId(state.accounts[0].id);
  }, [goal]);

  if (!goal) return null;
  const submit = () => {
    if (cents <= 0) return Alert.alert('Valor inválido', 'Informe um valor maior que zero.');
    if (mode === 'withdraw' && cents > saved) return Alert.alert('Valor acima do guardado', `Você tem ${formatBRL(saved)} guardados nesta meta.`);
    saveTx({
      id: `${Date.now()}${Math.floor(Math.random() * 1000)}`, kind: 'goal', goalId: goal.id, category: 'meta', date, cents, accountId,
      type: mode === 'deposit' ? 'out' : 'in',
      description: `${mode === 'deposit' ? 'Aporte' : 'Retirada'} · ${goal.name}`,
    });
    onClose();
  };
  return (
    <Sheet visible onClose={onClose} onSave={submit} title={goal.name} saveLabel={mode === 'deposit' ? 'Guardar' : 'Retirar'}>
      <Segmented value={mode} onChange={setMode} options={[{ id: 'deposit', label: 'Guardar' }, { id: 'withdraw', label: 'Retirar' }]} />
      <MoneyField cents={cents} onChange={setCents} hint={mode === 'withdraw' ? `Guardado na meta: ${formatBRL(saved)}` : undefined} />
      <Label>{mode === 'deposit' ? 'Sai da conta' : 'Volta para a conta'}</Label>
      <Chips options={state.accounts.map((a) => ({ id: a.id, label: a.name, icon: 'wallet-outline' }))} value={accountId} onChange={setAccountId} />
      <DateField value={date} onChange={setDate} />
    </Sheet>
  );
}

export default function GoalsView() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { state, today } = useFinance();
  const [sheet, setSheet] = useState({ visible: false, editing: null });
  const [move, setMove] = useState(null);

  const message = (g, p) => {
    if (p.status === 'done') return { text: 'Meta concluída!', color: C.in };
    if (p.status === 'late') return { text: `Prazo vencido em ${isoToBR(g.deadline)}. Faltam ${formatBRL(p.remaining)}.`, color: C.out };
    if (p.status === 'ok') return { text: `Guarde ${formatBRL(p.perMonth)} por mês até ${labelYM(g.deadline.slice(0, 7))} (${p.monthsLeft} ${p.monthsLeft === 1 ? 'mês' : 'meses'}).`, color: C.muted };
    return { text: `Faltam ${formatBRL(p.remaining)}.`, color: C.muted };
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150, gap: 12 }}>
      {state.goals.length === 0 && <Text style={s.empty}>Crie metas como viagem, reserva de emergência ou um bem que quer comprar. O app calcula quanto guardar por mês.</Text>}
      {state.goals.map((g) => {
        const saved = goalSaved(g.id, state.transactions);
        const p = goalPlan(g, saved, today);
        const m = message(g, p);
        return (
          <View key={g.id} style={s.card}>
            <View style={s.top}>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{g.name}</Text>
                <Text style={s.amounts}>{formatBRL(saved)} <Text style={s.of}>de {formatBRL(g.targetCents)}</Text></Text>
              </View>
              <Text style={[s.pct, p.status === 'done' && { color: C.in }]}>{Math.round(p.pct * 100)}%</Text>
              <TouchableOpacity style={s.edit} onPress={() => setSheet({ visible: true, editing: g })} accessibilityRole="button" accessibilityLabel={`Editar meta ${g.name}`}>
                <Ionicons name="create-outline" size={22} color={C.muted} />
              </TouchableOpacity>
            </View>
            <View style={{ marginTop: 12 }}><ProgressBar pct={p.pct} color={p.status === 'done' ? C.in : C.primary} /></View>
            <Text style={[s.msg, { color: m.color }]}>{m.text}</Text>
            <Button label="Guardar ou retirar" icon="swap-vertical-outline" variant="outline" onPress={() => setMove({ goal: g, saved })} style={{ marginTop: 12 }} />
          </View>
        );
      })}
      <Button label="Nova meta" icon="add" variant="outline" onPress={() => setSheet({ visible: true, editing: null })} />
      <Text style={s.note}>Guardar dinheiro numa meta tira o valor da conta escolhida, mas não conta como gasto nos relatórios.</Text>

      <GoalSheet {...sheet} onClose={() => setSheet({ visible: false, editing: null })} />
      <MoveSheet goal={move?.goal} saved={move?.saved || 0} onClose={() => setMove(null)} />
    </ScrollView>
  );
}
const makeStyles = (C) => StyleSheet.create({
  empty: { color: C.muted, lineHeight: 20 },
  note: { color: C.muted, fontSize: 12, lineHeight: 17 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontWeight: '700', color: C.ink, fontSize: 16 },
  amounts: { color: C.ink, fontWeight: '800', fontSize: 18, marginTop: 4 },
  of: { color: C.muted, fontWeight: '500', fontSize: 13 },
  pct: { color: C.primary, fontWeight: '800', fontSize: 18 },
  edit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  msg: { fontSize: 13, marginTop: 10, lineHeight: 18 },
});
