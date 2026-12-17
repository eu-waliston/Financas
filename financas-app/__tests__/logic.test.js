import {
  migrate, reducer, effectiveBudgets, computeTotals, monthSeries, toCSV, BASE_KEY, VERSION, DEFAULT_ACCOUNT_ID,
  emptyData, initialState, occurrenceDate, runRecurring, nextOccurrence, describeSchedule,
  accountBalance, canRemoveAccount, invoiceMonthOf, invoiceDueDate, cardInvoice, cardUsed, canRemoveCard,
  goalSaved, goalPlan, exportData,
} from '../src/logic';

const tx = (o = {}) => ({ id: 'a', type: 'out', cents: 1000, category: 'mercado', description: 'x', date: '2026-12-05', accountId: 'acc', ...o });
const base = { ...initialState(), loaded: true, accounts: [{ id: 'acc', name: 'Banco', type: 'checking', initialCents: 10000 }] };
const card = { id: 'c1', name: 'Roxinho', limitCents: 500000, closingDay: 10, dueDay: 17, accountId: null };

describe('migrate', () => {
  test('dados nulos viram vazio', () => {
    const e = migrate(null);
    expect(e.version).toBe(VERSION);
    expect(e.transactions).toEqual([]);
    expect(e.accounts).toHaveLength(1);
  });
  test('v1 -> v3: reais viram centavos e tudo vai para a conta principal', () => {
    const v1 = {
      transactions: [
        { id: '1', type: 'out', amount: 0.29, category: 'mercado', description: '', date: '2026-12-01' },
        { id: '2', type: 'in', amount: 1234.56, category: 'salario', description: 'Mês', date: '2026-12-02' },
      ],
      budgets: { mercado: 500.5, lazer: 0 },
    };
    const r = migrate(v1);
    expect(r.version).toBe(3);
    expect(r.transactions.map((t) => t.cents)).toEqual([29, 123456]);
    expect(r.transactions.every((t) => t.accountId === DEFAULT_ACCOUNT_ID && t.kind === 'normal')).toBe(true);
    expect(r.transactions[0].amount).toBeUndefined();
    expect(r.budgets).toEqual({ [BASE_KEY]: { mercado: 50050 } });
    expect(r.accounts[0].id).toBe(DEFAULT_ACCOUNT_ID);
  });
  test('v2 -> v3 preserva lançamentos e orçamentos', () => {
    const v2 = { version: 2, transactions: [{ id: 'a', type: 'out', cents: 1000, category: 'mercado', description: 'x', date: '2026-12-05' }], budgets: { '2026-12': { lazer: 5000 } } };
    const r = migrate(v2);
    expect(r.transactions[0]).toMatchObject({ id: 'a', cents: 1000, accountId: DEFAULT_ACCOUNT_ID, kind: 'normal' });
    expect(r.budgets).toEqual(v2.budgets);
    expect(r.cards).toEqual([]);
  });
  test('v3 faz ida e volta sem perder nada', () => {
    const data = {
      ...exportData(base),
      cards: [card],
      goals: [{ id: 'g', name: 'Viagem', targetCents: 100000, deadline: '2027-06-01' }],
      recurring: [{ id: 'r', type: 'out', cents: 500, category: 'contas', description: 'Net', accountId: 'acc', cardId: null, frequency: 'monthly', startDate: '2026-01-05', count: null, generated: 3 }],
      transactions: [tx(), tx({ id: 'b', cardId: 'c1', accountId: undefined }), tx({ id: 'p', kind: 'invoice', cardId: 'c1', invoiceMonth: '2026-12', category: 'fatura' }), tx({ id: 'm', kind: 'goal', goalId: 'g', category: 'meta' })],
    };
    expect(migrate(JSON.parse(JSON.stringify(data)))).toEqual(migrate(data));
    const r = migrate(data);
    expect(r.transactions.find((t) => t.id === 'b')).toMatchObject({ cardId: 'c1' });
    expect(r.transactions.find((t) => t.id === 'b').accountId).toBeUndefined();
    expect(r.transactions.find((t) => t.id === 'p')).toMatchObject({ kind: 'invoice', cardId: 'c1', invoiceMonth: '2026-12', accountId: 'acc' });
    expect(r.recurring[0].generated).toBe(3);
  });
  test('corrige referências quebradas e descarta lixo', () => {
    const r = migrate({
      ...exportData(base),
      transactions: [tx(), tx({ id: 'b', cents: 1.5 }), tx({ id: 'c', date: '05/12/2026' }), tx({ id: 'd', type: 'zz' }), null, tx({ id: 'e', accountId: 'fantasma' }), tx({ id: 'f', cardId: 'fantasma', accountId: undefined })],
    });
    expect(r.transactions.map((t) => t.id)).toEqual(['a', 'e', 'f']);
    expect(r.transactions.find((t) => t.id === 'e').accountId).toBe('acc');
    expect(r.transactions.find((t) => t.id === 'f').accountId).toBe('acc');
    expect(r.transactions.find((t) => t.id === 'f').cardId).toBeUndefined();
  });
  test('cartão com dia inválido é descartado', () => {
    expect(migrate({ ...exportData(base), cards: [{ ...card, closingDay: 31 }, card] }).cards).toHaveLength(1);
  });
});

