# FDE Discovery Web-App Master Plan 🚀

## 1. 개요 (Overview)
**목표**: 기업 영업 미팅 현장에서 주고받은 오디오/텍스트를 실시간으로 입력받아 즉시 **PRD, 액션 아이템, 데이터베이스 스키마**로 변환하여 시연하는 B2B 구독형 SaaS. "FDE(Forward Deployed Engineer) 파이프라인"을 온라인 서비스 형태로 구현하여, 전통적인 개발 수주 방식(SI)의 타임라임을 파괴하고 계약 전환율(Conversion Rate)을 극대화한다.

---

## 2. 비즈니스 모델 & 타겟 전략 (PLG & Monetization)
본 서비스는 Product-Led Growth (제품 주도 성장) 전략을 채택하여 바텀업(Bottom-up) 형태의 도입을 유도한다.

- **핵심 타겟**: 회의록을 직접 정리해야 하는 실무자, 기획자, PM, 기술 영업 엔지니어/컨설턴트
- **수익화(Monetization) 모델**: Freemium 기반 크레딧(Pay-as-you-go) + 프로 요금제
  1. **Free / Starter (저단가 크레딧)**:
     - 회원가입 시 일정 크레딧 제공, 추가 크레딧 결제를 유도 (분석 1회당 X크레딧 차감).
     - 즉각적인 STT(Whisper) + LLM(Gemini) 분석, Markdown 결과 이메일 발송 등 핵심 가치 제공.
  2. **Pro / Team (월 고정 플랜)**:
     - Trello/Jira 등 서드파티 워크플로우 자동 동기화.
     - 지난 여러 회의록 데이터베이스를 바탕으로 RAG(검색 증강 생성) 기반 지식 연결 서비스 지원.
  3. **Enterprise (회사 단위 고액 계약)**:
     - 전용 보안 서버 인프라/커스텀 LLM 도입, 사내 데이터 보안 제약 완전 해결.

---

## 3. 핵심 시스템 아키텍처 및 보안 (Architecture & Security)

### 3.1. 보안 중심의 파일 핸들링
- **원본 음성 파기 원칙**: 업로드된 오디오 데이터는 메모리 단계에서 처리한 후 곧바로 `rm -rf` 형태를 띄어 서버에서 영구 삭제함으로써 기업 기밀 정보 유출(DLP) 방지.
- **문서화 저장 체계**: AI가 도출한 최종 마크다운(`.md`) 파일은 데이터베이스 또는 유저 클라우드/브라우저 스토리지에만 보관하고, 필요 시 가입한 이메일로 암호화 발송.

### 3.2. 반응형 Split 통합 UI/UX 
- **데스크톱 (Split Layout Layout)**:
  - `좌측 (LNB)`: 파일 입력(Dropzone), 분석 대기열, 오디오 제어 등 Input 요소 배치.
  - `우측 (Main)`: AI 분석 파이프라인 결과값(요약, PRD, 액션 아이템, 스키마표) 시각화 및 부가 기능(결과 다운로드, 외부 툴 버튼) 배치.
- **모바일 (Responsive)**: 디스플레이 제약을 고려해 좁은 화면에서는 자연스럽게 상/하(Stack) 구조로 개편.

---

## 4. 로드맵 & 마일스톤 (Phases)

- [x] **Phase 1: 기반 시스템 스캐폴딩**
  - Next.js (App Router), Vanilla CSS 다크모드/글래스모피즘 베이스 UI 적용
  - Dropzone UI 구축 (단수/다중 파일)
- [x] **Phase 2: AI 통합 파이프라인 (Backend)**
  - UUID 단위 프로젝트 생성 및 디렉토리 관리
  - 파일 분할(FFmpeg Chunking)을 통한 대용량 오디오(Whisper 25MB 리미트 우회) STT 구현
  - Gemini 1.5 Pro 프롬프트 연동을 통해 JSON 형태의 PRD/Schema 정형 데이터 출력
