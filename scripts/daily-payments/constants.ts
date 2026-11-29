/**
 * 매일 납부 메일 — 설정 상수
 * 비밀값(서비스 계정 키, Gmail 앱 비밀번호, 받는 사람 주소)은 코드에 두지 않고 환경변수(GitHub Secrets)로만 받는다.
 */

/** "오늘"을 정하는 시간대 — GitHub Actions 서버는 UTC로 돈다 */
export const REPORT_TIME_ZONE = 'Asia/Seoul';

/** 환경변수 이름 — .github/workflows/daily-payments.yml 과 docs/DAILY-PAYMENTS-MAIL.md 에서 같은 이름을 쓴다 */
export const ENV = {
  /** 서비스 계정 키 JSON 전체 (Secret) */
  serviceAccount: 'FIREBASE_SERVICE_ACCOUNT',
  /** 보내는 Gmail 주소 (Secret) */
  gmailUser: 'GMAIL_USER',
  /** Gmail 앱 비밀번호 16자리 (Secret) */
  gmailAppPassword: 'GMAIL_APP_PASSWORD',
  /** 받는 사람 — 쉼표로 구분 (Secret) */
  mailTo: 'MAIL_TO',
  /** 웹앱 주소, 예: https://api-bill-3db2f.web.app (Variable) */
  appBaseUrl: 'APP_BASE_URL',
  /** 수동 실행 때 고르는 날짜 YYYY-MM-DD. 비우면 오늘(한국 시간) */
  targetDate: 'TARGET_DATE',
  /** 'true'면 메일을 보내지 않고 내용만 출력 (로컬 확인용) */
  dryRun: 'DRY_RUN',
  /** 설정되면 Firestore 에뮬레이터에 연결 (로컬 확인용, Admin SDK 표준 변수) */
  emulatorHost: 'FIRESTORE_EMULATOR_HOST',
  /** 에뮬레이터 연결 때 프로젝트 ID (Google 표준 변수) */
  emulatorProjectId: 'GCLOUD_PROJECT',
} as const;

/** Gmail SMTP — 앱 비밀번호로 로그인 (SSL 465) */
export const GMAIL_SMTP = {
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
} as const;