describe('effectiveBudgets', () => {
  const b = { [BASE_KEY]: { mercado: 100 }, '2026-06': { mercado: 200, lazer: 50 } };
  test('usa o último ajuste até o mês', () => {
    expect(effectiveBudgets(b, '2026-01')).toEqual({ mercado: 100 });
    expect(effectiveBudgets(b, '2026-06')).toEqual({ mercado: 200, lazer: 50 });
    expect(effectiveBudgets(b, '2027-03')).toEqual({ mercado: 200, lazer: 50 });
  });
  test('sem orçamento retorna vazio', () => expect(effectiveBudgets({}, '2026-12')).toEqual({}));
});

describe('recorrências', () => {
  const rec = (o = {}) => ({ id: 'r', type: 'out', cents: 5000, category: 'contas', description: 'Aluguel', accountId: 'acc', cardId: null, frequency: 'monthly', startDate: '2026-10-05', count: null, generated: 0, ...o });

  test('occurrenceDate mensal ajusta o dia ao fim do mês e volta depois', () => {
    const r = rec({ startDate: '2026-01-31' });
    expect([0, 1, 2, 3].map((n) => occurrenceDate(r, n))).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  });
  test('occurrenceDate atravessa o ano, semanal e anual', () => {
    expect(occurrenceDate(rec({ startDate: '2026-11-15' }), 3)).toBe('2027-02-15');
    expect(occurrenceDate(rec({ frequency: 'weekly', startDate: '2026-12-28' }), 1)).toBe('2027-01-04');
    expect(occurrenceDate(rec({ frequency: 'yearly', startDate: '2024-02-29' }), 1)).toBe('2025-02-28');
  });
  test('runRecurring cria só o que já venceu', () => {
    const s = runRecurring({ ...base, recurring: [rec()] }, '2026-12-17');
    expect(s.transactions.map((t) => t.date).sort()).toEqual(['2026-10-05', '2026-11-05', '2026-12-05']);
    expect(s.recurring[0].generated).toBe(3);
    expect(s.transactions[0]).toMatchObject({ kind: 'normal', accountId: 'acc', recurringId: 'r', cents: 5000 });
    expect(nextOccurrence(s.recurring[0])).toBe('2027-01-05');
  });
  test('é idempotente e não recria lançamento apagado', () => {
    let s = runRecurring({ ...base, recurring: [rec()] }, '2026-12-17');
    expect(runRecurring(s, '2026-12-17')).toBe(s);
    s = reducer(s, { type: 'remove', id: 'r-1' });
    s = runRecurring(s, '2026-12-20');
    expect(s.transactions.map((t) => t.id).sort()).toEqual(['r-0', 'r-2']);
  });
  test('parcelado para na última parcela e numera a descrição', () => {
    const s = runRecurring({ ...base, recurring: [rec({ count: 2, description: 'Notebook' })] }, '2027-06-01');
    expect(s.transactions.map((t) => t.description).sort()).toEqual(['Notebook (1/2)', 'Notebook (2/2)']);
    expect(nextOccurrence(s.recurring[0])).toBeNull();
    expect(describeSchedule(s.recurring[0])).toBe('Mensal, dia 5 · 2 de 2 parcelas');
  });
  test('regra no cartão gera compra no cartão', () => {
    const s = runRecurring({ ...base, cards: [card], recurring: [rec({ cardId: 'c1', accountId: null })] }, '2026-10-06');
    expect(s.transactions[0].cardId).toBe('c1');
    expect(s.transactions[0].accountId).toBeUndefined();
  });
  test('data futura não gera nada; recurring-save já gera o vencido', () => {
    expect(runRecurring({ ...base, recurring: [rec({ startDate: '2027-01-05' })] }, '2026-12-17').transactions).toHaveLength(0);
    const s = reducer(base, { type: 'recurring-save', item: rec({ startDate: '2026-12-01' }), today: '2026-12-17' });
    expect(s.transactions).toHaveLength(1);
    expect(s.recurring).toHaveLength(1);
  });
});

