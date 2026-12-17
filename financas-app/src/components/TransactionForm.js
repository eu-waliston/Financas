import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useTheme, CATEGORIES } from '../theme';
import { todayISO, uid } from '../utils';
import { useFinance } from '../store';
import { Sheet, Segmented, MoneyField, TextField, DateField, Chips, Label } from './ui';

const REPEAT = [
  { id: 'none', label: 'Não repete' },
  { id: 'monthly', label: 'Mensal' },
  { id: 'weekly', label: 'Semanal' },
  { id: 'yearly', label: 'Anual' },
];

export default function TransactionForm() {
  const C = useTheme();
  const { state, form, closeForm, saveTx, saveRecurring } = useFinance();
  const [type, setType] = useState('out');
  const [cents, setCents] = useState(0);
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('outros');
  const [date, setDate] = useState(todayISO());
  const [source, setSource] = useState('');
  const [repeat, setRepeat] = useState('none');
  const [count, setCount] = useState('');

  useEffect(() => {
    if (!form.visible) return;
    const e = form.editing;
    setType(e ? e.type : 'out');
    setCents(e ? e.cents : 0);
    setDesc(e ? e.description : '');
    setCategory(e ? e.category : 'outros');
    setDate(e ? e.date : todayISO());
    setSource(e ? (e.cardId ? `card:${e.cardId}` : `acc:${e.accountId}`) : `acc:${state.accounts[0].id}`);
    setRepeat(form.preset?.repeat || 'none');
    setCount('');
  }, [form.visible, form.editing, form.preset]);

  const color = type === 'in' ? C.in : C.out;
  const switchType = (t) => {
    setType(t);
    setCategory(CATEGORIES[t][CATEGORIES[t].length - 1].id);
    if (t === 'in' && source.startsWith('card:')) setSource(`acc:${state.accounts[0].id}`);
  };

  const sources = [
    ...state.accounts.map((a) => ({ id: `acc:${a.id}`, label: a.name, icon: 'wallet-outline' })),
    ...(type === 'out' ? state.cards.map((c) => ({ id: `card:${c.id}`, label: c.name, icon: 'card-outline' })) : []),
  ];

  const submit = () => {
    if (cents <= 0) return Alert.alert('Valor inválido', 'Informe um valor maior que zero.');
    const onCard = source.startsWith('card:');
    const ref = source.slice(source.indexOf(':') + 1);

    if (repeat !== 'none' && !form.editing) {
      const n = parseInt(count, 10);
      saveRecurring({
        id: uid(), type, cents, category, description: desc.trim(), frequency: repeat, startDate: date,
        accountId: onCard ? null : ref, cardId: onCard ? ref : null,
        count: n > 0 ? n : null, generated: 0,
      });
      return closeForm();
    }

    const base = { ...(form.editing || {}) };
    delete base.accountId;
    delete base.cardId;
    saveTx({
      ...base,
      id: form.editing?.id || `${Date.now()}${Math.floor(Math.random() * 1000)}`,
      type, cents, category, description: desc.trim(), date, kind: 'normal',
      ...(onCard ? { cardId: ref } : { accountId: ref }),
    });
    closeForm();
  };

  return (
    <Sheet
      visible={form.visible} onClose={closeForm} onSave={submit} saveColor={color}
      title={form.editing ? 'Editar lançamento' : 'Novo lançamento'} saveLabel={repeat !== 'none' && !form.editing ? 'Salvar recorrência' : 'Salvar lançamento'}
    >
      <Segmented value={type} onChange={switchType} options={[{ id: 'out', label: 'Saída', color: C.out }, { id: 'in', label: 'Entrada', color: C.in }]} />
      <MoneyField cents={cents} onChange={setCents} color={color} autoFocus={!form.editing} />
      <TextField label="Descrição" value={desc} onChangeText={setDesc} placeholder="Ex.: Supermercado" />
      <DateField label={repeat !== 'none' && !form.editing ? 'Primeira data' : 'Data'} value={date} onChange={setDate} />
      {sources.length > 1 || state.cards.length > 0 ? (
        <>
          <Label>{type === 'out' ? 'Pago com' : 'Recebido em'}</Label>
          <Chips options={sources} value={source} onChange={setSource} color={color} />
        </>
      ) : null}
      <Label>Categoria</Label>
      <Chips options={CATEGORIES[type].map((c) => ({ id: c.id, label: c.nome, icon: c.icon }))} value={category} onChange={setCategory} color={color} />
      {!form.editing ? (
        <>
          <Label>Repetir</Label>
          <Chips options={REPEAT} value={repeat} onChange={setRepeat} color={color} />
          {repeat !== 'none' ? (
            <TextField
              label="Número de parcelas" value={count} keyboardType="number-pad" placeholder="Vazio = sem data final"
              onChangeText={(v) => setCount(v.replace(/\D/g, '').slice(0, 3))}
              hint="Para compras parceladas, escolha Mensal e informe as parcelas. Cada parcela cai na fatura do mês certo."
            />
          ) : null}
        </>
      ) : null}
    </Sheet>
  );
}
