# 매일 납부 메일 · 납부 확인 페이지 운영 안내

> 최종 수정: 2026-11-29

매일 **한국 시간 21:00**에 그날 납부한 세대 목록을 관리자 2명에게 메일로 보낸다. 메일의 링크를 누르면 휴대폰에서 **납부 확인 페이지**(`/m/payments?date=YYYY-MM-DD`)가 열리고, 관리자는 그 자리에서 [납부 확인]/[확인 취소]를 누를 수 있다.

Firebase Spark(무료) 요금제는 Cloud Functions를 쓸 수 없어서, 메일은 **GitHub Actions**가 보낸다.

| 무엇 | 어디 |
|---|---|
| 예약 실행 | `.github/workflows/daily-payments.yml` — cron `0 12 * * *` (UTC 12:00 = 한국 21:00) + 수동 실행 |
| 메일 스크립트 | `scripts/daily-payments/` — `npm run daily-payments` |
| 납부 확인 페이지 | `src/features/mobile/` — 웹앱 메뉴에는 없고 메일 링크로만 들어온다 |
| 보안 규칙 | `firestore.rules` 맨 아래 `/{path=**}/payments/{unitId}` 읽기 규칙 (관리자·관리소장만) |
| 인덱스 | `firestore.indexes.json` — `payments.paidDate` 컬렉션 그룹 인덱스 |

---

## 1. 처음 한 번 준비 (오너가 직접)

순서대로 한다. 키·비밀번호는 **절대 저장소에 넣지 않는다.** 모두 GitHub Secrets에만 넣는다.

### 1-1. 서비스 계정 키 발급 (`FIREBASE_SERVICE_ACCOUNT`)

메일 스크립트는 Firestore를 **읽기만** 한다. 권한이 작은 계정을 새로 만드는 방법을 권한다.

**권장: 읽기 전용 서비스 계정 새로 만들기**

