import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { formatBRL, isoToBR, labelYM, shiftYM, uid } from '../utils';
import { cardInvoice, cardUsed, invoiceMonthOf } from '../logic';
import { useFinance } from '../store';
import ReminderSettings from '../components/ReminderSettings';
import { Sheet, TextField, MoneyField, DateField, Chips, Label, Button, ProgressBar } from '../components/ui';

const clampDay = (v) => v.replace(/\D/g, '').slice(0, 2);
const validDay = (v) => Number(v) >= 1 && Number(v) <= 28;

function CardSheet({ editing, visible, onClose }) {
  const { state, saveCard, removeCard } = useFinance();
  const [name, setName] = useState('');
  const [limit, setLimit] = useState(0);
  const [closing, setClosing] = useState('');
  const [due, setDue] = useState('');
  const [accountId, setAccountId] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName(editing?.name || '');
    setLimit(editing?.limitCents || 0);
    setClosing(editing ? String(editing.closingDay) : '');
    setDue(editing ? String(editing.dueDay) : '');
    setAccountId(editing?.accountId || state.accounts[0].id);
  }, [visible, editing]);

  const save = () => {
    if (!name.trim()) return Alert.alert('Nome obrigatório', 'Dê um nome para o cartão.');
    if (!validDay(closing) || !validDay(due)) return Alert.alert('Dias inválidos', 'Informe dias de fechamento e vencimento entre 1 e 28.');
    saveCard({ id: editing?.id || uid(), name: name.trim(), limitCents: limit, closingDay: Number(closing), dueDay: Number(due), accountId });
    onClose();
  };
  const del = () =>
    Alert.alert('Excluir cartão', `Excluir "${editing.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir', style: 'destructive',
        onPress: () => {
          const reason = removeCard(editing.id);
          if (reason) Alert.alert('Não foi possível excluir', reason);
          else onClose();
        },
      },
    ]);

  return (
    <Sheet
      visible={visible} onClose={onClose} onSave={save} title={editing ? 'Editar cartão' : 'Novo cartão'}
      footer={editing ? <Button label="Excluir cartão" variant="danger" onPress={del} /> : null}
    >
      <TextField label="Nome" value={name} onChangeText={setName} placeholder="Ex.: Visa Gold" />
      <MoneyField label="Limite" cents={limit} onChange={setLimit} />
      <TextField label="Dia de fechamento" value={closing} onChangeText={(v) => setClosing(clampDay(v))} keyboardType="number-pad" placeholder="1 a 28" hint="Compras depois desse dia entram na fatura do mês seguinte." />
      <TextField label="Dia de vencimento" value={due} onChangeText={(v) => setDue(clampDay(v))} keyboardType="number-pad" placeholder="1 a 28" />
      <Label>Conta usada para pagar a fatura</Label>
      <Chips options={state.accounts.map((a) => ({ id: a.id, label: a.name, icon: 'wallet-outline' }))} value={accountId} onChange={setAccountId} />
    </Sheet>
  );
}

function InvoiceSheet({ card, initialMonth, onClose, onPay }) {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { state } = useFinance();
  const [ym, setYm] = useState(initialMonth);
  useEffect(() => { if (initialMonth) setYm(initialMonth); }, [initialMonth, card]);
  if (!card || !ym) return null;
  const inv = cardInvoice(card, state.transactions, ym);

  return (
    <Sheet visible onClose={onClose} title={card.name}>
      <View style={s.monthRow}>
        <TouchableOpacity style={s.navBtn} onPress={() => setYm(shiftYM(ym, -1))} accessibilityRole="button" accessibilityLabel="Fatura anterior">
          <Ionicons name="chevron-back" size={22} color={C.ink} />
        </TouchableOpacity>
        <Text style={s.monthLabel}>Fatura de {labelYM(ym)}</Text>
        <TouchableOpacity style={s.navBtn} onPress={() => setYm(shiftYM(ym, 1))} accessibilityRole="button" accessibilityLabel="Próxima fatura">
          <Ionicons name="chevron-forward" size={22} color={C.ink} />
        </TouchableOpacity>
      </View>

      <View style={s.sum}>
        <View style={s.sumRow}><Text style={s.sumL}>Total</Text><Text style={s.sumV}>{formatBRL(inv.total)}</Text></View>
        <View style={s.sumRow}><Text style={s.sumL}>Pago</Text><Text style={[s.sumV, { color: C.in }]}>{formatBRL(inv.paid)}</Text></View>
        <View style={s.sumRow}><Text style={s.sumL}>Restante</Text><Text style={[s.sumV, inv.remaining > 0 && { color: C.out }]}>{formatBRL(inv.remaining)}</Text></View>
        <View style={s.sumRow}><Text style={s.sumL}>Vencimento</Text><Text style={s.sumV}>{isoToBR(inv.dueDate)}</Text></View>
      </View>

      {inv.remaining > 0 ? <Button label="Pagar fatura" icon="checkmark-circle-outline" onPress={() => onPay(card, ym, inv.remaining)} /> : null}

      <Label>Compras desta fatura</Label>
      {inv.charges.length === 0 ? <Text style={s.empty}>Nenhuma compra nesta fatura.</Text> : inv.charges.map((t) => (
        <View key={t.id} style={s.charge} accessible accessibilityLabel={`${t.description || 'Compra'}, ${isoToBR(t.date)}, ${formatBRL(t.cents)}`}>
          <View style={{ flex: 1 }}>
            <Text style={s.chargeT} numberOfLines={1}>{t.description || 'Compra'}</Text>
            <Text style={s.chargeS}>{isoToBR(t.date)}</Text>
          </View>
          <Text style={s.chargeV}>{formatBRL(t.cents)}</Text>
        </View>
      ))}
    </Sheet>
  );
}

function PaySheet({ pay, onClose }) {
  const { state, saveTx, today } = useFinance();
  const [cents, setCents] = useState(0);
  const [accountId, setAccountId] = useState('');
  const [date, setDate] = useState(today);

  useEffect(() => {
    if (!pay) return;
    setCents(pay.remaining);
    setAccountId(pay.card.accountId || state.accounts[0].id);
    setDate(today);
  }, [pay]);

  if (!pay) return null;
  const submit = () => {
    if (cents <= 0) return Alert.alert('Valor inválido', 'Informe um valor maior que zero.');
    saveTx({
      id: `${Date.now()}${Math.floor(Math.random() * 1000)}`, type: 'out', kind: 'invoice', cents, category: 'fatura', date,
      description: `Fatura ${pay.card.name} · ${labelYM(pay.invoiceMonth)}`, cardId: pay.card.id, invoiceMonth: pay.invoiceMonth, accountId,
    });
    onClose();
  };
  return (
    <Sheet visible onClose={onClose} onSave={submit} saveLabel="Confirmar pagamento" title={`Pagar fatura · ${pay.card.name}`}>
      <MoneyField label="Valor pago" cents={cents} onChange={setCents} hint={`Restante da fatura: ${formatBRL(pay.remaining)}. Pode pagar só uma parte.`} />
      <Label>Sai da conta</Label>
      <Chips options={state.accounts.map((a) => ({ id: a.id, label: a.name, icon: 'wallet-outline' }))} value={accountId} onChange={setAccountId} />
      <DateField label="Data do pagamento" value={date} onChange={setDate} />
    </Sheet>
  );
}

export default function CardsView() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { state, today } = useFinance();
  const [sheet, setSheet] = useState({ visible: false, editing: null });
  const [invoice, setInvoice] = useState(null); // { card, month }
  const [pay, setPay] = useState(null);

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150, gap: 12 }}>
      {state.cards.length === 0 && <Text style={s.empty}>Cadastre seus cartões para acompanhar limite, faturas e vencimentos.</Text>}
      {state.cards.length > 0 && <ReminderSettings />}
      {state.cards.map((c) => {
        const used = cardUsed(c, state.transactions);
        const pct = c.limitCents > 0 ? used / c.limitCents : 0;
        const barColor = pct >= 1 ? C.out : pct >= 0.8 ? C.warn : C.primary;
        const month = invoiceMonthOf(today, c.closingDay);
        const inv = cardInvoice(c, state.transactions, month);
        const settled = inv.total > 0 && inv.remaining === 0;
        return (
          <View key={c.id} style={s.card}>
            <View style={s.cardTop}>
              <View style={s.icon}><Ionicons name="card-outline" size={22} color={C.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{c.name}</Text>
                <Text style={s.sub}>Fecha dia {c.closingDay} · vence dia {c.dueDay}</Text>
              </View>
              <TouchableOpacity style={s.edit} onPress={() => setSheet({ visible: true, editing: c })} accessibilityRole="button" accessibilityLabel={`Editar cartão ${c.name}`}>
                <Ionicons name="create-outline" size={22} color={C.muted} />
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 14 }}><ProgressBar pct={Math.min(pct, 1)} color={barColor} /></View>
            <Text style={s.sub}>
              Usado {formatBRL(used)} de {formatBRL(c.limitCents)} · disponível {formatBRL(Math.max(0, c.limitCents - used))}
            </Text>

            <View style={s.invRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.invLabel}>Fatura atual ({labelYM(month)})</Text>
                <Text style={s.invValue}>{formatBRL(inv.total)}</Text>
                <Text style={[s.sub, settled && { color: C.in }]}>{settled ? 'Paga' : `Vence em ${isoToBR(inv.dueDate)}${inv.paid > 0 ? ` · restam ${formatBRL(inv.remaining)}` : ''}`}</Text>
              </View>
              <Button label="Ver fatura" variant="outline" onPress={() => setInvoice({ card: c, month })} />
            </View>
          </View>
        );
      })}
      <Button label="Novo cartão" icon="add" variant="outline" onPress={() => setSheet({ visible: true, editing: null })} />
      <Text style={s.note}>Registre compras no cartão pelo botão +, escolhendo o cartão em "Pago com". Elas entram na fatura conforme o dia de fechamento e só saem da conta quando você paga a fatura.</Text>

      <CardSheet {...sheet} onClose={() => setSheet({ visible: false, editing: null })} />
      {invoice && (
        <InvoiceSheet
          card={invoice.card} initialMonth={invoice.month} onClose={() => setInvoice(null)}
          onPay={(card, invoiceMonth, remaining) => { setInvoice(null); setPay({ card, invoiceMonth, remaining }); }}
        />
      )}
      <PaySheet pay={pay} onClose={() => setPay(null)} />
    </ScrollView>
  );
}
const makeStyles = (C) => StyleSheet.create({
  empty: { color: C.muted, lineHeight: 20 },
  note: { color: C.muted, fontSize: 12, lineHeight: 17 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.primary + '24', alignItems: 'center', justifyContent: 'center' },
  edit: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '700', color: C.ink, fontSize: 15 },
  sub: { color: C.muted, fontSize: 12, marginTop: 6 },
  invRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line },
  invLabel: { color: C.muted, fontSize: 12 },
  invValue: { color: C.ink, fontSize: 20, fontWeight: '800', marginTop: 2 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  monthLabel: { color: C.ink, fontWeight: '700', fontSize: 16 },
  sum: { backgroundColor: C.card, borderRadius: 14, padding: 14, gap: 8 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sumL: { color: C.muted },
  sumV: { color: C.ink, fontWeight: '700' },
  charge: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  chargeT: { color: C.ink, fontWeight: '600' },
  chargeS: { color: C.muted, fontSize: 12, marginTop: 2 },
  chargeV: { color: C.ink, fontWeight: '700' },
});
