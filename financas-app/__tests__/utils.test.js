import { formatBRL, parseMoneyToCents, centsToInput, shiftYM, labelYM, isoToBR, dateToISO, isoToDate } from '../src/utils';

describe('formatBRL', () => {
  test('formata centavos', () => {
    expect(formatBRL(0)).toBe('R$ 0,00');
    expect(formatBRL(5)).toBe('R$ 0,05');
    expect(formatBRL(123456)).toBe('R$ 1.234,56');
    expect(formatBRL(100000000)).toBe('R$ 1.000.000,00');
  });
  test('negativos', () => {
    expect(formatBRL(-5)).toBe('-R$ 0,05');
    expect(formatBRL(-123456)).toBe('-R$ 1.234,56');
  });
});

describe('parseMoneyToCents', () => {
  test.each([
    ['12,34', 1234], ['1.234,56', 123456], ['10', 1000], ['1.5', 150], ['0,1', 10],
    ['', 0], ['abc', 0], ['-5', 0], ['0', 0],
  ])('%s -> %i', (input, out) => expect(parseMoneyToCents(input)).toBe(out));
  test('0,29 não perde centavo por ponto flutuante', () => expect(parseMoneyToCents('0,29')).toBe(29));
});

describe('centsToInput', () => {
  test.each([[0, ''], [1000, '10'], [1234, '12,34'], [5, '0,05']])('%i -> "%s"', (c, t) => expect(centsToInput(c)).toBe(t));
  test('ida e volta', () => expect(parseMoneyToCents(centsToInput(98765))).toBe(98765));
});

describe('datas', () => {
  test('shiftYM atravessa o ano', () => {
    expect(shiftYM('2026-12', 1)).toBe('2027-01');
    expect(shiftYM('2026-01', -1)).toBe('2025-12');
    expect(shiftYM('2026-03', -5)).toBe('2025-10');
  });
  test('labels e conversões', () => {
    expect(labelYM('2026-12')).toBe('Dezembro de 2026');
    expect(isoToBR('2026-12-09')).toBe('09/12/2026');
    expect(dateToISO(isoToDate('2026-02-28'))).toBe('2026-02-28');
  });
});

import { addDays, ymd, monthDiff, daysInMonth, uid } from '../src/utils';
describe('datas auxiliares', () => {
  test('daysInMonth e ymd', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(ymd(2026, 2, 31)).toBe('2026-02-28');
  });
  test('addDays atravessa mês e ano', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  test('monthDiff', () => {
    expect(monthDiff('2026-12', '2027-03')).toBe(3);
    expect(monthDiff('2026-12', '2026-12')).toBe(0);
  });
  test('uid é único', () => expect(new Set(Array.from({ length: 200 }, uid)).size).toBe(200));
});
