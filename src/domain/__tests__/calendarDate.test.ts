import { describe, expect, it } from 'vitest';
import { daysInMonth, formatKoreanDate, isCalendarDate } from '../calendarDate.ts';

describe('달력 날짜 검증 (납부 확인 페이지 ?date=)', () => {
  it('형식이 맞고 달력에 있는 날짜만 통과', () => {
    expect(isCalendarDate('2026-11-29')).toBe(true);
    expect(isCalendarDate('2026-01-01')).toBe(true);
    expect(isCalendarDate('2026-12-31')).toBe(true);
  });

  it('형식이 틀리면 거부 — 자릿수, 구분자, 공백, 시각', () => {
    for (const text of ['', '2026-1-29', '2026-11-9', '26-11-29', '2026/11/29', '20261129', ' 2026-11-29', '2026-11-29 ', '2026-11-29T00:00', 'abcd-ef-gh']) {
      expect(isCalendarDate(text), text).toBe(false);
    }
  });

  it('달력에 없는 날짜는 거부 — 0월·13월·0일·31일 없는 달·2월 30일', () => {
    for (const text of ['2026-00-10', '2026-13-01', '2026-11-00', '2026-11-31', '2026-04-31', '2026-02-29', '2026-02-30']) {
      expect(isCalendarDate(text), text).toBe(false);
    }
  });

  it('윤년 2월 29일 — 4로 나눠지면 윤년, 100은 아니고 400은 윤년', () => {
    expect(isCalendarDate('2028-02-29')).toBe(true);
    expect(isCalendarDate('2100-02-29')).toBe(false);
    expect(isCalendarDate('2000-02-29')).toBe(true);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2026, 11)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it('한국어 날짜와 요일', () => {
    expect(formatKoreanDate('2026-11-29')).toBe('2026년 11월 29일 (일)');
    expect(formatKoreanDate('2026-11-30')).toBe('2026년 11월 30일 (월)');
    expect(formatKoreanDate('2028-02-29')).toBe('2028년 2월 29일 (화)');
    expect(formatKoreanDate('2026-02-30')).toBe('2026-02-30');
  });
});
