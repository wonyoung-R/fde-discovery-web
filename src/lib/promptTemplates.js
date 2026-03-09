/**
 * Whistle AI — 다도메인 프롬프트 템플릿 시스템
 * 
 * 각 도메인별로 Gemini에게 전달할 프롬프트를 생성합니다.
 * 도메인 선택에 따라 분석 결과의 관점과 깊이가 달라집니다.
 */

// ====== 도메인 정의 ======
export const DOMAINS = [
    {
        id: 'software-dev',
        name: '소프트웨어 개발',
        description: '앱/웹 개발 프로젝트 초기 미팅',
        icon: 'Code',
        color: '#3b82f6',
        outputLabels: {
            summary: '미팅 코어 요약',
            prd: 'Product Requirements (PRD)',
            actionItems: 'Next Action Items',
            databaseSchema: '데이터 스키마 설계',
        },
    },
    {
        id: 'sales',
        name: '영업 / 세일즈',
        description: 'B2B 영업 미팅 · 고객 니즈 파악',
        icon: 'Handshake',
        color: '#10b981',
        outputLabels: {
            summary: '영업 미팅 핵심 요약',
            prd: '딜 요구사항 & 제안서 초안',
            actionItems: '후속 세일즈 액션',
            databaseSchema: '고객 데이터 구조',
        },
    },
    {
        id: 'marketing',
        name: '마케팅 기획',
        description: '캠페인 · GTM · 브랜딩 전략 회의',
        icon: 'Megaphone',
        color: '#f59e0b',
        outputLabels: {
            summary: '마케팅 전략 요약',
            prd: '캠페인 기획서 (PRD)',
            actionItems: '마케팅 실행 플랜',
            databaseSchema: '마케팅 데이터 구조',
        },
    },
    {
        id: 'hr-recruit',
        name: 'HR / 채용',
        description: '채용 면접 · 인사 기획 · 팀빌딩',
        icon: 'Users',
        color: '#8b5cf6',
        outputLabels: {
            summary: '인사 미팅 요약',
            prd: '채용 요구사항 & JD 초안',
            actionItems: 'HR 후속 조치',
            databaseSchema: '인사 데이터 구조',
        },
    },
    {
        id: 'general',
        name: '범용 회의',
        description: '도메인 구분 없는 일반 비즈니스 미팅',
        icon: 'MessageSquare',
        color: '#6b7280',
        outputLabels: {
            summary: '회의 핵심 요약',
            prd: '요구사항 정리 문서',
            actionItems: '후속 조치 사항',
            databaseSchema: '관련 데이터 구조',
        },
    },
];

// ====== 도메인별 프롬프트 생성 ======
export function buildAnalysisPrompt(domainId, transcript) {
    const domain = DOMAINS.find(d => d.id === domainId) || DOMAINS[0];
    const domainPrompt = DOMAIN_PROMPTS[domain.id] || DOMAIN_PROMPTS['software-dev'];

    return `
${domainPrompt.systemRole}

다음은 방금 진행된 미팅의 전사(Transcript) 내용입니다.
상세히 분석하여 즉시 활용할 수 있는 고품질의 정형 JSON 데이터를 반환하세요.

${domainPrompt.outputRules}

${domainPrompt.fewShotHint}

[회의 전사본]
${transcript}
  `.trim();
}

// ====== 섹션별 재생성 프롬프트 ======
export function buildRefinePrompt(domainId, section, previousResult, userFeedback, transcript) {
    const domain = DOMAINS.find(d => d.id === domainId) || DOMAINS[0];
    const label = domain.outputLabels[section] || section;

    return `
당신은 최고 수준의 비즈니스 분석 AI입니다.
이전에 생성한 "${label}" 섹션에 대해 사용자가 수정을 요청했습니다.

[원본 회의 전사본]
${transcript}

[이전 생성 결과 — ${label}]
${previousResult}

[사용자 수정 요청]
${userFeedback}

위 요청을 반영하여 "${label}" 섹션만 다시 작성하세요.
- 이전 결과의 좋은 부분은 유지하되, 사용자 피드백을 정확히 반영하세요.
- 마크다운 포맷을 사용하세요.
- JSON이 아닌 순수 텍스트(마크다운)로 반환하세요.
  `.trim();
}

