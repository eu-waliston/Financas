import React, { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { AppState } from 'react-native';
import { currentYM, todayISO } from './utils';
import {
  reducer, initialState, computeTotals, effectiveBudgets, exportData, accountBalance, cardUsed,
  canRemoveAccount, canRemoveCard, buildInvoiceReminders,
} from './logic';
import { loadData, saveData, loadSettings, saveSettings, DEFAULT_SETTINGS } from './storage';
import { syncReminders } from './notifications';

const Ctx = createContext(null);
export const useFinance = () => useContext(Ctx);

export function FinanceProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [month, setMonth] = useState(currentYM());
  const [form, setForm] = useState({ visible: false, editing: null, preset: null });
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [tick, setTick] = useState(0); // muda quando o app volta ao primeiro plano, para reagendar os avisos

  useEffect(() => {
    loadData().then((data) => dispatch({ type: 'load', data }));
    loadSettings().then((v) => { setSettings(v); setSettingsLoaded(true); });
  }, []);

  // Cria os lançamentos recorrentes vencidos ao abrir o app e sempre que ele volta para o primeiro plano
  useEffect(() => {
    if (state.loaded) dispatch({ type: 'recurring-run', today: todayISO() });
  }, [state.loaded]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        dispatch({ type: 'recurring-run', today: todayISO() });
        setTick((t) => t + 1);
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (state.loaded) saveData(exportData(state)).catch(() => {});
  }, [state]);

  // Reagenda os lembretes sempre que cartões, lançamentos ou preferências mudam (com pequena espera)
  useEffect(() => {
    if (!state.loaded || !settingsLoaded) return undefined;
    const id = setTimeout(() => {
      const plan = settings.remind ? buildInvoiceReminders(state.cards, state.transactions, todayISO(), settings, new Date()) : [];
      syncReminders(plan).catch(() => {});
    }, 600);
    return () => clearTimeout(id);
  }, [state.loaded, state.cards, state.transactions, settings, settingsLoaded, tick]);

  const monthTx = useMemo(
    () =>
      state.transactions
        .filter((t) => t.date.startsWith(month))
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id))),
    [state.transactions, month]
  );
  const totals = useMemo(() => computeTotals(monthTx), [monthTx]);
  const budgets = useMemo(() => effectiveBudgets(state.budgets, month), [state.budgets, month]);

  const today = todayISO();
  const balances = useMemo(
    () => Object.fromEntries(state.accounts.map((a) => [a.id, accountBalance(a, state.transactions, today)])),
    [state.accounts, state.transactions, today]
  );
  const accountsTotal = useMemo(() => Object.values(balances).reduce((n, v) => n + v, 0), [balances]);
  const cardsOwed = useMemo(
    () => state.cards.reduce((n, c) => n + cardUsed(c, state.transactions), 0),
    [state.cards, state.transactions]
  );

  // As remoções que podem ser recusadas devolvem o motivo (texto) ou null quando deu certo
  const guarded = (check, action) => (id) => {
    const reason = check(state, id);
    if (!reason) dispatch({ ...action, id });
    return reason;
  };

  const value = {
    state, month, setMonth, monthTx, totals, budgets, form, balances, accountsTotal, cardsOwed, today, settings,
    updateSettings: (patch) =>
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        saveSettings(next).catch(() => {});
        return next;
      }),
    openForm: (editing = null, preset = null) => setForm({ visible: true, editing, preset }),
    closeForm: () => setForm({ visible: false, editing: null, preset: null }),
    saveTx: (tx) => dispatch({ type: 'save', tx }),
    removeTx: (id) => dispatch({ type: 'remove', id }),
    setBudget: (id, cents) => dispatch({ type: 'budget', month, id, cents }),
    saveAccount: (item) => dispatch({ type: 'account-save', item }),
    removeAccount: guarded(canRemoveAccount, { type: 'account-remove' }),
    saveCard: (item) => dispatch({ type: 'card-save', item }),
    removeCard: guarded(canRemoveCard, { type: 'card-remove' }),
    saveGoal: (item) => dispatch({ type: 'goal-save', item }),
    removeGoal: (id) => dispatch({ type: 'goal-remove', id }),
    saveRecurring: (item) => dispatch({ type: 'recurring-save', item, today: todayISO() }),
    removeRecurring: (id) => dispatch({ type: 'recurring-remove', id }),
    importData: (data) => {
      dispatch({ type: 'load', data });
      dispatch({ type: 'recurring-run', today: todayISO() });
    },
    resetAll: () => dispatch({ type: 'reset' }),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
