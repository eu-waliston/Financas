import React, { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { currentYM } from './utils';

const KEY = '@financas:v1';
const Ctx = createContext(null);
export const useFinance = () => useContext(Ctx);

function reducer(s, a) {
  switch (a.type) {
    case 'load':
      return { ...s, ...a.data, loaded: true };
    case 'save': {
      const exists = s.transactions.some((t) => t.id === a.tx.id);
      return {
        ...s,
        transactions: exists ? s.transactions.map((t) => (t.id === a.tx.id ? a.tx : t)) : [a.tx, ...s.transactions],
      };
    }
    case 'remove':
      return { ...s, transactions: s.transactions.filter((t) => t.id !== a.id) };
    case 'budget':
      return { ...s, budgets: { ...s.budgets, [a.id]: a.value } };
    case 'reset':
      return { transactions: [], budgets: {}, loaded: true };
    default:
      return s;
  }
}

export function FinanceProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, { transactions: [], budgets: {}, loaded: false });
  const [month, setMonth] = useState(currentYM());
  const [form, setForm] = useState({ visible: false, editing: null });

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => dispatch({ type: 'load', data: raw ? JSON.parse(raw) : {} }))
      .catch(() => dispatch({ type: 'load', data: {} }));
  }, []);

  useEffect(() => {
    if (state.loaded) {
      AsyncStorage.setItem(KEY, JSON.stringify({ transactions: state.transactions, budgets: state.budgets })).catch(() => { });
    }
  }, [state.transactions, state.budgets, state.loaded]);

  const monthTx = useMemo(
    () =>
      state.transactions
        .filter((t) => t.date.startsWith(month))
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id))),
    [state.transactions, month]
  );

  const totals = useMemo(() => {
    const t = { in: 0, out: 0 };
    const byCat = {};
    monthTx.forEach((x) => {
      t[x.type] += x.amount;
      if (x.type === 'out') byCat[x.category] = (byCat[x.category] || 0) + x.amount;
    });
    return { ...t, saldo: t.in - t.out, byCat };
  }, [monthTx]);

  const value = {
    state, month, setMonth, monthTx, totals, form,
    openForm: (editing = null) => setForm({ visible: true, editing }),
    closeForm: () => setForm({ visible: false, editing: null }),
    saveTx: (tx) => dispatch({ type: 'save', tx }),
    removeTx: (id) => dispatch({ type: 'remove', id }),
    setBudget: (id, v) => dispatch({ type: 'budget', id, value: v }),
    resetAll: () => dispatch({ type: 'reset' }),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
