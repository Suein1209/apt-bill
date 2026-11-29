import { describe, expect, it } from 'vitest';
import { groupByMonth, isPaidOn, monthPortionLabel, selectPaidOn, summarizeDailyPayments, type DailyPayment } from '../dailyPayments.ts';
import { buildUnits } from '../units.ts';
import { makePayment } from './fixtures.ts';
import type { YearMonth } from '../../types/bill.ts';

const DATE = '2026-11-10';
const units = buildUnits();

function item(yearMonth: YearMonth, unitId: string, paidAmount: number, patch: { paidDate?: string | null; confirmed?: boolean } = {}): DailyPayment {
  const payment = makePayment(paidAmount, patch.confirmed ?? false);
  return { yearMonth, unitId, payment: { ...payment, paidDate: patch.paidDate === undefined ? DATE : patch.paidDate } };
}

describe('그날 납부한 세대 (완납만)', () => {
  it('납부일이 그날이고 낸 금액이 있어야 한다', () => {
    expect(isPaidOn({ paidDate: DATE, paidAmount: 10_000 }, DATE)).toBe(true);
    expect(isPaidOn({ paidDate: '2026-11-11', paidAmount: 10_000 }, DATE)).toBe(false);
    // 일부 납부는 납부일 없이 금액만 기록된다 (G-14)
    expect(isPaidOn({ paidDate: null, paidAmount: 5_000 }, DATE)).toBe(false);
    expect(isPaidOn({ paidDate: DATE, paidAmount: 0 }, DATE)).toBe(false);
  });

  it('연월 순(오래된 달 먼저), 같은 달은 동·호 순, 세대 목록에 없는 세대는 그 달 맨 뒤', () => {
    const items = [
      item('2026-11', 'R820', 30_000),
      item('2026-11', 'UNKNOWN', 1_000),
      item('2026-10', 'R301', 20_000),
      item('2026-11', 'R201', 10_000),
      item('2026-11', 'R202', 5_000, { paidDate: null }),
    ];
    expect(selectPaidOn(items, DATE, units).map((x) => `${x.yearMonth}/${x.unitId}`)).toEqual([
      '2026-10/R301',
      '2026-11/R201',
      '2026-11/R820',
      '2026-11/UNKNOWN',
    ]);
  });

  it('건수와 납부액 합계 — 원 단위 정수', () => {
    expect(summarizeDailyPayments([item('2026-11', 'R201', 41_150), item('2026-10', 'R301', 1_010), item('2026-11', 'SORI', 82_300)])).toEqual({
      count: 3,
      paidTotal: 124_460,
    });
    expect(summarizeDailyPayments([])).toEqual({ count: 0, paidTotal: 0 });
  });

  it('연월별로 묶어도 순서는 그대로', () => {
    const sorted = selectPaidOn([item('2026-11', 'R201', 1), item('2026-10', 'R301', 1), item('2026-11', 'R202', 1)], DATE, units);
    expect(groupByMonth(sorted).map((group) => [group.yearMonth, group.items.map((x) => x.unitId)])).toEqual([
      ['2026-10', ['R301']],
      ['2026-11', ['R201', 'R202']],
    ]);
  });

  it('몇 월분', () => {
    expect(monthPortionLabel('2026-11')).toBe('2026년 11월분');
    expect(monthPortionLabel('2027-01')).toBe('2027년 1월분');
  });
});