describe('contas', () => {
  test('saldo = inicial + entradas - saídas, ignorando futuro e outras contas', () => {
    const txs = [tx({ type: 'in', cents: 50000, id: '1' }), tx({ cents: 2000, id: '2' }), tx({ cents: 999, id: '3', date: '2027-01-01' }), tx({ cents: 700, id: '4', accountId: 'outra' })];
    expect(accountBalance(base.accounts[0], txs, '2026-12-17')).toBe(10000 + 50000 - 2000);
  });
  test('compra no cartão não mexe no saldo', () => {
    expect(accountBalance(base.accounts[0], [tx({ cardId: 'c1', accountId: undefined })], '2026-12-17')).toBe(10000);
  });
  test('regras para excluir conta', () => {
    const two = { ...base, accounts: [...base.accounts, { id: 'b', name: 'B', type: 'wallet', initialCents: 0 }] };
    expect(canRemoveAccount(base, 'acc')).toMatch(/pelo menos uma/);
    expect(canRemoveAccount({ ...two, transactions: [tx()] }, 'acc')).toMatch(/lançamentos/);
    expect(canRemoveAccount(two, 'b')).toBeNull();
    expect(reducer({ ...two, transactions: [tx()] }, { type: 'account-remove', id: 'acc' }).accounts).toHaveLength(2);
    expect(reducer({ ...two, cards: [{ ...card, accountId: 'b' }] }, { type: 'account-remove', id: 'b' }).cards[0].accountId).toBeNull();
  });
});

describe('cartões', () => {
  test('mês da fatura segue o dia de fechamento', () => {
    expect(invoiceMonthOf('2026-12-10', 10)).toBe('2026-12');
    expect(invoiceMonthOf('2026-12-11', 10)).toBe('2027-01');
    expect(invoiceMonthOf('2026-12-31', 25)).toBe('2027-01');
  });
  test('vencimento: no mesmo mês se vence depois do fechamento, senão no seguinte', () => {
    expect(invoiceDueDate(card, '2026-12')).toBe('2026-12-17');
    expect(invoiceDueDate({ ...card, closingDay: 25, dueDay: 5 }, '2026-12')).toBe('2027-01-05');
  });
  const charges = [
    tx({ id: '1', cardId: 'c1', accountId: undefined, cents: 10000, date: '2026-12-02' }),
    tx({ id: '2', cardId: 'c1', accountId: undefined, cents: 4000, date: '2026-12-10' }),
    tx({ id: '3', cardId: 'c1', accountId: undefined, cents: 7000, date: '2026-12-11' }),
  ];
  test('fatura soma as compras do ciclo e abate pagamentos', () => {
    const pay = tx({ id: 'p', kind: 'invoice', cardId: 'c1', invoiceMonth: '2026-12', cents: 6000, category: 'fatura' });
    const inv = cardInvoice(card, [...charges, pay], '2026-12');
    expect(inv.total).toBe(14000);
    expect(inv.paid).toBe(6000);
    expect(inv.remaining).toBe(8000);
    expect(inv.charges).toHaveLength(2);
    expect(cardInvoice(card, charges, '2027-01').total).toBe(7000);
  });
  test('limite usado = compras - pagamentos', () => {
    expect(cardUsed(card, charges)).toBe(21000);
    expect(cardUsed(card, [...charges, tx({ id: 'p', kind: 'invoice', cardId: 'c1', invoiceMonth: '2026-12', cents: 14000 })])).toBe(7000);
    expect(cardUsed(card, [tx({ id: 'p', kind: 'invoice', cardId: 'c1', invoiceMonth: '2026-12', cents: 99 })])).toBe(0);
  });
  test('pagar fatura não conta como despesa nem como saldo de cartão', () => {
    const pay = tx({ id: 'p', kind: 'invoice', cardId: 'c1', cents: 14000, category: 'fatura' });
    expect(computeTotals([...charges, pay]).out).toBe(21000);
    expect(accountBalance(base.accounts[0], [pay], '2026-12-17')).toBe(10000 - 14000);
  });
  test('regras para excluir cartão', () => {
    expect(canRemoveCard({ ...base, transactions: charges }, 'c1')).toMatch(/lançamentos/);
    expect(canRemoveCard({ ...base, cards: [card] }, 'c1')).toBeNull();
  });
});

