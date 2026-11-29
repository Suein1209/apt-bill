/**
 * 납부 확인 페이지 (/m/payments?date=YYYY-MM-DD) — 매일 납부 메일의 링크로만 들어오는 모바일 화면
 *
 * 그날 납부일(paidDate)이 찍힌 납부 문서를 모든 달에서 모아(collectionGroup) 세대별 카드로 보여 준다.
 * 청구액은 월 홈과 같은 계산 엔진(useMonthBills: 이월·연체료 포함)으로 계산한다.
 * 관리자만 [납부 확인]/[확인 취소]를 누를 수 있고, 관리소장은 보기만 한다. 결산된 달은 누구도 바꿀 수 없다.
 */
import { useMemo } from 'react';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { LogoutButton } from '../../components/LogoutButton.tsx';
import { StatusScreen } from '../../components/StatusScreen.tsx';
import {
  DATE_PARAM_ERROR_TITLE,
  DATE_PARAM_EXAMPLE,
  DATE_PARAM_INVALID_MESSAGE,
  DATE_PARAM_MISSING_MESSAGE,
  MASTER_MISSING_MESSAGE,
  MOBILE_PAYMENTS_TITLE,
  MONTH_MISSING_MESSAGE,
  NO_DAILY_PAYMENTS_MESSAGE,
  ROLE_LABELS,
  UNIT_MISSING_MESSAGE,
} from '../../constants/messages.ts';
import type { DateParam } from '../../domain/appRoute.ts';
import { formatKoreanDate } from '../../domain/calendarDate.ts';
import { groupByMonth, selectPaidOn, summarizeDailyPayments, type DailyPayment } from '../../domain/dailyPayments.ts';
import { formatWon } from '../../domain/format.ts';
import { useDailyPayments } from '../../hooks/useDailyPayments.ts';
import { useMasterUnits } from '../../hooks/useMasterUnits.ts';
import { useMonthBills } from '../../hooks/useMonthBills.ts';
import { useMonths } from '../../hooks/useMonths.ts';
import type { MonthMap } from '../../services/firestore/monthRepo.ts';
import { PaymentCard, type ChargedState } from './PaymentCard.tsx';
import type { ISODate, MonthDoc, Unit, UserDoc } from '../../types/bill.ts';

interface MobilePaymentsAppProps {
  auth: Auth;
  db: Firestore;
  uid: string;
  profile: UserDoc;
  date: DateParam;
}

export function MobilePaymentsApp({ auth, db, uid, profile, date }: MobilePaymentsAppProps) {
  // 날짜가 없거나 틀리면 오늘로 바꾸지 않고 안내만 한다
  if (!date.ok)
    return (
      <StatusScreen title={DATE_PARAM_ERROR_TITLE} tone="error">
        <p>{date.reason === 'missing' ? DATE_PARAM_MISSING_MESSAGE : DATE_PARAM_INVALID_MESSAGE}</p>
        {date.reason === 'invalid' && <p className="font-mono font-bold break-all">{date.raw}</p>}
        <p className="text-slate-700">{DATE_PARAM_EXAMPLE}</p>
        <LogoutButton auth={auth} />
      </StatusScreen>
    );
  return <DailyPaymentsScreen auth={auth} db={db} uid={uid} profile={profile} date={date.date} />;
}

interface DailyPaymentsScreenProps {
  auth: Auth;
  db: Firestore;
  uid: string;
  profile: UserDoc;
  date: ISODate;
}

