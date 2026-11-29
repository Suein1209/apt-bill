/**
 * 그날 납부한 세대 목록 — 납부 확인 페이지(/m/payments)와 매일 납부 메일이 함께 쓰는 순수 함수
 *
 * "그날 납부한 세대" = 납부일(paidDate)이 그날인 납부 문서. 여러 달에 걸칠 수 있다(지난달분을 늦게 낸 세대).
 * 납부일은 청구액만큼 다 냈을 때만 남고 일부 납부는 금액만 기록하므로(G-14), 납부일로 찾으면 완납만 나온다.
 */
import { formatYearMonth } from './format.ts';
import { sum } from './money.ts';
import type { ISODate, PaymentDoc, Unit, UnitId, Won, YearMonth } from '../types/bill.ts';

/** 납부 문서 하나 — 경로 months/{yearMonth}/payments/{unitId} 에서 연월·세대를 알아낸다 */
export interface DailyPayment {
  yearMonth: YearMonth;
  unitId: UnitId;
  payment: PaymentDoc;
}

export interface DailyPaymentSummary {
  count: number;
  paidTotal: Won;
}

/** 그날 완납한 문서인지 — 납부일이 그날이고 낸 금액이 있다 (일부 납부는 납부일이 없어 빠진다, G-14) */
export function isPaidOn(payment: Pick<PaymentDoc, 'paidDate' | 'paidAmount'>, date: ISODate): boolean {
  return payment.paidDate === date && payment.paidAmount > 0;
}

/**
 * 그날 완납 목록 — 연월 순(오래된 달 먼저), 같은 달 안에서는 동·호 순(sortKey).
 * 세대 목록에 없는 세대는 같은 달 맨 뒤에 ID 순으로 둔다.
 */
export function selectPaidOn(items: readonly DailyPayment[], date: ISODate, units: readonly Unit[]): DailyPayment[] {
  const sortKey = new Map(units.map((unit) => [unit.id, unit.sortKey]));
  const keyOf = (item: DailyPayment) => sortKey.get(item.unitId) ?? Number.POSITIVE_INFINITY;
  return items
    .filter((item) => isPaidOn(item.payment, date))
    .sort(
      (a, b) =>
        a.yearMonth.localeCompare(b.yearMonth) || keyOf(a) - keyOf(b) || a.unitId.localeCompare(b.unitId),
    );
}

/** 건수와 납부액 합계 (원, 정수) */
export function summarizeDailyPayments(items: readonly DailyPayment[]): DailyPaymentSummary {
  return { count: items.length, paidTotal: sum(items.map((item) => item.payment.paidAmount)) };
}

/** 정렬된 목록을 연월별로 묶는다 — 순서는 그대로 */
export function groupByMonth(items: readonly DailyPayment[]): { yearMonth: YearMonth; items: DailyPayment[] }[] {
  const groups: { yearMonth: YearMonth; items: DailyPayment[] }[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last?.yearMonth === item.yearMonth) last.items.push(item);
    else groups.push({ yearMonth: item.yearMonth, items: [item] });
  }
  return groups;
}

/** "2026-11" → "2026년 11월분" */
export function monthPortionLabel(ym: YearMonth): string {
  return `${formatYearMonth(ym)}분`;
}
