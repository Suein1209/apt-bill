/**
 * 주소 → 보여 줄 화면. 라우터 없이 주소 하나만 따로 처리한다.
 * 모르는 주소는 지금처럼 월 홈(main)으로 보낸다 — Hosting이 모든 주소를 index.html로 돌려준다.
 */
import { DATE_QUERY_PARAM, MOBILE_PAYMENTS_PATH } from '../constants/routes.ts';
import { isCalendarDate } from './calendarDate.ts';
import type { ISODate } from '../types/bill.ts';

/**
 * 주소의 날짜 검증 결과 — 틀리면 오늘 날짜로 바꾸지 않고 오류로 돌려준다.
 *   missing  ?date= 가 없거나 비어 있음
 *   invalid  형식이 틀렸거나 달력에 없는 날짜, 또는 date가 여러 번 들어 있음
 */
export type DateParam = { ok: true; date: ISODate } | { ok: false; reason: 'missing' } | { ok: false; reason: 'invalid'; raw: string };

export type AppRoute = { kind: 'main' } | { kind: 'mobilePayments'; date: DateParam };

export function readDateParam(search: string): DateParam {
  const values = new URLSearchParams(search).getAll(DATE_QUERY_PARAM);
  const [first] = values;
  if (first === undefined || (values.length === 1 && first === '')) return { ok: false, reason: 'missing' };
  if (values.length > 1) return { ok: false, reason: 'invalid', raw: values.join(', ') };
  return isCalendarDate(first) ? { ok: true, date: first } : { ok: false, reason: 'invalid', raw: first };
}

/** 끝의 "/"는 무시한다 — /m/payments/ 도 같은 화면 */
export function resolveAppRoute(pathname: string, search: string): AppRoute {
  const path = pathname.replace(/\/+$/, '');
  return path === MOBILE_PAYMENTS_PATH ? { kind: 'mobilePayments', date: readDateParam(search) } : { kind: 'main' };
}

/** 납부 확인 페이지 주소(경로+쿼리) — 메일 링크는 앞에 사이트 주소를 붙인다 */
export function mobilePaymentsPath(date: ISODate): string {
  return `${MOBILE_PAYMENTS_PATH}?${new URLSearchParams({ [DATE_QUERY_PARAM]: date }).toString()}`;
}