- [x] **Phase 3: SaaS형 Split UI & 비즈니스 Paywall**
  - 데스크톱/모바일 UI 분할 및 크레딧 표기(GNB)
  - Pro 계정용 Paywall 버튼 배치 (히스토리 지식 검색 / Trello 연동)
- [ ] **Phase 4: 이메일 엑스포트 기능 (Markdown 결과 발송)**
  - **목표**: 미팅 후 프론트엔드 버튼에서 클릭 한 번으로 도출된 전체 요약, PRD, 데이터 스키마를 이메일로 발송하여 업무 공유를 자동화한다.
  - **기술 스택**: Resend API (또는 Nodemailer) 구축.
  - **상세 플랜(TBD)**:
    1. `/api/email` Backend Route 생성.
    2. 프론트엔드의 `results` JSON 데이터를 받아 React-Email 템플릿(세련된 HTML)으로 변환 적용.
    3. 결과물을 원본 `.md` 포맷으로 변환하여 첨부 파일로 추가 전송 로직 구현.

- [ ] **Phase 5: Auth & Credit(수익화) 시스템 구축**
  - **목표**: B2B 고객 유입(PLG)을 위한 가입 유도와 종량제 크레딧 결제 시스템의 안정적 도입.
  - **기술 스택**: NextAuth(Auth.js) / Supabase Auth + Prisma (DB) + Toss Payments/Stripe.
  - **상세 플랜(TBD)**:
    1. Google/이메일 소셜 로그인 통합.
    2. `User DTO`: 가입 시 무료 **50 크레딧(⚡️) 자동 할당** 및 `isPro: boolean` 플래그 관리 DB 스키마 작성.
    3. `/api/analyze` (STT+LLM) 파이프라인 호출 전 크레딧 잔여량 조회/차감(10 크레딧) 미들웨어 적용.
    4. GNB 우측 상단 실시간 크레딧 반영 및 결제 Webhook 구성.

- [ ] **Phase 6: 개인화된 RAG 및 Pro 기능 고도화 (Enterprise Weapon)**
  - **목표**: 각 유저(회사/계정 아이디)별로 본인들의 과거 회의록 데이터만 격리하여(User-Isolated) 검색하고 참조할 수 있는 RAG(Retrieval-Augmented Generation) 시스템 구축.
  - **기술 스택**: Vector DB (Supabase pgvector 또는 Pinecone) + OpenAI/Gemini Embeddings.
  - **상세 플랜(TBD)**:
    1. 미팅 분석이 끝난 직후, 생성된 요약/PRD 텍스트를 임베딩(Vector) 데이터로 변환.
    2. Vector DB 저장 시 반드시 `userId` 또는 `tenantId` 메타데이터를 포함하여 데이터 격리 보장.
    3. 동일한 유저가 새로운 회의를 진행할 때, "이전 회의 데이터와 비교 및 참조" 프롬프트 체인(Langchain 연동) 실행.
    4. Atlassian(Jira) & Trello Oauth API 인증으로 Action Item 자동 생성/할당 (추후 진행).

---

## 의사결정 로그 (Decision Log)
1. **[2026-03-04]**: SI 수주 방식 탈피 및 FDE 전략 도입 결정. 빠른 프로토타이핑을 위해 Trello/Next.js 스택 선정.
2. **[2026-03-05]**: STT 로직에 OpenAI Whisper 적용. LLM 파이프라인은 Gemini 1.5 Pro 결정.
3. **[2026-03-05]**: 비즈니스 타겟 상 PLG & 저단가 크레딧 모델 도입. 보안 이슈 대비 음성 파일 즉각 파기 원칙 수립 완료.
4. **[2026-03-05]**: Phase 4(이메일), 5(결제) 보류 및 **유저별 RAG(검색 증강 생성) 파이프라인 아키텍처**를 최우선 순위로 격상하여 고도화된 개인화 서비스 준비.
