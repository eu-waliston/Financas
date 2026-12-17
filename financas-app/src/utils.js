const pad = (n) => String(n).padStart(2, '0');

// Valores monetários são sempre inteiros em centavos.
export const formatBRL = (cents) => {
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const int = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-' : ''}R$ ${int},${pad(abs % 100)}`;
};

// "12,34" -> 1234 | "1.234,56" -> 123456 | "1.5" -> 150 | texto inválido -> 0
export const parseMoneyToCents = (txt) => {
  let t = String(txt ?? '').trim();
  if (!t) return 0;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(t);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
};

// 1234 -> "12,34" | 1000 -> "10" | 0 -> ""
export const centsToInput = (cents) => {
  if (!cents) return '';
  return cents % 100 === 0 ? String(cents / 100) : `${Math.floor(cents / 100)},${pad(cents % 100)}`;
};

export const dateToISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const isoToDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const todayISO = () => dateToISO(new Date());
export const currentYM = () => todayISO().slice(0, 7);
export const shiftYM = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const labelYM = (ym) => `${MESES[Number(ym.slice(5)) - 1]} de ${ym.slice(0, 4)}`;
export const shortMonth = (ym) => MESES[Number(ym.slice(5)) - 1].slice(0, 3);
export const isoToBR = (iso) => iso.split('-').reverse().join('/');

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const daysInMonth = (y, m) => new Date(y, m, 0).getDate(); // m de 1 a 12
// Monta uma data ISO limitando o dia ao fim do mês (31 de fevereiro vira 28 ou 29)
export const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(Math.min(d, daysInMonth(y, m)))}`;
export const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
};
// Diferença em meses entre dois "AAAA-MM" (b - a)
export const monthDiff = (a, b) =>
  (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
