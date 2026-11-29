import { describe, expect, it } from 'vitest';
import { REPORT_TIME_ZONE } from '../constants.ts';
import { resolveTargetDate, todayIn } from '../date.ts';

const at = (iso: string) => new Date(iso);
const seoulToday = (iso: string) => todayIn(REPORT_TIME_ZONE, at(iso));

describe('한국 시간 오늘 — 서버는 UTC', () => {
  it('cron 0 12 * * * (UTC 12:00) = 한국 21:00, 같은 날', () => {
    expect(seoulToday('2026-11-29T12:00:00Z')).toBe('2026-11-29');
  });

  it('한국 00:00~09:00 은 UTC로 전날 — 한국 날짜를 쓴다', () => {
    expect(seoulToday('2026-11-28T15:00:00Z')).toBe('2026-11-29'); // 한국 11-29 00:00
    expect(seoulToday('2026-11-28T23:59:59Z')).toBe('2026-11-29'); // 한국 11-29 08:59:59
    expect(seoulToday('2026-11-29T00:00:00Z')).toBe('2026-11-29'); // 한국 11-29 09:00
  });

  it('한국 자정 직전은 아직 그날', () => {
    expect(seoulToday('2026-11-28T14:59:59Z')).toBe('2026-11-28'); // 한국 11-28 23:59:59
  });

  it('연말·윤년 경계', () => {
    expect(seoulToday('2026-12-31T15:00:00Z')).toBe('2027-01-01');
    expect(seoulToday('2028-02-28T15:00:00Z')).toBe('2028-02-29');
    expect(seoulToday('2028-02-29T15:00:00Z')).toBe('2028-03-01');
  });
});

describe('보낼 날짜 — 수동 실행 입력', () => {
  const now = at('2026-11-28T16:00:00Z'); // 한국 11-29 01:00

  it('비어 있으면 한국 오늘', () => {
    expect(resolveTargetDate(undefined, REPORT_TIME_ZONE, now)).toEqual({ ok: true, date: '2026-11-29' });
    expect(resolveTargetDate('  ', REPORT_TIME_ZONE, now)).toEqual({ ok: true, date: '2026-11-29' });
  });

  it('고른 날짜는 엄격하게 검증, 앞뒤 공백만 허용', () => {
    expect(resolveTargetDate('2026-11-20', REPORT_TIME_ZONE, now)).toEqual({ ok: true, date: '2026-11-20' });
    expect(resolveTargetDate(' 2026-11-20 ', REPORT_TIME_ZONE, now)).toEqual({ ok: true, date: '2026-11-20' });
    expect(resolveTargetDate('2026-11-31', REPORT_TIME_ZONE, now).ok).toBe(false);
    expect(resolveTargetDate('2026/11/20', REPORT_TIME_ZONE, now).ok).toBe(false);
  });
});
