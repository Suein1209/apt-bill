/**
 * Firestore 읽기 — Firebase Admin SDK (서비스 계정 키 또는 로컬 에뮬레이터)
 * Admin SDK는 보안 규칙을 거치지 않으므로 읽기만 한다.
 */
import { cert, deleteApp, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { COLLECTION, DOC_ID, PAID_DATE_FIELD } from '../../src/constants/firestore.ts';
import { parsePaymentDoc, parsePaymentPath, parseUnits } from '../../src/services/firestore/parse.ts';
import type { DailyPayment } from '../../src/domain/dailyPayments.ts';
import type { ISODate, Unit } from '../../src/types/bill.ts';
import type { FirestoreTarget } from './config.ts';

export interface FirestoreConnection {
  db: Firestore;
  close: () => Promise<void>;
}

/** 에뮬레이터는 FIRESTORE_EMULATOR_HOST 환경변수만 있으면 Admin SDK가 알아서 붙는다 */
export function connectFirestore(target: FirestoreTarget): FirestoreConnection {
  const app: App =
    target.kind === 'emulator'
      ? initializeApp({ projectId: target.projectId })
      : initializeApp({ credential: cert(target.serviceAccount), projectId: target.serviceAccount.projectId });
  return { db: getFirestore(app), close: () => deleteApp(app) };
}

/** 납부일이 date인 납부 문서 — 모든 달 (collectionGroup, 인덱스 payments.paidDate 필요) */
export async function loadPaymentsPaidOn(db: Firestore, date: ISODate): Promise<DailyPayment[]> {
  const snapshot = await db.collectionGroup(COLLECTION.payments).where(PAID_DATE_FIELD, '==', date).get();
  return snapshot.docs.map((item) => {
    const location = parsePaymentPath(item.ref.path);
    const payment = parsePaymentDoc(item.data());
    if (!location || !payment) throw new Error(`납부 문서 형식이 올바르지 않습니다: ${item.ref.path}`);
    return { ...location, payment };
  });
}

/** 세대 목록 master/units — 동·호 표시용 */
export async function loadUnits(db: Firestore): Promise<Unit[]> {
  const snapshot = await db.collection(COLLECTION.master).doc(DOC_ID.masterUnits).get();
  if (!snapshot.exists) throw new Error(`세대 목록(${COLLECTION.master}/${DOC_ID.masterUnits})이 없습니다.`);
  const units = parseUnits(snapshot.data());
  if (!units) throw new Error(`세대 목록(${COLLECTION.master}/${DOC_ID.masterUnits}) 형식이 올바르지 않습니다.`);
  return units;
}
