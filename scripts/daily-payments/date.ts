/**
 * 메일 날짜 정하기 — 순수 함수 (now를 받아서 계산)
 */
import { isCalendarDate } from '../../src/domain/calendarDate.ts';
import type { ISODate } from '../../src/types/bill.ts';

/**
 * 그 시간대의 오늘 날짜 "YYYY-MM-DD".
 * 서버는 UTC라 한국 00:00~09:00(UTC 전날 15:00~24:00)에는 UTC 날짜와 하루 차이가 난다.
 */
export function todayIn(timeZone: string, now: Date): ISODate {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? '';
  const date = `${part('year')}-${part('month')}-${part('day')}`;
  if (!isCalendarDate(date)) throw new RangeError(`날짜를 계산하지 못했습니다: ${date}`);
  return date;
}

export type TargetDate = { ok: true; date: ISODate } | { ok: false; message: string };

/** 수동 실행에서 날짜를 골랐으면 그 날짜(엄격 검증), 비어 있으면 오늘 */
export function resolveTargetDate(input: string | undefined, timeZone: string, now: Date): TargetDate {
  const text = input?.trim() ?? '';
  if (text === '') return { ok: true, date: todayIn(timeZone, now) };
  return isCalendarDate(text)
    ? { ok: true, date: text }
    : { ok: false, message: `날짜 "${text}"가 올바르지 않습니다. 2026-11-29 처럼 달력에 있는 날짜로 적어 주세요.` };
}