describe('metas', () => {
  const goal = { id: 'g', name: 'Viagem', targetCents: 120000, deadline: '2027-03-10' };
  const dep = (cents, type = 'out', id = String(Math.random())) => tx({ id, kind: 'goal', goalId: 'g', category: 'meta', type, cents });
  test('guardado = aportes - retiradas', () => {
    expect(goalSaved('g', [dep(30000), dep(10000, 'in'), tx({ id: 'z' })])).toBe(20000);
  });
  test('plano mensal conta o mês atual e o do prazo', () => {
    const p = goalPlan(goal, 20000, '2026-12-17');
    expect(p).toMatchObject({ status: 'ok', remaining: 100000, monthsLeft: 4, perMonth: 25000 });
    expect(p.pct).toBeCloseTo(1 / 6);
  });
  test('arredonda a parcela para cima', () => {
    expect(goalPlan({ ...goal, targetCents: 1000 }, 0, '2027-01-01')).toMatchObject({ monthsLeft: 3, perMonth: 334 });
  });
  test('status concluída, atrasada e sem prazo', () => {
    expect(goalPlan(goal, 120000, '2026-12-17').status).toBe('done');
    expect(goalPlan(goal, 5, '2027-05-01').status).toBe('late');
    expect(goalPlan({ ...goal, deadline: null }, 5, '2026-12-17').status).toBe('open');
  });
  test('aporte tira da conta; excluir a meta devolve o dinheiro', () => {
    let s = { ...base, goals: [goal], transactions: [dep(30000, 'out', 'd1')] };
    expect(accountBalance(s.accounts[0], s.transactions, '2026-12-17')).toBe(10000 - 30000);
    s = reducer(s, { type: 'goal-remove', id: 'g' });
    expect(s.goals).toEqual([]);
    expect(accountBalance(s.accounts[0], s.transactions, '2026-12-17')).toBe(10000);
  });
  test('aporte em meta não é despesa', () => {
    expect(computeTotals([dep(30000)]).out).toBe(0);
  });
});

describe('reducer', () => {
  test('save cria e depois edita', () => {
    let s = reducer(base, { type: 'save', tx: tx() });
    expect(s.transactions).toHaveLength(1);
    s = reducer(s, { type: 'save', tx: tx({ cents: 2000 }) });
    expect(s.transactions).toHaveLength(1);
    expect(s.transactions[0].cents).toBe(2000);
  });
  test('remove', () => {
    const s = reducer({ ...base, transactions: [tx(), tx({ id: 'b' })] }, { type: 'remove', id: 'a' });
    expect(s.transactions.map((t) => t.id)).toEqual(['b']);
  });
  test('budget herda os limites vigentes e não altera meses antigos', () => {
    const start = { ...base, budgets: { [BASE_KEY]: { mercado: 100, lazer: 50 } } };
    const s = reducer(start, { type: 'budget', month: '2026-12', id: 'mercado', cents: 300 });
    expect(s.budgets['2026-12']).toEqual({ mercado: 300, lazer: 50 });
    expect(s.budgets[BASE_KEY]).toEqual({ mercado: 100, lazer: 50 });
  });
  test('budget 0 remove o limite apenas a partir do mês', () => {
    const s = reducer({ ...base, budgets: { [BASE_KEY]: { mercado: 100 } } }, { type: 'budget', month: '2026-12', id: 'mercado', cents: 0 });
    expect(effectiveBudgets(s.budgets, '2026-12')).toEqual({});
    expect(effectiveBudgets(s.budgets, '2026-11')).toEqual({ mercado: 100 });
  });
  test('save/remove de conta, cartão, meta e recorrência', () => {
    let s = reducer(base, { type: 'card-save', item: card });
    s = reducer(s, { type: 'card-save', item: { ...card, name: 'Novo' } });
    expect(s.cards).toEqual([{ ...card, name: 'Novo' }]);
    s = reducer(s, { type: 'card-remove', id: 'c1' });
    expect(s.cards).toEqual([]);
    s = reducer(s, { type: 'goal-save', item: { id: 'g', name: 'x', targetCents: 1, deadline: null } });
    expect(s.goals).toHaveLength(1);
    s = reducer(s, { type: 'account-save', item: { id: 'n', name: 'N', type: 'wallet', initialCents: 0 } });
    expect(s.accounts).toHaveLength(2);
  });
  test('reset e load', () => {
    const r = reducer({ ...base, transactions: [tx()] }, { type: 'reset' });
    expect(r.transactions).toEqual([]);
    expect(r.accounts).toHaveLength(1);
    const loaded = reducer(initialState(), { type: 'load', data: migrate({ ...exportData(base), transactions: [tx()] }) });
    expect(loaded.loaded).toBe(true);
    expect(loaded.transactions).toHaveLength(1);
  });
});

