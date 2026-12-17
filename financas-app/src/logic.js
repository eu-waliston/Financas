// Lógica pura (sem React Native): fácil de testar com Jest.
import { shiftYM, isoToBR, addDays, ymd, monthDiff, isoToDate, formatBRL } from './utils';

export const VERSION = 3;
export const BASE_KEY = '0000-00'; // orçamento "padrão", vale para qualquer mês anterior a um ajuste
export const DEFAULT_ACCOUNT_ID = 'conta-principal';
export const ACCOUNT_TYPE_IDS = ['checking', 'savings', 'wallet', 'investment'];
export const FREQUENCIES = ['monthly', 'weekly', 'yearly'];
const KINDS = ['normal', 'invoice', 'goal']; // normal = receita/despesa; invoice = pagamento de fatura; goal = aporte/retirada de meta
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const isStr = (x) => typeof x === 'string' && x.length > 0;
const isInt = (x, min) => Number.isInteger(x) && x >= min;
const isNormal = (t) => !t.kind || t.kind === 'normal';

export const defaultAccount = () => ({ id: DEFAULT_ACCOUNT_ID, name: 'Conta principal', type: 'checking', initialCents: 0 });
export const emptyData = () => ({
  version: VERSION, transactions: [], budgets: {}, accounts: [defaultAccount()], cards: [], goals: [], recurring: [],
});
const pickData = (d) => ({
  transactions: d.transactions, budgets: d.budgets, accounts: d.accounts, cards: d.cards, goals: d.goals, recurring: d.recurring,
});
export const initialState = () => ({ ...pickData(emptyData()), loaded: false });

/* ------------------------------ Migração e validação ------------------------------ */

const validTx = (t) =>
  t && isStr(t.id) && (t.type === 'in' || t.type === 'out') && Number.isInteger(t.cents) && t.cents > 0 &&
  isStr(t.category) && ISO.test(t.date || '');

const cleanAccount = (a) =>
  a && isStr(a.id) && isStr(a.name) && Number.isInteger(a.initialCents)
    ? { id: a.id, name: a.name, type: ACCOUNT_TYPE_IDS.includes(a.type) ? a.type : 'checking', initialCents: a.initialCents }
    : null;

const cleanCard = (c) =>
  c && isStr(c.id) && isStr(c.name) && isInt(c.limitCents, 0) && isInt(c.closingDay, 1) && c.closingDay <= 28 && isInt(c.dueDay, 1) && c.dueDay <= 28
    ? { id: c.id, name: c.name, limitCents: c.limitCents, closingDay: c.closingDay, dueDay: c.dueDay, accountId: isStr(c.accountId) ? c.accountId : null }
    : null;

const cleanGoal = (g) =>
  g && isStr(g.id) && isStr(g.name) && isInt(g.targetCents, 1)
    ? { id: g.id, name: g.name, targetCents: g.targetCents, deadline: ISO.test(g.deadline || '') ? g.deadline : null }
    : null;

const cleanRecurring = (r) =>
  r && isStr(r.id) && (r.type === 'in' || r.type === 'out') && isInt(r.cents, 1) && isStr(r.category) &&
  FREQUENCIES.includes(r.frequency) && ISO.test(r.startDate || '')
    ? {
        id: r.id, type: r.type, cents: r.cents, category: r.category,
        description: typeof r.description === 'string' ? r.description : '',
        accountId: isStr(r.accountId) ? r.accountId : null, cardId: isStr(r.cardId) ? r.cardId : null,
        frequency: r.frequency, startDate: r.startDate,
        count: isInt(r.count, 1) ? r.count : null, generated: isInt(r.generated, 0) ? r.generated : 0,
      }
    : null;

function normalizeTx(t, firstAcc, accIds, cardIds) {
  let kind = KINDS.includes(t.kind) ? t.kind : 'normal';
  if (kind === 'invoice' && !cardIds.has(t.cardId)) kind = 'normal';
  const out = {
    id: t.id, type: t.type, cents: t.cents, category: t.category, date: t.date, kind,
    description: typeof t.description === 'string' ? t.description : '',
  };
  if (kind === 'normal' && t.type === 'out' && cardIds.has(t.cardId)) {
    out.cardId = t.cardId; // compra no cartão: não mexe no saldo de nenhuma conta
  } else {
    out.accountId = accIds.has(t.accountId) ? t.accountId : firstAcc;
    if (kind === 'invoice') { out.cardId = t.cardId; out.invoiceMonth = t.invoiceMonth; }
  }
  if (kind === 'goal' && isStr(t.goalId)) out.goalId = t.goalId;
  if (isStr(t.recurringId)) out.recurringId = t.recurringId;
  return out;
}

