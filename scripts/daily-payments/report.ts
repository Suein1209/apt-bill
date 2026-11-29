/**
 * 메일 내용 만들기 — 순수 함수 (Firestore·SMTP 없이 단위 테스트)
 * 제목: 날짜·건수 / 본문: 날짜, 건수, 납부액 합계, 세대 목록(동·호, 월분, 납부액, 확인 여부), 납부 확인 페이지 링크
 */
import { APP_TITLE } from '../../src/constants/authMessages.ts';
import { mobilePaymentsPath } from '../../src/domain/appRoute.ts';
import { formatKoreanDate } from '../../src/domain/calendarDate.ts';
import { monthPortionLabel, type DailyPayment } from '../../src/domain/dailyPayments.ts';
import { formatWon } from '../../src/domain/format.ts';
import { sum } from '../../src/domain/money.ts';
import { unitLabel } from '../../src/domain/unitLabel.ts';
import type { ISODate, Unit, Won } from '../../src/types/bill.ts';

export interface MailRow {
  /** "3동 301호" — 웹앱과 같은 unitLabel. 세대 목록에 없으면 세대 ID */
  label: string;
  /** "2026년 11월분" */
  monthLabel: string;
  paidAmount: Won;
  confirmed: boolean;
}

export interface DailyMail {
  subject: string;
  text: string;
  html: string;
}

const CONFIRMED_LABEL = '확인 완료';
const PENDING_LABEL = '확인 전';
const confirmedLabel = (row: MailRow) => (row.confirmed ? CONFIRMED_LABEL : PENDING_LABEL);

/** 메일 HTML 모양 — 큰 글씨·고대비 (웹앱 시안 A 색) */
const STYLE = {
  body: 'font-family:sans-serif;font-size:18px;line-height:1.6;color:#0f172a',
  title: 'font-size:24px;margin:0 0 12px',
  summary: 'margin:0 0 4px',
  table: 'border-collapse:collapse;margin:16px 0;font-size:18px',
  head: 'padding:6px 12px;border-bottom:2px solid #0f172a;text-align:left',
  cell: 'padding:6px 12px;border-bottom:1px solid #cbd5e1',
  amount: 'padding:6px 12px;border-bottom:1px solid #cbd5e1;text-align:right;white-space:nowrap',
  pending: 'padding:6px 12px;border-bottom:1px solid #cbd5e1;color:#92400e;font-weight:700',
  done: 'padding:6px 12px;border-bottom:1px solid #cbd5e1;color:#166534;font-weight:700',
  button: 'display:inline-block;padding:14px 22px;background:#1e3a8a;color:#ffffff;border-radius:12px;text-decoration:none;font-weight:700',
  link: 'font-size:15px;color:#475569;word-break:break-all',
} as const;

/** 납부 확인 페이지 링크 — ${APP_BASE_URL}/m/payments?date=YYYY-MM-DD */
export function paymentsPageLink(appBaseUrl: string, date: ISODate): string {
  return `${appBaseUrl.replace(/\/+$/, '')}${mobilePaymentsPath(date)}`;
}

/** 정렬된 그날 납부(selectPaidOn 결과) → 메일 줄 */
export function toMailRows(items: readonly DailyPayment[], units: readonly Unit[]): MailRow[] {
  const unitById = new Map(units.map((unit) => [unit.id, unit]));
  return items.map((item) => {
    const unit = unitById.get(item.unitId);
    return {
      label: unit ? unitLabel(unit, { withDong: true }) : item.unitId,
      monthLabel: monthPortionLabel(item.yearMonth),
      paidAmount: item.payment.paidAmount,
      confirmed: item.payment.confirmed,
    };
  });
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function buildDailyMail(input: { date: ISODate; rows: readonly MailRow[]; link: string }): DailyMail {
  const { date, rows, link } = input;
  const day = formatKoreanDate(date);
  const count = `${rows.length}건`;
  const total = formatWon(sum(rows.map((row) => row.paidAmount)));

  const subject = `[${APP_TITLE}] ${day} 납부 ${count}`;

  const text = [
    `${day} 납부 내역`,
    '',
    `건수: ${count}`,
    `납부액 합계: ${total}`,
    '',
    '세대 목록',
    ...rows.map((row) => `- ${row.label} · ${row.monthLabel} · ${formatWon(row.paidAmount)} · ${confirmedLabel(row)}`),
    '',
    `납부 확인 페이지: ${link}`,
  ].join('\n');

  const rowHtml = rows
    .map(
      (row) =>
        `<tr><td style="${STYLE.cell}">${escapeHtml(row.label)}</td>` +
        `<td style="${STYLE.cell}">${escapeHtml(row.monthLabel)}</td>` +
        `<td style="${STYLE.amount}">${escapeHtml(formatWon(row.paidAmount))}</td>` +
        `<td style="${row.confirmed ? STYLE.done : STYLE.pending}">${confirmedLabel(row)}</td></tr>`,
    )
    .join('');
  const href = escapeHtml(link);

  const html =
    `<div style="${STYLE.body}">` +
    `<h1 style="${STYLE.title}">${escapeHtml(day)} 납부 내역</h1>` +
    `<p style="${STYLE.summary}">건수: <b>${count}</b></p>` +
    `<p style="${STYLE.summary}">납부액 합계: <b>${escapeHtml(total)}</b></p>` +
    `<table style="${STYLE.table}"><thead><tr>` +
    `<th style="${STYLE.head}">동·호</th><th style="${STYLE.head}">월분</th><th style="${STYLE.head}">납부액</th><th style="${STYLE.head}">확인</th>` +
    `</tr></thead><tbody>${rowHtml}</tbody></table>` +
    `<p><a href="${href}" style="${STYLE.button}">납부 확인 페이지 열기</a></p>` +
    `<p style="${STYLE.link}">${href}</p>` +
    `</div>`;

  return { subject, text, html };
}
