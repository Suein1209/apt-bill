import { describe, expect, it } from 'vitest';
import { selectPaidOn, type DailyPayment } from '../../../src/domain/dailyPayments.ts';
import { buildUnits } from '../../../src/domain/units.ts';
import { makePayment } from '../../../src/domain/__tests__/fixtures.ts';
import { buildDailyMail, escapeHtml, paymentsPageLink, toMailRows } from '../report.ts';
import type { YearMonth } from '../../../src/types/bill.ts';

const DATE = '2026-11-10';
const LINK = 'https://example.web.app/m/payments?date=2026-11-10';
const units = buildUnits();

const item = (yearMonth: YearMonth, unitId: string, paidAmount: number, confirmed = false): DailyPayment => ({
  yearMonth,
  unitId,
  payment: makePayment(paidAmount, confirmed),
});

const rows = toMailRows(
  selectPaidOn([item('2026-11', 'R820', 41_150, true), item('2026-10', 'R301', 1_010), item('2026-11', 'SORI', 82_300)], DATE, units),
  units,
);

describe('메일 줄', () => {
  it('동·호는 웹앱과 같은 이름, 오래된 달 먼저', () => {
    expect(rows).toEqual([
      { label: '1동 301호', monthLabel: '2026년 10월분', paidAmount: 1_010, confirmed: false },
      { label: '5·6동 오리집', monthLabel: '2026년 11월분', paidAmount: 82_300, confirmed: false },
      { label: '9동 820호', monthLabel: '2026년 11월분', paidAmount: 41_150, confirmed: true },
    ]);
  });

  it('세대 목록에 없는 세대는 ID로', () => {
    expect(toMailRows([item('2026-11', 'X999', 100)], units)[0]?.label).toBe('X999');
  });
});

describe('메일 내용', () => {
  const mail = buildDailyMail({ date: DATE, rows, link: LINK });

  it('제목에 날짜와 건수', () => {
    expect(mail.subject).toBe('[서소문 아파트] 2026년 11월 10일 (화) 납부 3건');
  });

  it('본문: 날짜, 건수, 납부액 합계(정수 합), 세대 목록, 링크', () => {
    expect(mail.text).toBe(
      [
        '2026년 11월 10일 (화) 납부 내역',
        '',
        '건수: 3건',
        '납부액 합계: 124,460원',
        '',
        '세대 목록',
        '- 1동 301호 · 2026년 10월분 · 1,010원 · 확인 전',
        '- 5·6동 오리집 · 2026년 11월분 · 82,300원 · 확인 전',
        '- 9동 820호 · 2026년 11월분 · 41,150원 · 확인 완료',
        '',
        `납부 확인 페이지: ${LINK}`,
      ].join('\n'),
    );
  });

  it('HTML 본문에도 같은 내용과 링크 버튼', () => {
    expect(mail.html).toContain('건수: <b>3건</b>');
    expect(mail.html).toContain('124,460원');
    expect(mail.html).toContain('9동 820호');
    expect(mail.html).toContain('확인 완료');
    expect(mail.html).toContain(`href="${escapeHtml(LINK)}"`);
    expect(mail.html.match(/<tr>/g)).toHaveLength(4); // 머리 1 + 세대 3
  });

  it('상호 등 글자는 HTML로 해석되지 않게 바꾼다', () => {
    const html = buildDailyMail({ date: DATE, rows: [{ label: '<b>상점</b> & "집"', monthLabel: '2026년 11월분', paidAmount: 1, confirmed: false }], link: LINK }).html;
    expect(html).toContain('&lt;b&gt;상점&lt;/b&gt; &amp; &quot;집&quot;');
    expect(html).not.toContain('<b>상점</b>');
  });
});

describe('납부 확인 페이지 링크', () => {
  it('${APP_BASE_URL}/m/payments?date=YYYY-MM-DD', () => {
    expect(paymentsPageLink('https://example.web.app', '2026-11-29')).toBe('https://example.web.app/m/payments?date=2026-11-29');
    expect(paymentsPageLink('https://example.web.app/', '2026-11-29')).toBe('https://example.web.app/m/payments?date=2026-11-29');
  });
});
