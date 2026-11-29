import { describe, expect, it } from 'vitest';
import { parseBaseUrl, parseRecipients, parseServiceAccount, readConfig, type Env } from '../config.ts';

const NOW = new Date('2026-11-29T12:00:00Z');
const SERVICE_ACCOUNT = JSON.stringify({
  type: 'service_account',
  project_id: 'demo-project',
  client_email: 'mailer@demo-project.iam.gserviceaccount.com',
  private_key: 'fake-private-key-for-test',
});
const SECRET_PASSWORD = 'abcd efgh ijkl mnop';

const FULL: Env = {
  FIREBASE_SERVICE_ACCOUNT: SERVICE_ACCOUNT,
  GMAIL_USER: 'sender@example.com',
  GMAIL_APP_PASSWORD: SECRET_PASSWORD,
  MAIL_TO: 'a@example.com, b@example.com',
  APP_BASE_URL: 'https://example.web.app/',
};

describe('실행 설정 읽기', () => {
  it('시크릿이 모두 있으면 한국 오늘·받는 사람 2명·끝 / 없는 주소', () => {
    const result = readConfig(FULL, NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.date).toBe('2026-11-29');
    expect(result.config.appBaseUrl).toBe('https://example.web.app');
    expect(result.config.firestore).toEqual({
      kind: 'project',
      serviceAccount: { projectId: 'demo-project', clientEmail: 'mailer@demo-project.iam.gserviceaccount.com', privateKey: 'fake-private-key-for-test' },
    });
    expect(result.config.mail).toEqual({ kind: 'smtp', user: 'sender@example.com', appPassword: SECRET_PASSWORD, to: ['a@example.com', 'b@example.com'] });
  });

  it('수동 실행 날짜(TARGET_DATE)를 쓰고, 틀리면 오류', () => {
    const chosen = readConfig({ ...FULL, TARGET_DATE: '2026-11-20' }, NOW);
    expect(chosen.ok && chosen.config.date).toBe('2026-11-20');
    expect(readConfig({ ...FULL, TARGET_DATE: '2026-02-30' }, NOW).ok).toBe(false);
  });

  it('빠진 시크릿을 한 번에 모두 알려 주고, 오류 문구에 비밀값을 넣지 않는다', () => {
    const result = readConfig({ ...FULL, GMAIL_APP_PASSWORD: '', MAIL_TO: 'not-an-address', FIREBASE_SERVICE_ACCOUNT: '{"broken"' }, NOW);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(3);
    expect(result.errors.join('\n')).not.toContain('not-an-address');
    expect(readConfig({}, NOW)).toEqual({ ok: false, errors: expect.arrayContaining([expect.stringContaining('APP_BASE_URL')]) });

    const leaked = readConfig({ ...FULL, APP_BASE_URL: '' }, NOW);
    expect(leaked.ok).toBe(false);
    if (!leaked.ok) expect(leaked.errors.join('\n')).not.toContain(SECRET_PASSWORD);
  });

  it('DRY_RUN=true 면 메일 시크릿 없이도 된다 (내용만 출력)', () => {
    const result = readConfig({ FIREBASE_SERVICE_ACCOUNT: SERVICE_ACCOUNT, APP_BASE_URL: 'https://example.web.app', DRY_RUN: 'true' }, NOW);
    expect(result.ok && result.config.mail).toEqual({ kind: 'dryRun' });
  });

  it('에뮬레이터 연결은 서비스 계정 대신 프로젝트 ID가 필요하다', () => {
    const base = { APP_BASE_URL: 'http://localhost:5173', DRY_RUN: 'true', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' };
    const result = readConfig({ ...base, GCLOUD_PROJECT: 'demo-apt-bill' }, NOW);
    expect(result.ok && result.config.firestore).toEqual({ kind: 'emulator', projectId: 'demo-apt-bill' });
    expect(readConfig(base, NOW).ok).toBe(false);
  });
});

describe('설정 값 형식', () => {
  it('서비스 계정 키 JSON', () => {
    expect(parseServiceAccount(SERVICE_ACCOUNT)?.projectId).toBe('demo-project');
    expect(parseServiceAccount('not json')).toBeNull();
    expect(parseServiceAccount('[]')).toBeNull();
    expect(parseServiceAccount(JSON.stringify({ project_id: 'x', client_email: 'y' }))).toBeNull();
  });

  it('받는 사람 — 쉼표 구분, 빈칸 무시, 하나라도 틀리면 null', () => {
    expect(parseRecipients('a@x.com,b@y.co.kr')).toEqual(['a@x.com', 'b@y.co.kr']);
    expect(parseRecipients(' a@x.com , ,b@y.com ')).toEqual(['a@x.com', 'b@y.com']);
    expect(parseRecipients('a@x.com, nope')).toBeNull();
    expect(parseRecipients(' , ')).toBeNull();
  });

  it('사이트 주소 — http(s)만, 끝 / 제거', () => {
    expect(parseBaseUrl('https://example.web.app//')).toBe('https://example.web.app');
    expect(parseBaseUrl('ftp://example.com')).toBeNull();
    expect(parseBaseUrl('example.web.app')).toBeNull();
  });
});