/**
 * Converte qualquer formato salvo (v1, v2 ou v3) para o formato atual.
 * v1: amount em reais; budgets { categoria: reais }
 * v2: cents inteiros; budgets { 'AAAA-MM': { categoria: cents } }
 * v3: contas, cartões, metas e recorrências; lançamentos com accountId/cardId/kind
 */
export function migrate(raw) {
  if (!raw || typeof raw !== 'object') return emptyData();
  const version = raw.version || 1;
  let txs = Array.isArray(raw.transactions) ? raw.transactions : [];
  let budgets = raw.budgets && typeof raw.budgets === 'object' ? raw.budgets : {};

  if (version < 2) {
    txs = txs.map(({ amount, ...t }) => ({ ...t, cents: Math.round((Number(amount) || 0) * 100) }));
    const entries = Object.entries(budgets)
      .map(([k, v]) => [k, Math.round((Number(v) || 0) * 100)])
      .filter(([, v]) => v > 0);
    budgets = entries.length ? { [BASE_KEY]: Object.fromEntries(entries) } : {};
  }

  let accounts, cards, goals, recurring;
  if (version < 3) {
    accounts = [defaultAccount()];
    cards = []; goals = []; recurring = [];
    txs = txs.map((t) => ({ ...t, accountId: DEFAULT_ACCOUNT_ID }));
  } else {
    const list = (x, fn) => (Array.isArray(x) ? x.map(fn).filter(Boolean) : []);
    accounts = list(raw.accounts, cleanAccount);
    cards = list(raw.cards, cleanCard);
    goals = list(raw.goals, cleanGoal);
    recurring = list(raw.recurring, cleanRecurring);
    if (!accounts.length) accounts = [defaultAccount()];
  }

  const accIds = new Set(accounts.map((a) => a.id));
  const cardIds = new Set(cards.map((c) => c.id));
  cards = cards.map((c) => ({ ...c, accountId: accIds.has(c.accountId) ? c.accountId : null }));
  return {
    version: VERSION,
    transactions: txs.filter(validTx).map((t) => normalizeTx(t, accounts[0].id, accIds, cardIds)),
    budgets, accounts, cards, goals,
    recurring: recurring.map((r) => ({
      ...r, accountId: accIds.has(r.accountId) ? r.accountId : null, cardId: cardIds.has(r.cardId) ? r.cardId : null,
    })),
  };
}

export const exportData = (state) => ({ version: VERSION, ...pickData(state) });

/* ----------------------------------- Orçamentos ----------------------------------- */

// Orçamento vigente no mês: o último ajuste feito em um mês <= ao informado.
export function effectiveBudgets(budgets, month) {
  const keys = Object.keys(budgets).filter((k) => k <= month).sort();
  return keys.length ? budgets[keys[keys.length - 1]] : {};
}

/* ------------------------------------ Recorrências ------------------------------------ */

// Data da n-ésima ocorrência (n começa em 0). O dia vem sempre da data inicial, então
// uma regra do dia 31 volta ao dia 31 nos meses que têm 31 dias.
export function occurrenceDate(r, n) {
  const [y, m, d] = r.startDate.split('-').map(Number);
  if (r.frequency === 'weekly') return addDays(r.startDate, 7 * n);
  if (r.frequency === 'yearly') return ymd(y + n, m, d);
  const t = m - 1 + n;
  return ymd(y + Math.floor(t / 12), (t % 12) + 1, d);
}

export const nextOccurrence = (r) => (r.count != null && r.generated >= r.count ? null : occurrenceDate(r, r.generated));

export function describeSchedule(r) {
  const base = r.frequency === 'weekly' ? 'Semanal' : r.frequency === 'yearly' ? 'Anual' : `Mensal, dia ${Number(r.startDate.slice(8))}`;
  return r.count ? `${base} · ${Math.min(r.generated, r.count)} de ${r.count} parcelas` : `${base} · sem data final`;
}

// Cria os lançamentos vencidos até "today". Os ids são determinísticos (regra + número),
// então rodar duas vezes não duplica, e apagar um lançamento gerado não o recria.
export function runRecurring(s, today) {
  const created = [];
  let changed = false;
  const recurring = s.recurring.map((r) => {
    let n = r.generated || 0;
    const start = n;
    while (n - start < 1000) {
      if (r.count != null && n >= r.count) break;
      const date = occurrenceDate(r, n);
      if (date > today) break;
      const tx = {
        id: `${r.id}-${n}`, type: r.type, cents: r.cents, category: r.category, date, kind: 'normal', recurringId: r.id,
        description: r.count ? `${r.description || 'Parcela'} (${n + 1}/${r.count})` : r.description,
      };
      if (r.cardId && r.type === 'out') tx.cardId = r.cardId;
      else tx.accountId = r.accountId || s.accounts[0]?.id;
      created.push(tx);
      n++;
    }
    if (n === start) return r;
    changed = true;
    return { ...r, generated: n };
  });
  return changed ? { ...s, recurring, transactions: [...created.reverse(), ...s.transactions] } : s;
}

