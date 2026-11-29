/**
 * 환경변수 → 실행 설정. 순수 함수라 단위 테스트로 확인한다.
 * 오류 문구에는 비밀값(키·비밀번호·주소)을 절대 넣지 않는다 — Actions 로그에 남는다.
 */
import { ENV, REPORT_TIME_ZONE } from './constants.ts';
import { resolveTargetDate } from './date.ts';
import type { ISODate } from '../../src/types/bill.ts';

export type Env = Readonly<Record<string, string | undefined>>;

/** firebase-admin cert()에 넘기는 서비스 계정 키 */
export interface ServiceAccountKey {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export type FirestoreTarget = { kind: 'project'; serviceAccount: ServiceAccountKey } | { kind: 'emulator'; projectId: string };

export interface SmtpTarget {
  kind: 'smtp';
  user: string;
  appPassword: string;
  to: string[];
}

export type MailTarget = SmtpTarget | { kind: 'dryRun' };

export interface ScriptConfig {
  date: ISODate;
  appBaseUrl: string;
  firestore: FirestoreTarget;
  mail: MailTarget;
}

export type ConfigResult = { ok: true; config: ScriptConfig } | { ok: false; errors: string[] };

const EMAIL_PATTERN = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;

function read(env: Env, key: string): string {
  return env[key]?.trim() ?? '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 서비스 계정 키 JSON (Firebase 콘솔에서 받은 파일 내용 그대로) */
export function parseServiceAccount(raw: string): ServiceAccountKey | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  const { project_id: projectId, client_email: clientEmail, private_key: privateKey } = data;
  if (typeof projectId !== 'string' || typeof clientEmail !== 'string' || typeof privateKey !== 'string') return null;
  if (!projectId || !clientEmail || !privateKey) return null;
  return { projectId, clientEmail, privateKey };
}

/** "a@x.com, b@y.com" → 주소 목록. 하나라도 틀리면 null */
export function parseRecipients(raw: string): string[] | null {
  const list = raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');
  return list.length > 0 && list.every((item) => EMAIL_PATTERN.test(item)) ? list : null;
}

/** 사이트 주소 — http(s)만, 끝의 "/"는 뗀다 */
export function parseBaseUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  } catch {
    return null;
  }
  return raw.replace(/\/+$/, '');
}

function readFirestoreTarget(env: Env, errors: string[]): FirestoreTarget | null {
  if (read(env, ENV.emulatorHost) !== '') {
    const projectId = read(env, ENV.emulatorProjectId);
    if (projectId) return { kind: 'emulator', projectId };
    errors.push(`${ENV.emulatorHost}를 쓸 때는 ${ENV.emulatorProjectId}(프로젝트 ID)도 필요합니다.`);
    return null;
  }
  const raw = read(env, ENV.serviceAccount);
  if (!raw) {
    errors.push(`${ENV.serviceAccount}가 비어 있습니다.`);
    return null;
  }
  const serviceAccount = parseServiceAccount(raw);
  if (!serviceAccount) {
    errors.push(`${ENV.serviceAccount}가 서비스 계정 키 JSON 형식이 아닙니다(project_id·client_email·private_key 필요).`);
    return null;
  }
  return { kind: 'project', serviceAccount };
}

function readMailTarget(env: Env, errors: string[]): MailTarget | null {
  if (read(env, ENV.dryRun) === 'true') return { kind: 'dryRun' };
  const user = read(env, ENV.gmailUser);
  const appPassword = read(env, ENV.gmailAppPassword);
  const rawTo = read(env, ENV.mailTo);
  if (!user) errors.push(`${ENV.gmailUser}가 비어 있습니다.`);
  else if (!EMAIL_PATTERN.test(user)) errors.push(`${ENV.gmailUser}가 메일 주소 형식이 아닙니다.`);
  if (!appPassword) errors.push(`${ENV.gmailAppPassword}가 비어 있습니다.`);
  const to = rawTo ? parseRecipients(rawTo) : null;
  if (!rawTo) errors.push(`${ENV.mailTo}가 비어 있습니다.`);
  else if (!to) errors.push(`${ENV.mailTo}에 메일 주소 형식이 아닌 값이 있습니다(쉼표로 구분).`);
  return user && appPassword && to ? { kind: 'smtp', user, appPassword, to } : null;
}

/** 모든 오류를 한 번에 모아 돌려준다 — 시크릿을 여러 개 빠뜨려도 한 번 실행으로 다 보인다 */
export function readConfig(env: Env, now: Date): ConfigResult {
  const errors: string[] = [];

  const target = resolveTargetDate(env[ENV.targetDate], REPORT_TIME_ZONE, now);
  if (!target.ok) errors.push(target.message);

  const rawBaseUrl = read(env, ENV.appBaseUrl);
  const appBaseUrl = rawBaseUrl ? parseBaseUrl(rawBaseUrl) : null;
  if (!rawBaseUrl) errors.push(`${ENV.appBaseUrl}가 비어 있습니다.`);
  else if (!appBaseUrl) errors.push(`${ENV.appBaseUrl}는 https:// 로 시작하는 사이트 주소여야 합니다(예: https://api-bill-3db2f.web.app).`);

  const firestore = readFirestoreTarget(env, errors);
  const mail = readMailTarget(env, errors);

  if (!target.ok || !appBaseUrl || !firestore || !mail || errors.length > 0) return { ok: false, errors };
  return { ok: true, config: { date: target.date, appBaseUrl, firestore, mail } };
}
