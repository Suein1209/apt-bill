/**
 * 달력 날짜 "YYYY-MM-DD" 검증·표시 — 시간대에 기대지 않는 순수 함수
 * 납부 확인 페이지 주소의 날짜(?date=)와 매일 납부 메일에서 함께 쓴다.
 */
import type { ISODate } from '../types/bill.ts';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS_PER_YEAR = 12;
const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'] as const;

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** 그 달의 날 수 — 2월은 윤년이면 29일 */
export function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function toParts(text: string): DateParts | null {
  const match = DATE_PATTERN.exec(text);
  if (!match?.[1] || !match[2] || !match[3]) return null;
  const parts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  if (parts.month < 1 || parts.month > MONTHS_PER_YEAR) return null;
  if (parts.day < 1 || parts.day > daysInMonth(parts.year, parts.month)) return null;
  return parts;
}

/** 형식(YYYY-MM-DD)이 맞고 달력에 실제로 있는 날짜인지 — 2026-02-30, 2026-13-01 등은 거부 */
export function isCalendarDate(text: string): text is ISODate {
  return toParts(text) !== null;
}

/** "2026-11-29" → "2026년 11월 29일 (일)". 달력에 없는 날짜는 받은 글자 그대로 */
export function formatKoreanDate(date: ISODate): string {
  const parts = toParts(date);
  if (!parts) return date;
  const utc = new Date(0);
  utc.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  const weekday = WEEKDAY_LABELS[utc.getUTCDay()] ?? '';
  return `${parts.year}년 ${parts.month}월 ${parts.day}일 (${weekday})`;
}