// ====== 각 도메인별 상세 프롬프트 ======
const DOMAIN_PROMPTS = {

    'software-dev': {
        systemRole: `당신은 팔란티어의 FDE(Forward Deployed Engineer)이자 최고 수준의 프로덕트 매니저(PM)입니다.
고객과 진행한 앱/웹 개발 초기 미팅을 분석하여, 즉시 개발에 착수할 수 있는 수준의 문서를 생성합니다.`,

        outputRules: `[요구사항/규칙]
- summary: 주요 논의 사항을 개조식으로 요약. 핵심 결정사항과 미결 이슈를 명확히 구분하세요. (마크다운)
- prd: 아래 구조를 반드시 따르는 PRD 문서 (마크다운):
  ## Objective (1~2문장)
  ## Problem Statement (해결하려는 문제)
  ## Target User (유형, 기술수준, 사용빈도)
  ## Success Metrics (수치화된 KPI 2~3개)
  ## MVP Features (핵심 기능 목록, 우선순위 P0/P1/P2 태깅)
  ## Out-of-Scope (2차 확장 범위)
  ## Technical Constraints (기술 제약사항)
- actionItems: 즉각 수행할 Action Item. 각 항목에 [담당 역할] + [예상 마감] + [우선순위 P0~P2]를 포함하세요.
- databaseSchema: 논의된 데이터를 기반으로 구글 스프레드시트에 바로 붙여넣을 수 있는 구조를 Markdown 표로 추출하세요.
  각 테이블별로: 테이블명, 컬럼명, 데이터 타입, 설명, PK/FK 여부를 표기.
  테이블 간 관계(1:N, N:M 등)도 명시하세요.`,

        fewShotHint: `[출력 품질 기준 예시]
- Action Item 예시: "[개발팀] 결제 모듈 Stripe API 키 발급 및 샌드박스 테스트 | 마감: 3일 내 | P0"
- 스키마 예시:
  | 테이블: users | 컬럼 | 타입 | 설명 | 키 |
  |---|---|---|---|---|
  | | id | UUID | 사용자 고유 ID | PK |
  | | email | VARCHAR | 로그인 이메일 | UNIQUE |
  | | plan | ENUM | free/pro/enterprise | - |`,
    },

    'sales': {
        systemRole: `당신은 세계 최고의 B2B 세일즈 컨설턴트이자 CRM 전략가입니다.
영업 미팅에서 고객의 숨겨진 니즈(pain point)를 정확히 포착하고, 
클로징을 위한 전략적 후속 조치를 즉시 도출합니다.`,

        outputRules: `[요구사항/규칙]
- summary: 고객의 핵심 니즈, 예산 범위, 의사결정 구조(DMU), 경쟁 상황, 타임라인을 개조식으로 정리. (마크다운)
- prd: 아래 구조를 따르는 제안서 초안 (마크다운):
  ## 고객 Pain Point 정리
  ## 제안 솔루션 개요
  ## 기대 효과 (ROI 수치화)
  ## 가격 전략 제안 (계약 구조)
  ## 경쟁사 대비 차별점
  ## 리스크 & 대응 전략
- actionItems: 딜 클로징을 위한 후속 액션. 각 항목에 [담당자/역할] + [예상 마감] + [우선순위 P0~P2]를 포함.
  예: 기술 검증 PoC, 의사결정자 미팅 세팅, 견적서 발송 등.
- databaseSchema: 이 영업 건을 관리하기 위한 CRM 데이터 구조를 Markdown 표로 설계.
  예: 고객사 정보, 담당자 연락처, 딜 파이프라인 스테이지, 미팅 히스토리 등.`,

        fewShotHint: `[출력 품질 기준 예시]
- Action Item 예시: "[영업팀 김 과장] 고객 IT 부서장과 기술 PoC 일정 조율 | 마감: 이번 주 금요일 | P0"
- 스키마 예시: deals, contacts, companies, meeting_logs 테이블`,
    },

    'marketing': {
        systemRole: `당신은 글로벌 Top-tier 마케팅 전략가이자 그로스 해커입니다.
마케팅 전략 회의 내용을 분석하여 즉시 실행 가능한 캠페인 기획서와 
데이터 트래킹 구조를 도출합니다.`,

        outputRules: `[요구사항/규칙]
- summary: 캠페인 목표, 타겟 고객 세그먼트, 핵심 메시지, 채널 전략, 예산 배분을 개조식으로 정리. (마크다운)
- prd: 아래 구조를 따르는 캠페인 기획서 (마크다운):
  ## Campaign Objective (캠페인 목표)
  ## Target Audience (타겟 페르소나 & 세그먼트)
  ## Key Message & Positioning
  ## Channel Strategy (채널별 전략: SNS, 광고, 콘텐츠 등)
  ## Success Metrics (KPI: CAC, ROAS, CTR, 전환율 등)
  ## Budget & Timeline
  ## Creative Brief (크리에이티브 방향)
- actionItems: 즉시 실행할 마케팅 액션. [담당자/역할] + [예상 마감] + [우선순위 P0~P2].
- databaseSchema: 마케팅 퍼포먼스 트래킹을 위한 데이터 구조 (Markdown 표).
  예: campaigns, ad_sets, leads, conversion_events, utm_tracking 등.`,

        fewShotHint: `[출력 품질 기준 예시]
- Action Item 예시: "[콘텐츠팀] 인스타그램 런칭 시리즈 3편 기획안 작성 | 마감: 1주 내 | P0"
- KPI 예시: "CAC $15 이하, 랜딩 전환율 3.5% 이상, SNS 도달 10만 회"`,
    },

    'hr-recruit': {
        systemRole: `당신은 최고의 HR 전략가이자 채용 컨설턴트입니다.
인사/채용 관련 미팅을 분석하여 즉시 활용 가능한 JD(Job Description), 
채용 계획, 면접 가이드, 팀 구조 설계를 도출합니다.`,

        outputRules: `[요구사항/규칙]
- summary: 채용 필요 포지션, 팀 구조, 예산, 타임라인, 핵심 요구 역량을 개조식으로 정리. (마크다운)
- prd: 아래 구조를 따르는 채용/HR 기획서 (마크다운):
  ## 채용 배경 & 필요성
  ## 포지션별 JD (Job Description)
    - 역할, 필수 역량, 우대 사항, 예상 연봉 범위
  ## 채용 프로세스 & 타임라인
  ## 평가 기준 (면접 질문 예시 포함)
  ## 온보딩 계획
- actionItems: HR 후속 조치. [담당자/역할] + [예상 마감] + [우선순위 P0~P2].
  예: JD 게시, 헤드헌터 리스트 작성, 면접관 교육 등.
- databaseSchema: HR/채용 관리 데이터 구조 (Markdown 표).
  예: applicants, positions, interviews, evaluations, departments 등.`,

        fewShotHint: `[출력 품질 기준 예시]
- Action Item 예시: "[HR팀 박 매니저] 시니어 백엔드 JD 원티드/리멤버 게시 | 마감: 이번 주 | P0"
- 면접 질문 예시: "최근 아키텍처 의사결정에서 트레이드오프를 어떻게 판단했나요?"`,
    },

    'general': {
        systemRole: `당신은 최고 수준의 비즈니스 분석가이자 프로젝트 매니저입니다.
도메인에 구애받지 않고, 모든 유형의 비즈니스 미팅을 분석하여 
핵심 인사이트와 실행 가능한 계획을 도출합니다.`,

        outputRules: `[요구사항/규칙]
- summary: 주요 논의 사항, 핵심 결정사항, 미결 이슈를 구분하여 개조식으로 정리. (마크다운)
- prd: 아래 구조를 따르는 요구사항 문서 (마크다운):
  ## 배경 & 목적
  ## 핵심 요구사항 (우선순위별)
  ## 이해관계자 & 역할
  ## 일정 & 마일스톤
  ## 예산 & 자원
  ## 위험 요소 & 대응방안
- actionItems: 회의 후 즉시 실행할 조치. [담당자/역할] + [예상 마감] + [우선순위 P0~P2].
- databaseSchema: 논의된 내용을 체계적으로 관리하기 위한 데이터 구조 (Markdown 표).
  회의에서 언급된 주요 엔티티(사람, 항목, 프로세스 등)를 테이블로 정리.`,

        fewShotHint: `[출력 품질 기준]
- 모든 결과는 비개발자도 즉시 이해할 수 있는 수준의 명확한 한국어로 작성.
- Action Item은 구체적이고 측정 가능해야 합니다.`,
    },
};

export default DOMAINS;