describe('computeTotals', () => {
  test('soma exata em centavos', () => {
    const txs = Array.from({ length: 10 }, (_, i) => tx({ id: String(i), cents: 10 }));
    txs.push(tx({ id: 'in', type: 'in', cents: 500, category: 'salario' }));
    const t = computeTotals(txs);
    expect(t).toMatchObject({ out: 100, in: 500, saldo: 400, byCat: { mercado: 100 } });
  });
});

describe('monthSeries', () => {
  test('retorna 6 meses terminando no mês informado', () => {
    const s = monthSeries([tx({ date: '2026-12-05', cents: 700 }), tx({ id: 'b', date: '2026-07-01', cents: 300 })], '2026-12');
    expect(s.map((r) => r.m)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
    expect(s[0].out).toBe(300);
    expect(s[5].out).toBe(700);
  });
});

describe('toCSV', () => {
  test('formata linhas, tipos e escapa aspas', () => {
    const csv = toCSV(
      [tx({ description: 'Pizza "G"', cents: 4590 }), tx({ id: 'p', kind: 'invoice', cents: 100, category: 'fatura' })],
      () => 'Mercado', () => 'Banco'
    );
    expect(csv.split('\n')).toEqual([
      'data;tipo;categoria;descricao;conta_ou_cartao;valor',
      '05/12/2026;saida;Mercado;"Pizza ""G""";Banco;45,90',
      '05/12/2026;fatura;Mercado;"x";Banco;1,00',
    ]);
  });
});

import { buildInvoiceReminders } from '../src/logic';

describe('lembretes de fatura', () => {
  const c = { id: 'c1', name: 'Roxinho', limitCents: 500000, closingDay: 10, dueDay: 17, accountId: null };
  const buy = (id, date, cents = 10000) => tx({ id, cardId: 'c1', accountId: undefined, date, cents });
  const at = (iso, h = 8) => new Date(`${iso}T0${h}:00:00`);
  const plan = (txs, today, opts, now) => buildInvoiceReminders([c], txs, today, opts, now || at(today));

  test('avisa a fatura já fechada que ainda vence (fechou dia 10, vence dia 17)', () => {
    const p = plan([buy('1', '2026-12-02')], '2026-12-12');
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ id: 'fatura-c1-2026-12', cardId: 'c1', month: '2026-12' });
    expect([p[0].at.getFullYear(), p[0].at.getMonth() + 1, p[0].at.getDate(), p[0].at.getHours()]).toEqual([2026, 12, 16, 9]);
    expect(p[0].body).toBe('Roxinho: fatura de R$ 100,00 vence amanhã (17/12/2026).');
  });
  test('inclui a fatura aberta atual e as futuras com compras', () => {
    const p = plan([buy('1', '2026-12-02'), buy('2', '2026-12-11'), buy('3', '2027-01-15')], '2026-12-12');
    expect(p.map((r) => r.month)).toEqual(['2026-12', '2027-01', '2027-02']);
  });
  test('fatura paga não gera lembrete; paga em parte lembra só o restante', () => {
    const pay = (cents) => tx({ id: 'p', kind: 'invoice', cardId: 'c1', invoiceMonth: '2026-12', cents, category: 'fatura' });
    expect(plan([buy('1', '2026-12-02'), pay(10000)], '2026-12-12')).toHaveLength(0);
    expect(plan([buy('1', '2026-12-02'), pay(4000)], '2026-12-12')[0].body).toContain('R$ 60,00');
  });
  test('não agenda horário que já passou', () => {
    expect(plan([buy('1', '2026-12-02')], '2026-12-16', {}, at('2026-12-16', 8))).toHaveLength(1);
    expect(plan([buy('1', '2026-12-02')], '2026-12-16', {}, new Date('2026-12-16T10:00:00'))).toHaveLength(0);
  });
  test('opções: no dia, 3 dias antes e horário', () => {
    const same = plan([buy('1', '2026-12-02')], '2026-12-12', { daysBefore: 0, hour: 18 })[0];
    expect([same.at.getDate(), same.at.getHours()]).toEqual([17, 18]);
    expect(same.body).toContain('vence hoje');
    const three = plan([buy('1', '2026-12-02')], '2026-12-12', { daysBefore: 3 })[0];
    expect(three.at.getDate()).toBe(14);
    expect(three.body).toContain('vence em 3 dias');
  });
  test('cartão sem compras não gera nada', () => {
    expect(plan([], '2026-12-12')).toEqual([]);
  });
});