/* ------------------------------------- Contas ------------------------------------- */

export function accountBalance(account, txs, today) {
  let c = account.initialCents;
  for (const t of txs) {
    if (t.accountId !== account.id || t.date > today) continue;
    c += t.type === 'in' ? t.cents : -t.cents;
  }
  return c;
}

export function canRemoveAccount(s, id) {
  if (s.accounts.length <= 1) return 'Mantenha pelo menos uma conta.';
  if (s.transactions.some((t) => t.accountId === id)) return 'Esta conta tem lançamentos. Exclua ou edite esses lançamentos antes.';
  if (s.recurring.some((r) => r.accountId === id)) return 'Há recorrências usando esta conta. Exclua essas regras antes.';
  return null;
}

/* ------------------------------------- Cartões ------------------------------------- */

// Compras até o dia de fechamento entram na fatura do mês; depois, na do mês seguinte.
export const invoiceMonthOf = (date, closingDay) =>
  Number(date.slice(8)) > closingDay ? shiftYM(date.slice(0, 7), 1) : date.slice(0, 7);

export function invoiceDueDate(card, invoiceMonth) {
  const dueMonth = card.dueDay > card.closingDay ? invoiceMonth : shiftYM(invoiceMonth, 1);
  return ymd(Number(dueMonth.slice(0, 4)), Number(dueMonth.slice(5)), card.dueDay);
}

export function cardInvoice(card, txs, invoiceMonth) {
  const charges = txs
    .filter((t) => t.cardId === card.id && isNormal(t) && invoiceMonthOf(t.date, card.closingDay) === invoiceMonth)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const total = charges.reduce((n, t) => n + t.cents, 0);
  const paid = txs
    .filter((t) => t.kind === 'invoice' && t.cardId === card.id && t.invoiceMonth === invoiceMonth)
    .reduce((n, t) => n + t.cents, 0);
  return { charges, total, paid, remaining: Math.max(0, total - paid), dueDate: invoiceDueDate(card, invoiceMonth) };
}

// Limite comprometido: tudo o que foi comprado no cartão menos o que já foi pago de fatura.
export function cardUsed(card, txs) {
  let used = 0;
  for (const t of txs) {
    if (t.cardId !== card.id) continue;
    if (isNormal(t)) used += t.cents;
    else if (t.kind === 'invoice') used -= t.cents;
  }
  return Math.max(0, used);
}

/* ------------------------------ Lembretes de fatura ------------------------------ */

// Planeja as notificações de vencimento: faturas em aberto (anterior, atual e as duas seguintes)
// cujo horário de aviso ainda não passou. Pagar a fatura ou mudar valores gera um plano novo.
export function buildInvoiceReminders(cards, txs, today, { daysBefore = 1, hour = 9 } = {}, now = new Date()) {
  const plan = [];
  for (const card of cards) {
    const first = shiftYM(invoiceMonthOf(today, card.closingDay), -1);
    for (let i = 0; i < 4; i++) {
      const month = shiftYM(first, i);
      const inv = cardInvoice(card, txs, month);
      if (inv.remaining <= 0) continue;
      const at = isoToDate(addDays(inv.dueDate, -daysBefore));
      at.setHours(hour, 0, 0, 0);
      if (at <= now) continue;
      const when = daysBefore === 0 ? 'vence hoje' : daysBefore === 1 ? 'vence amanhã' : `vence em ${daysBefore} dias`;
      plan.push({
        id: `fatura-${card.id}-${month}`, cardId: card.id, month, at,
        title: 'Fatura a vencer',
        body: `${card.name}: fatura de ${formatBRL(inv.remaining)} ${when} (${isoToBR(inv.dueDate)}).`,
      });
    }
  }
  return plan;
}

export function canRemoveCard(s, id) {
  if (s.transactions.some((t) => t.cardId === id)) return 'Este cartão tem lançamentos. Exclua esses lançamentos antes.';
  if (s.recurring.some((r) => r.cardId === id)) return 'Há recorrências usando este cartão. Exclua essas regras antes.';
  return null;
}

/* ------------------------------------- Metas ------------------------------------- */

