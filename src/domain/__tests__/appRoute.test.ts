import { describe, expect, it } from 'vitest';
import { mobilePaymentsPath, readDateParam, resolveAppRoute } from '../appRoute.ts';

describe('주소 → 화면', () => {
  it('/m/payments 는 납부 확인 페이지, 끝의 / 도 같다', () => {
    expect(resolveAppRoute('/m/payments', '?date=2026-11-29')).toEqual({ kind: 'mobilePayments', date: { ok: true, date: '2026-11-29' } });
    expect(resolveAppRoute('/m/payments/', '?date=2026-11-29').kind).toBe('mobilePayments');
  });

  it('다른 주소는 지금처럼 월 홈', () => {
    for (const path of ['/', '', '/m', '/m/payments/extra', '/payments', '/M/payments']) {
      expect(resolveAppRoute(path, '?date=2026-11-29'), path).toEqual({ kind: 'main' });
    }
  });
});

describe('주소의 날짜 — 틀리면 오늘로 바꾸지 않는다', () => {
  it('없거나 비어 있으면 missing', () => {
    expect(readDateParam('')).toEqual({ ok: false, reason: 'missing' });
    expect(readDateParam('?date=')).toEqual({ ok: false, reason: 'missing' });
    expect(readDateParam('?day=2026-11-29')).toEqual({ ok: false, reason: 'missing' });
  });

  it('형식이 틀리거나 달력에 없으면 invalid (받은 값을 함께 돌려준다)', () => {
    expect(readDateParam('?date=2026-11-31')).toEqual({ ok: false, reason: 'invalid', raw: '2026-11-31' });
    expect(readDateParam('?date=2026-2-1')).toEqual({ ok: false, reason: 'invalid', raw: '2026-2-1' });
    expect(readDateParam('?date=today')).toEqual({ ok: false, reason: 'invalid', raw: 'today' });
    expect(readDateParam('?date=%202026-11-29')).toEqual({ ok: false, reason: 'invalid', raw: ' 2026-11-29' });
  });

  it('date가 두 번 들어 있으면 invalid', () => {
    expect(readDateParam('?date=2026-11-29&date=2026-11-28')).toEqual({ ok: false, reason: 'invalid', raw: '2026-11-29, 2026-11-28' });
  });

  it('올바른 날짜, 다른 쿼리는 무시', () => {
    expect(readDateParam('?utm=mail&date=2028-02-29')).toEqual({ ok: true, date: '2028-02-29' });
  });

  it('메일 링크 경로', () => {
    expect(mobilePaymentsPath('2026-11-29')).toBe('/m/payments?date=2026-11-29');
  });
});