1. [Google Cloud 콘솔](https://console.cloud.google.com/) → 프로젝트 `api-bill-3db2f` 선택
2. **IAM 및 관리자 → 서비스 계정 → 서비스 계정 만들기**
   - 이름: `daily-payments-mail` (아무 이름이나 가능)
   - 역할: **Cloud Datastore 뷰어** (`roles/datastore.viewer`) 하나만
3. 만든 계정 → **키 → 키 추가 → 새 키 만들기 → JSON** → 파일이 내려받아진다

**간단한 방법(권한이 큼): Firebase 기본 관리자 계정**

1. [Firebase 콘솔](https://console.firebase.google.com/) → 프로젝트 설정(톱니바퀴) → **서비스 계정**
2. **새 비공개 키 생성** → JSON 파일이 내려받아진다
3. 이 키는 프로젝트 전체를 고칠 수 있는 권한이라, 새어 나가면 위험이 크다.

내려받은 JSON 파일은 다음 단계(1-3)에서 **내용 전체를 복사해 Secret에 붙여 넣은 뒤 바로 지운다.** 저장소 폴더 안에 두지 않는다. (`.gitignore`가 `*-firebase-adminsdk-*.json`, `*service-account*.json`, `*serviceAccount*.json`을 막고 있지만, 그래도 두지 않는다.)

### 1-2. Gmail 앱 비밀번호 (`GMAIL_USER`, `GMAIL_APP_PASSWORD`)

보내는 Gmail 계정 하나를 정한다(관리자 중 한 명의 계정이나 관리비 전용 계정).

1. 그 Google 계정의 **2단계 인증**을 켠다 (앱 비밀번호는 2단계 인증이 켜져 있어야 만들 수 있다)
2. <https://myaccount.google.com/apppasswords> → 앱 이름(예: `관리비 메일`) 입력 → **만들기**
3. 나오는 **16자리**가 앱 비밀번호다. 다시 볼 수 없으니 바로 1-3에 넣는다.

- `GMAIL_USER` = 그 Gmail 주소
- `GMAIL_APP_PASSWORD` = 16자리 (띄어쓰기는 있어도 없어도 된다)

### 1-3. GitHub Secrets · Variables 등록

GitHub 저장소 → **Settings → Secrets and variables → Actions**

**Secrets** 탭 → New repository secret

| 이름 | 값 |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | 1-1에서 받은 JSON 파일 **내용 전체** (`{`부터 `}`까지) |
| `GMAIL_USER` | 보내는 Gmail 주소 |
| `GMAIL_APP_PASSWORD` | 1-2의 16자리 앱 비밀번호 |
| `MAIL_TO` | 받는 관리자 2명 주소, **쉼표로 구분** (예: `a@example.com,b@example.com`) |

**Variables** 탭 → New repository variable

| 이름 | 값 |
|---|---|
| `APP_BASE_URL` | 웹앱 주소 (예: `https://api-bill-3db2f.web.app`) — 끝에 `/`는 있어도 된다 |

### 1-4. 보안 규칙 · 인덱스 · 웹앱 배포

```bash
npm run build
firebase deploy --only firestore:rules,firestore:indexes,hosting
```

- **인덱스**: 배포 후 Firebase가 `payments.paidDate` 컬렉션 그룹 인덱스를 만드는 데 몇 분 걸릴 수 있다. 만들어지는 동안에는 납부 확인 페이지와 메일 스크립트가 "인덱스가 필요하다"는 오류(FAILED_PRECONDITION)를 낸다. Firebase 콘솔 → Firestore → **색인 → 단일 필드 → 예외**에서 `payments` / `paidDate`의 "컬렉션 그룹" 범위가 "사용 설정됨"이면 끝난 것이다.
- 배포 중 "파일에 없는 인덱스를 지울까요?"라고 물으면 **아니요(N)**를 고른다.
- **보안 규칙**: 바뀐 것은 맨 아래 컬렉션 그룹 **읽기** 규칙 하나다. 쓰기 규칙(관리소장은 확인 불가, 결산된 달은 아무도 수정 불가)은 그대로다.

### 1-5. main에 합치기

예약 실행(schedule)은 **기본 브랜치(main)에 워크플로 파일이 있어야** 돈다. 작업 브랜치를 main에 합친 뒤부터 매일 21:00에 실행된다.

---

## 2. 수동 실행

GitHub 저장소 → **Actions → 매일 납부 메일 → Run workflow**

- `보낼 날짜` 칸을 비우면 **오늘(한국 시간)**, 날짜를 넣으면 그날 납부 메일을 보낸다 (예: `2026-11-28`).
- 날짜는 `YYYY-MM-DD` 형식, 달력에 있는 날짜만 된다. 틀리면 메일 없이 실패(빨간 X)로 끝난다.
- 실행 기록(로그)은 같은 화면에서 볼 수 있다. 받는 사람 주소와 비밀값은 로그에 남지 않는다.

## 3. 동작 규칙

- **그날 납부한 세대** = 납부일(`paidDate`)이 그날인 납부 문서. 여러 달에 걸칠 수 있다(지난달분을 늦게 낸 세대 포함).
- **완납만** 나온다. 납부일은 청구액만큼 다 냈을 때만 남고 일부 납부는 금액만 기록하므로(REQUIREMENTS G-14), 일부 납부 세대는 목록에 없다.
- **0건이면 메일을 보내지 않는다.** 실행은 성공(초록 체크)으로 끝나고 로그에 "납부 0건 — 메일을 보내지 않습니다."가 남는다.
- **메일 제목**: `[서소문 아파트] 2026년 11월 29일 (일) 납부 3건`
- **메일 본문**: 날짜, 건수, 납부액 합계, 세대 목록(동·호, 몇 월분, 납부액, 확인 여부), 납부 확인 페이지 링크 `${APP_BASE_URL}/m/payments?date=YYYY-MM-DD`
- **"오늘"**은 실행 시각을 한국 시간으로 바꿔 정한다(서버는 UTC). 21:00 이후에 들어온 납부는 그날 메일에 없고, 필요하면 수동 실행으로 다시 보낸다.
- **납부 확인 페이지**: 관리자만 [납부 확인]/[확인 취소]가 보이고 관리소장은 보기만 한다. 결산된 달은 버튼이 비활성이고 "결산된 달"로 표시된다. 청구액과 납부액이 다르면 빨간 경고가 뜬다.

## 4. 로컬에서 미리 보기 (메일을 보내지 않음)

에뮬레이터 자료로 메일 내용을 화면에 출력만 한다. 실제 Firestore·Gmail은 쓰지 않는다.

```bash
# 터미널 1
npx firebase emulators:start --only auth,firestore --project demo-apt-bill

# 터미널 2 — 에뮬레이터에 시험 자료를 넣은 뒤
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 GCLOUD_PROJECT=demo-apt-bill \
DRY_RUN=true APP_BASE_URL=http://localhost:5173 TARGET_DATE=2026-11-29 \
npm run daily-payments
```

| 환경변수 | 뜻 |
|---|---|
| `DRY_RUN=true` | 메일을 보내지 않고 제목·본문만 출력 (Gmail 시크릿 불필요) |
| `FIRESTORE_EMULATOR_HOST` | 에뮬레이터 주소 — 있으면 서비스 계정 키 없이 에뮬레이터에 붙는다 |
| `GCLOUD_PROJECT` | 에뮬레이터 프로젝트 ID (`demo-apt-bill`) |
| `TARGET_DATE` | 날짜 (비우면 오늘, 한국 시간) |

## 5. 문제가 생겼을 때

| 증상 (Actions 로그) | 원인 · 할 일 |
|---|---|
| `설정 오류: ○○가 비어 있습니다.` | 1-3의 Secret/Variable 이름·값 확인. 빠진 것이 여러 개면 한 번에 모두 나온다. |
| `FIREBASE_SERVICE_ACCOUNT가 서비스 계정 키 JSON 형식이 아닙니다` | JSON 파일 내용 전체를 그대로 붙여 넣었는지 확인 (앞뒤 `{ }` 포함) |
| `FAILED_PRECONDITION` / `index` | 1-4 인덱스가 아직 만들어지는 중이거나 배포되지 않음 |
| `PERMISSION_DENIED` | 서비스 계정 역할 확인 (Cloud Datastore 뷰어 이상) |
| `Invalid login` / `535` | Gmail 앱 비밀번호가 틀렸거나 2단계 인증이 꺼짐 → 1-2 다시 |
| 21:00에 실행되지 않음 | 워크플로가 main에 있는지 확인(1-5). GitHub 예약 실행은 몇 분~수십 분 늦을 수 있다. 공개 저장소는 60일 동안 활동이 없으면 예약 실행이 멈추므로 Actions 화면에서 다시 켠다. |
| 메일이 안 옴, 로그는 성공 | 받은편지함의 스팸함 확인. 로그에 "납부 0건"이면 그날 완납이 없던 것 |

키가 새어 나갔다고 의심되면: Google Cloud 콘솔에서 그 서비스 계정 키를 **삭제**하고 새 키로 1-1·1-3을 다시 한다. Gmail 앱 비밀번호도 같은 화면에서 지우고 새로 만든다.
