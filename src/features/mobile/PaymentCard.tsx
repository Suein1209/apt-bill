/**
 * 납부 확인 페이지의 세대 카드 — 동·호, 몇 월분, 청구액, 납부액, 확인 상태
 * 청구액과 납부액이 다르면 빨간 테두리와 경고. [납부 확인]/[확인 취소]는 관리자에게만 보인다.
 */
import { useState } from 'react';
import type { Firestore } from 'firebase/firestore';
import { CircleCheckBig, Clock, Lock, TriangleAlert } from 'lucide-react';
import { BigButton } from '../../components/BigButton.tsx';
import {
  CLOSED_MONTH_LABEL,
  CLOSED_MONTH_LOCKED_MESSAGE,
  NOT_FULLY_PAID_MESSAGE,
  SAVE_FAILED_PREFIX,
} from '../../constants/messages.ts';
import { monthPortionLabel, type DailyPayment } from '../../domain/dailyPayments.ts';
import { formatWon } from '../../domain/format.ts';
import { canToggleConfirmed } from '../../domain/payment.ts';
import { unitLabel } from '../../domain/unitLabel.ts';
import { setPaymentConfirmed } from '../../services/firestore/paymentRepo.ts';
import type { Unit, UnitBill } from '../../types/bill.ts';

/** 청구액 계산 상태 — 그 달 자료(이월 포함)를 다 받아야 계산된다 */
export type ChargedState = { status: 'loading' } | { status: 'ready'; bill: UnitBill } | { status: 'unavailable'; message: string };

interface PaymentCardProps {
  db: Firestore;
  uid: string;
  isAdmin: boolean;
  item: DailyPayment;
  unit: Unit | undefined;
  charged: ChargedState;
  closed: boolean;
}

export function PaymentCard({ db, uid, isAdmin, item, unit, charged, closed }: PaymentCardProps) {
  const { paidAmount, confirmed } = item.payment;
  const bill = charged.status === 'ready' ? charged.bill : null;
  /** 청구액 − 납부액: 양수면 덜 냄, 음수면 더 냄 */
  const gap = bill ? bill.charged - paidAmount : 0;
  const label = unit ? unitLabel(unit, { withDong: true }) : item.unitId;

  return (
    <article
      aria-label={`${label} ${monthPortionLabel(item.yearMonth)}`}
      className={`card space-y-3 p-4 ${gap !== 0 ? 'border-2! border-red-700!' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold">{label}</h2>
          <p className="text-lg font-semibold text-slate-700">{monthPortionLabel(item.yearMonth)}</p>
        </div>
        <ConfirmBadge confirmed={confirmed} />
      </div>

      {closed && (
        <p className="inline-flex items-center gap-1.5 rounded-lg bg-slate-200 px-3 py-1 text-lg font-bold text-slate-800">
          <Lock className="h-5 w-5" aria-hidden="true" />
          {CLOSED_MONTH_LABEL}
        </p>
      )}

      <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1 text-xl">
        <dt className="font-semibold text-slate-700">청구액</dt>
        <dd className="text-right font-bold tabular-nums">
          <ChargedValue charged={charged} />
        </dd>
        <dt className="font-semibold text-slate-700">납부액</dt>
        <dd className="text-right font-bold tabular-nums">{formatWon(paidAmount)}</dd>
      </dl>

      {gap !== 0 && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border-2 border-red-700 bg-red-50 px-3 py-2 text-lg font-bold text-red-800">
          <TriangleAlert className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
          <span>
            청구액과 납부액이 다릅니다
            <br />
            {gap > 0 ? `${formatWon(gap)} 덜 냄` : `${formatWon(-gap)} 더 냄`}
          </span>
        </p>
      )}

      {isAdmin && <ConfirmControl db={db} uid={uid} item={item} bill={bill} closed={closed} />}
    </article>
  );
}

function ChargedValue({ charged }: { charged: ChargedState }) {
  switch (charged.status) {
    case 'loading':
      return <span className="text-slate-600">계산 중…</span>;
    case 'unavailable':
      return <span className="text-lg text-red-800">{charged.message}</span>;
    case 'ready':
      return <>{formatWon(charged.bill.charged)}</>;
  }
}

function ConfirmBadge({ confirmed }: { confirmed: boolean }) {
  return confirmed ? (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-green-700 bg-green-50 px-3 py-1 text-lg font-bold text-green-800">
      <CircleCheckBig className="h-5 w-5" aria-hidden="true" />
      확인 완료
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-amber-600 bg-amber-50 px-3 py-1 text-lg font-bold text-amber-900">
      <Clock className="h-5 w-5" aria-hidden="true" />
      확인 전
    </span>
  );
}

interface ConfirmControlProps {
  db: Firestore;
  uid: string;
  item: DailyPayment;
  bill: UnitBill | null;
  closed: boolean;
}

/** [납부 확인]/[확인 취소] — 결산된 달은 보안 규칙(monthOpen)도 막고, 화면에서도 비활성 */
function ConfirmControl({ db, uid, item, bill, closed }: ConfirmControlProps) {
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { confirmed, paidAmount } = item.payment;
  // 확인은 청구액만큼 다 낸 세대만, 취소는 언제나 (G-15)
  const allowed = bill !== null && canToggleConfirmed({ charged: bill.charged, paid: paidAmount, isConfirmed: confirmed, isTarget: bill.isTarget });
  const hint = closed ? CLOSED_MONTH_LOCKED_MESSAGE : bill !== null && !allowed ? NOT_FULLY_PAID_MESSAGE : null;

  const toggle = async () => {
    setSaving(true);
    setErrorMessage(null);
    const result = await setPaymentConfirmed(db, item.yearMonth, item.unitId, !confirmed, uid);
    setSaving(false);
    if (!result.ok) setErrorMessage(`${SAVE_FAILED_PREFIX}: ${result.message}`);
  };

  return (
    <div className="space-y-2">
      <BigButton
        variant={confirmed ? 'secondary' : 'primary'}
        className="w-full"
        disabled={closed || !allowed || saving}
        onClick={() => void toggle()}
      >
        {saving ? '저장 중…' : confirmed ? '확인 취소' : '납부 확인'}
      </BigButton>
      {hint && <p className="text-lg font-semibold text-slate-700">{hint}</p>}
      {errorMessage && (
        <p role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 px-3 py-2 text-lg font-semibold text-red-800">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
