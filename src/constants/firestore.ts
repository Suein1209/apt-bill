/** Firestore 경로 (Design §3.3) */
export const COLLECTION = {
  users: 'users',
  config: 'config',
  master: 'master',
  months: 'months',
  payments: 'payments',
} as const;

/** 납부 문서의 납부일 필드 — 그날 납부 조회(collectionGroup)와 인덱스(firestore.indexes.json)에서 쓴다 */
export const PAID_DATE_FIELD = 'paidDate';

export const DOC_ID = {
  appConfig: 'app',
  masterUnits: 'units',
} as const;

/** 로컬 에뮬레이터 (firebase.json 과 같은 값) */
export const EMULATOR = {
  host: '127.0.0.1',
  firestorePort: 8080,
  authUrl: 'http://127.0.0.1:9099',
} as const;