export const goalSaved = (goalId, txs) =>
  txs.reduce((n, t) => (t.kind === 'goal' && t.goalId === goalId ? n + (t.type === 'out' ? t.cents : -t.cents) : n), 0);

export function goalPlan(goal, saved, today) {
  const remaining = Math.max(0, goal.targetCents - saved);
  const pct = Math.max(0, Math.min(1, saved / goal.targetCents));
  if (remaining === 0) return { pct: 1, remaining, status: 'done' };
  if (!goal.deadline) return { pct, remaining, status: 'open' };
  if (goal.deadline < today) return { pct, remaining, status: 'late' };
  const monthsLeft = monthDiff(today.slice(0, 7), goal.deadline.slice(0, 7)) + 1; // conta o mês atual e o do prazo
  return { pct, remaining, status: 'ok', monthsLeft, perMonth: Math.ceil(remaining / monthsLeft) };
}

/* -------------------------------------- Estado -------------------------------------- */

const upsert = (list, item) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]);

export function reducer(s, a) {
  switch (a.type) {
    case 'load':
      return { ...pickData(a.data), loaded: true };
    case 'save': {
      const exists = s.transactions.some((t) => t.id === a.tx.id);
      return {
        ...s,
        transactions: exists ? s.transactions.map((t) => (t.id === a.tx.id ? a.tx : t)) : [a.tx, ...s.transactions],
      };
    }
    case 'remove':
      return { ...s, transactions: s.transactions.filter((t) => t.id !== a.id) };
    case 'budget': {
      const next = { ...effectiveBudgets(s.budgets, a.month) };
      if (a.cents > 0) next[a.id] = a.cents;
      else delete next[a.id];
      return { ...s, budgets: { ...s.budgets, [a.month]: next } };
    }
    case 'account-save':
      return { ...s, accounts: upsert(s.accounts, a.item) };
    case 'account-remove':
      if (canRemoveAccount(s, a.id)) return s;
      return {
        ...s,
        accounts: s.accounts.filter((x) => x.id !== a.id),
        cards: s.cards.map((c) => (c.accountId === a.id ? { ...c, accountId: null } : c)),
      };
    case 'card-save':
      return { ...s, cards: upsert(s.cards, a.item) };
    case 'card-remove':
      return canRemoveCard(s, a.id) ? s : { ...s, cards: s.cards.filter((x) => x.id !== a.id) };
    case 'goal-save':
      return { ...s, goals: upsert(s.goals, a.item) };
    case 'goal-remove': // desfaz os aportes: o dinheiro volta para as contas
      return { ...s, goals: s.goals.filter((g) => g.id !== a.id), transactions: s.transactions.filter((t) => t.goalId !== a.id) };
    case 'recurring-save':
      return runRecurring({ ...s, recurring: upsert(s.recurring, a.item) }, a.today);
    case 'recurring-remove':
      return { ...s, recurring: s.recurring.filter((r) => r.id !== a.id) };
    case 'recurring-run':
      return runRecurring(s, a.today);
    case 'reset':
      return { ...pickData(emptyData()), loaded: true };
    default:
      return s;
  }
}

/* ------------------------------- Totais, séries e CSV ------------------------------- */

// Só receitas e despesas "normais": pagar fatura e guardar em meta não são gastos novos.
export function computeTotals(txs) {
  const r = { in: 0, out: 0, byCat: {} };
  for (const t of txs) {
    if (!isNormal(t)) continue;
    r[t.type] += t.cents;
    if (t.type === 'out') r.byCat[t.category] = (r.byCat[t.category] || 0) + t.cents;
  }
  return { ...r, saldo: r.in - r.out };
}

export function monthSeries(transactions, month, n = 6) {
  const months = Array.from({ length: n }, (_, i) => shiftYM(month, i - (n - 1)));
  return months.map((m) => {
    const r = { m, in: 0, out: 0 };
    for (const t of transactions) if (isNormal(t) && t.date.startsWith(m)) r[t.type] += t.cents;
    return r;
  });
}

const csvMoney = (c) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`;
const csvTipo = (t) => (t.kind === 'invoice' ? 'fatura' : t.kind === 'goal' ? 'meta' : t.type === 'in' ? 'entrada' : 'saida');
export function toCSV(txs, catName, sourceName = () => '') {
  const rows = txs.map((t) =>
    [isoToBR(t.date), csvTipo(t), catName(t.category), `"${(t.description || '').replace(/"/g, '""')}"`, sourceName(t), csvMoney(t.cents)].join(';')
  );
  return ['data;tipo;categoria;descricao;conta_ou_cartao;valor', ...rows].join('\n');
}
