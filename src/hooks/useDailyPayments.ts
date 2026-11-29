import { useEffect, useState } from 'react';
import type { Firestore } from 'firebase/firestore';
import { watchPaymentsPaidOn } from '../services/firestore/paymentRepo.ts';
import { LOADING, type Loadable } from './loadable.ts';
import type { DailyPayment } from '../domain/dailyPayments.ts';
import type { ISODate } from '../types/bill.ts';

/** 납부일이 date인 납부 문서(모든 달) 실시간 구독 — 확인·취소가 바로 화면에 반영된다 */
export function useDailyPayments(db: Firestore, date: ISODate): Loadable<DailyPayment[]> {
  const [state, setState] = useState<Loadable<DailyPayment[]>>(LOADING);
  useEffect(
    () =>
      watchPaymentsPaidOn(db, date, (result) =>
        setState(result.ok ? { status: 'ready', value: result.value } : { status: 'error', message: result.message }),
      ),
    [db, date],
  );
  return state;
}