function DailyPaymentsScreen({ auth, db, uid, profile, date }: DailyPaymentsScreenProps) {
  const isAdmin = profile.role === 'admin';
  const units = useMasterUnits(db, isAdmin);
  const months = useMonths(db);
  const payments = useDailyPayments(db, date);

  const unitList = units.status === 'ready' ? units.value : null;
  const items = useMemo(
    () => (payments.status === 'ready' && unitList ? selectPaidOn(payments.value, date, unitList) : []),
    [payments, unitList, date],
  );

  const failed = [units, months, payments].find((state) => state.status === 'error');
  if (failed?.status === 'error')
    return (
      <StatusScreen title="자료를 불러오지 못했습니다" tone="error">
        <p>{failed.message}</p>
        <LogoutButton auth={auth} />
      </StatusScreen>
    );
  if (units.status !== 'ready' || months.status !== 'ready' || payments.status !== 'ready') return <StatusScreen title="불러오는 중…" />;
  if (units.value === null)
    return (
      <StatusScreen title="세대 목록이 없습니다" tone="error">
        <p>{MASTER_MISSING_MESSAGE}</p>
        <LogoutButton auth={auth} />
      </StatusScreen>
    );

  const masterUnits = units.value;
  const unitById = new Map(masterUnits.map((unit) => [unit.id, unit]));
  const summary = summarizeDailyPayments(items);

  return (
    <div className="min-h-screen bg-page break-keep">
      <header className="app-bar sticky top-0 z-10 px-4 py-3">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-brand">{MOBILE_PAYMENTS_TITLE}</h1>
            <p className="text-xl font-bold">{formatKoreanDate(date)}</p>
          </div>
          <p className="shrink-0 rounded-lg bg-brand-soft px-3 py-1 text-lg font-bold text-brand">{ROLE_LABELS[profile.role]}</p>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-3 px-4 py-4">
        {items.length === 0 ? (
          <p className="card p-6 text-center text-xl font-semibold">{NO_DAILY_PAYMENTS_MESSAGE}</p>
        ) : (
          groupByMonth(items).map((group) => {
            const month = months.value.get(group.yearMonth);
            const props = { db, uid, isAdmin, unitById, items: group.items };
            return month ? (
              <MonthPaymentCards key={group.yearMonth} {...props} units={masterUnits} months={months.value} month={month} />
            ) : (
              <CardList key={group.yearMonth} {...props} charged={() => ({ status: 'unavailable', message: MONTH_MISSING_MESSAGE })} closed={false} />
            );
          })
        )}

        <section aria-label="합계" className="card flex items-center justify-between gap-3 border-2! border-brand! p-4">
          <p className="text-xl font-bold">
            합계 <span className="text-2xl font-extrabold">{summary.count}</span>건
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-brand">{formatWon(summary.paidTotal)}</p>
        </section>

        <div className="flex justify-end pt-2">
          <LogoutButton auth={auth} />
        </div>
      </main>
    </div>
  );
}

interface CardListProps {
  db: Firestore;
  uid: string;
  isAdmin: boolean;
  unitById: ReadonlyMap<string, Unit>;
  items: readonly DailyPayment[];
  charged: (item: DailyPayment) => ChargedState;
  closed: boolean;
}

function CardList({ db, uid, isAdmin, unitById, items, charged, closed }: CardListProps) {
  return (
    <>
      {items.map((item) => (
        <PaymentCard
          key={`${item.yearMonth}/${item.unitId}`}
          db={db}
          uid={uid}
          isAdmin={isAdmin}
          item={item}
          unit={unitById.get(item.unitId)}
          charged={charged(item)}
          closed={closed}
        />
      ))}
    </>
  );
}

/** 한 달 몫의 카드들 — 그 달 청구액을 월 홈과 같은 방법(이월·연체료 포함)으로 계산한다 */
function MonthPaymentCards({ units, months, month, ...rest }: Omit<CardListProps, 'charged' | 'closed'> & { units: readonly Unit[]; months: MonthMap; month: MonthDoc }) {
  const bills = useMonthBills(rest.db, units, months, month.yearMonth);
  const billById = useMemo(() => (bills.status === 'ready' ? new Map(bills.value.bills.map((bill) => [bill.unitId, bill])) : null), [bills]);

  const charged = (item: DailyPayment): ChargedState => {
    if (bills.status === 'error') return { status: 'unavailable', message: bills.message };
    if (!billById) return { status: 'loading' };
    const bill = billById.get(item.unitId);
    return bill ? { status: 'ready', bill } : { status: 'unavailable', message: UNIT_MISSING_MESSAGE };
  };

  return <CardList {...rest} charged={charged} closed={month.status === 'closed'} />;
}
