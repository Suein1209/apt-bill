import type { UserRole } from '../types/bill.ts';

/** Firestore 오류 코드 → 사용자 안내 (Design §6.1) */
export const FIRESTORE_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  'permission-denied': '이 달은 수정할 수 없습니다.',
  unavailable: '인터넷 연결을 확인해 주세요. 입력한 내용은 임시로 보관됩니다.',
  aborted: '다른 사람이 먼저 고쳤습니다. 화면을 새 내용으로 바꿨습니다.',
  'deadline-exceeded': '응답이 늦어지고 있습니다. 잠시 후 다시 시도해 주세요.',
  unauthenticated: '로그인이 풀렸습니다. 다시 로그인해 주세요.',
};

export const FIRESTORE_FALLBACK_MESSAGE = '저장소와 통신하지 못했습니다. 잠시 후 다시 시도해 주세요.';
export const INVALID_DATA_MESSAGE = '저장된 데이터 형식이 올바르지 않습니다. 관리자에게 문의해 주세요.';

export const UNREGISTERED_TITLE = '등록되지 않은 계정입니다';
export const UNREGISTERED_MESSAGE = '이 계정은 관리비 프로그램을 쓸 수 있도록 등록되지 않았습니다. 관리자에게 문의해 주세요.';
export const PROFILE_LOAD_FAILED_TITLE = '계정 정보를 불러오지 못했습니다';

export const ROLE_LABELS: Readonly<Record<UserRole, string>> = {
  admin: '관리자',
  manager: '관리소장',
};

export const INVALID_AMOUNT_MESSAGE = '0원 이상 1억 원 이하의 숫자로 입력해 주세요.';
export const READ_ONLY_CLOSED_MESSAGE = '결산이 끝난 달입니다. 수정하려면 관리자가 결산을 취소해야 합니다.';
export const READ_ONLY_MANAGER_MESSAGE = '지난 달은 볼 수만 있습니다. 수정은 관리자에게 요청해 주세요.';
export const MASTER_MISSING_MESSAGE = '세대 목록이 아직 준비되지 않았습니다. 관리자가 먼저 로그인해야 합니다.';
export const FIRST_MONTH_MANAGER_MESSAGE = '아직 시작된 달이 없습니다. 관리자가 첫 달을 시작해야 입력할 수 있습니다.';
export const INVALID_USAGE_MESSAGE = '사용량은 0 이상 숫자로, 소수는 첫째 자리까지 입력해 주세요.';
export const INVALID_DATE_MESSAGE = '날짜는 2026-11-14 처럼 입력해 주세요.';
export const SAVE_FAILED_PREFIX = '저장하지 못했습니다';

/** 납부 확인된 세대의 수도 수정 시도 (G-18) */
export const CONFIRMED_LOCKED_MESSAGE = '납부 확인된 세대는 수도 사용량·요금을 고칠 수 없습니다.';

/* 납부 확인 페이지 (/m/payments, 메일 링크 전용) */
export const MOBILE_PAYMENTS_TITLE = '납부 확인';
export const DATE_PARAM_ERROR_TITLE = '날짜가 올바르지 않습니다';
export const DATE_PARAM_MISSING_MESSAGE = '주소에 날짜가 없습니다. 메일에 있는 링크를 다시 눌러 주세요.';
export const DATE_PARAM_INVALID_MESSAGE = '주소의 날짜를 알아볼 수 없습니다. 메일에 있는 링크를 다시 눌러 주세요.';
export const DATE_PARAM_EXAMPLE = '날짜는 2026-11-29 처럼 연-월-일로 적습니다.';
export const NO_DAILY_PAYMENTS_MESSAGE = '이 날 납부한 세대가 없습니다.';
export const CLOSED_MONTH_LABEL = '결산된 달';
export const CLOSED_MONTH_LOCKED_MESSAGE = '결산된 달이라 확인·취소할 수 없습니다.';
export const NOT_FULLY_PAID_MESSAGE = '청구액만큼 내지 않아 확인할 수 없습니다.';
export const MONTH_MISSING_MESSAGE = '이 달 자료가 없어 청구액을 계산할 수 없습니다.';
export const UNIT_MISSING_MESSAGE = '세대 목록에 없는 세대입니다.';
