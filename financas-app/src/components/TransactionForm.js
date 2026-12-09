import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, CATEGORIES } from '../theme';
import { formatBRL, todayISO, isoToBR, brToISO } from '../utils';
import { useFinance } from '../store';

export default function TransactionForm() {
  const { form, closeForm, saveTx } = useFinance();
  const [type, setType] = useState('out');
  const [digits, setDigits] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('outros');
  const [date, setDate] = useState(isoToBR(todayISO()));
  const amountInputRef = useRef(null);

  useEffect(() => {
    if (!form.visible) return;
    const e = form.editing;
    setType(e ? e.type : 'out');
    setDigits(e ? String(Math.round(e.amount * 100)) : '');
    setDesc(e ? e.description : '');
    setCategory(e ? e.category : 'outros');
    setDate(isoToBR(e ? e.date : todayISO()));
  }, [form.visible, form.editing]);

  const amount = (parseInt(digits || '0', 10) || 0) / 100;
  const color = type === 'in' ? C.in : C.out;

  const switchType = (t) => {
    setType(t);
    setCategory(CATEGORIES[t].at(-1).id);
  };

  const onDate = (v) => {
    const d = v.replace(/\D/g, '').slice(0, 8);
    setDate([d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/'));
  };

  const submit = () => {
    const iso = brToISO(date);
    if (amount <= 0) return Alert.alert('Valor inválido', 'Informe um valor maior que zero.');
    if (!iso) return Alert.alert('Data inválida', 'Use o formato DD/MM/AAAA.');
    saveTx({
      id: form.editing?.id || `${Date.now()}${Math.floor(Math.random() * 1000)}`,
      type, amount, category, description: desc.trim(), date: iso,
    });
    closeForm();
  };

  return (
    <Modal visible={form.visible} animationType="slide" onRequestClose={closeForm}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <TouchableOpacity onPress={closeForm} hitSlop={12}><Ionicons name="close" size={26} color={C.ink} /></TouchableOpacity>
          <Text style={s.hTitle}>{form.editing ? 'Editar lançamento' : 'Novo lançamento'}</Text>
          <View style={{ width: 26 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }} keyboardShouldPersistTaps="handled">
          <View style={s.toggle}>
            {[['out', 'Saída'], ['in', 'Entrada']].map(([t, l]) => (
              <TouchableOpacity key={t} style={[s.tBtn, type === t && { backgroundColor: t === 'in' ? C.in : C.out }]} onPress={() => switchType(t)}>
                <Text style={[s.tTxt, type === t && { color: '#fff' }]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View>
            <Text style={s.label}>Valor</Text>

            <TouchableOpacity
              activeOpacity={1}
              onPress={() => amountInputRef.current?.focus()}
              style={s.amountContainer}
            >
              <Text style={[s.amount, { color }]}>
                {formatBRL(amount)}
              </Text>

              <TextInput
                ref={amountInputRef}
                style={s.amountInput}
                keyboardType="number-pad"
                value={digits}
                onChangeText={(v) =>
                  setDigits(v.replace(/\D/g, '').slice(0, 11))
                }
                autoFocus={!form.editing}
                caretHidden
              />
            </TouchableOpacity>

            <Text style={s.hint}>
              Digite os números; os centavos entram sozinhos.
            </Text>
          </View>

          <View>
            <Text style={s.label}>Descrição</Text>
            <TextInput style={s.input} value={desc} onChangeText={setDesc} placeholder="Ex.: Supermercado" placeholderTextColor={C.muted} />
          </View>

          <View>
            <Text style={s.label}>Data</Text>
            <TextInput style={s.input} value={date} onChangeText={onDate} keyboardType="number-pad" placeholder="DD/MM/AAAA" placeholderTextColor={C.muted} />
          </View>

          <View>
            <Text style={s.label}>Categoria</Text>
            <View style={s.chips}>
              {CATEGORIES[type].map((c) => {
                const on = category === c.id;
                return (
                  <TouchableOpacity key={c.id} style={[s.chip, on && { backgroundColor: color, borderColor: color }]} onPress={() => setCategory(c.id)}>
                    <Ionicons name={c.icon} size={16} color={on ? '#fff' : C.ink} />
                    <Text style={[s.chipTxt, on && { color: '#fff' }]}>{c.nome}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>
        <TouchableOpacity style={[s.save, { backgroundColor: color }]} onPress={submit}>
          <Text style={s.saveTxt}>Salvar lançamento</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 12 },
  hTitle: { fontSize: 17, fontWeight: '700', color: C.ink },
  toggle: { flexDirection: 'row', backgroundColor: C.line, borderRadius: 12, padding: 4 },
  tBtn: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  tTxt: { fontWeight: '700', color: C.ink },
  label: { fontSize: 13, color: C.muted, marginBottom: 6, fontWeight: '600' },
  amount: { fontSize: 38, fontWeight: '800' },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  hint: { fontSize: 12, color: C.muted, marginTop: 2 },
  input: { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 14, fontSize: 16, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  chipTxt: { fontSize: 13, fontWeight: '600', color: C.ink },
  save: { margin: 20, padding: 16, borderRadius: 14, alignItems: 'center' },
  saveTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
  amountContainer: {
    position: 'relative',
    justifyContent: 'center',
    minHeight: 52,
  },

  amountInput: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    opacity: 0,
  },
});
