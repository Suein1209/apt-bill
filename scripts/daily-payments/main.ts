/**
 * 매일 납부 메일 — GitHub Actions(.github/workflows/daily-payments.yml)가 매일 21:00(한국)에 실행한다.
 * Spark 요금제라 Cloud Functions 대신 Actions에서 Admin SDK로 읽고 Gmail SMTP로 보낸다.
 *
 * 실행: npm run daily-payments   (환경변수는 constants.ts의 ENV, 안내는 docs/DAILY-PAYMENTS-MAIL.md)
 * 순서: 설정 확인 → 그날(한국 날짜) 납부 조회 → 0건이면 메일 없이 성공 종료 → 메일 보내기
 */
import { selectPaidOn } from '../../src/domain/dailyPayments.ts';
import { readConfig } from './config.ts';
import { connectFirestore, loadPaymentsPaidOn, loadUnits } from './firestore.ts';
import { sendMail } from './mailer.ts';
import { buildDailyMail, paymentsPageLink, toMailRows } from './report.ts';

async function run(): Promise<number> {
  const result = readConfig(process.env, new Date());
  if (!result.ok) {
    for (const error of result.errors) console.error(`설정 오류: ${error}`);
    return 1;
  }
  const { config } = result;
  console.log(`날짜 ${config.date} (${config.firestore.kind === 'emulator' ? '에뮬레이터' : '실제 Firestore'})`);

  const connection = connectFirestore(config.firestore);
  try {
    const [payments, units] = await Promise.all([loadPaymentsPaidOn(connection.db, config.date), loadUnits(connection.db)]);
    const items = selectPaidOn(payments, config.date, units);
    if (items.length === 0) {
      console.log(`${config.date} 납부 0건 — 메일을 보내지 않습니다.`);
      return 0;
    }

    const mail = buildDailyMail({ date: config.date, rows: toMailRows(items, units), link: paymentsPageLink(config.appBaseUrl, config.date) });
    if (config.mail.kind === 'dryRun') {
      console.log(`[메일 보내지 않음 — DRY_RUN]\n제목: ${mail.subject}\n\n${mail.text}`);
      return 0;
    }
    await sendMail(config.mail, mail);
    // 받는 사람 주소는 로그에 남기지 않는다 (쉼표로 나눈 주소는 Actions 시크릿 가림 처리가 안 됨)
    console.log(`${config.date} 납부 ${items.length}건 — 메일을 ${config.mail.to.length}명에게 보냈습니다.`);
    return 0;
  } finally {
    await connection.close();
  }
}

run().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(`실패: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  },
);
