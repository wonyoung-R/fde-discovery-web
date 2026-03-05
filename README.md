# FDE Discovery Web-App

## Objective
영업/컨설팅 미팅 직후, 비정형 회의 음성/텍스트 데이터를 즉각 분석하여 "작동하는 형태의 기획 및 데이터 스키마 명세"를 웹 화면으로 시각화함으로써, 고객의 신뢰를 단번에 얻고 B2B 계약의 클로징 타임을 극단적으로 단축한다.

## Background
- **비즈니스 임팩트**: 기존의 "며칠 뒤 기획서 보내드릴게요"라는 관행을 깨고, 현장에서 "지금 말씀하신 내용이 이 구조가 맞으신가요?"라고 즉시 합의를 이끌어내어 계약 성사율(Conversion Rate)을 극대화.
- **사용자 통증**: 미팅 내용을 다시 듣고 PRD, Jira Action Item, DB 스키마로 번역하는 단순 반복 작업 및 딜레이 제거.
- **시급성**: 다음 클라이언트 미팅부터 시연 무기로 사용.

## Target User
- **주 사용자**: B2B 소프트웨어 세일즈 담당자, PM, 컨설턴트 
- **접근 환경**: 아이패드 프로, 노트북 브라우저 환경 (세련되고 마법 같은 UI/UX 필수)

## Scope

### In-scope (MVP - 1차 필수 범위)
1. **Dropzone UI**: 음성 파일(.mp3, .m4a) 또는 회의 텍스트 스크립트를 드래그 앤 드롭으로 업로드하는 세련된 진입 화면.
2. **AI 데이터 파이프라인 연동**:
   - STT(Speech-to-Text) API 호출 및 텍스트화
   - LLM(Gemini)을 통한 텍스트 맥락 분석 및 스키마/PRD 추출 로직
3. **Magic Result Dashboard (결과 시각화 화면)**:
   - 탭 1: 요약된 미팅 노트 (핵심 문장)
   - 탭 2: 즉석 PRD 문서 & Action Items (마크다운)
   - 탭 3: 추출된 DB 스키마 
4. **Export / Action 기능**: 결과를 클립보드에 복사.

### Out-of-scope (2차 확장)
- STT 실시간 웹소켓(WebSocket) 스트리밍 분석.
- Trello / Jira / Slack 웹훅 자동 연동. 
- '승인' 클릭 시 실제 코드가 작성되어 배포되는 완전 자동화 서버 구성.

## 기술 스택
- **Front-end / Back-end**: Next.js (App Router)
- **Styling**: Vanilla CSS 글로벌 디자인 변수 사용
- **AI/LLM**: Gemini API + OpenAI Whisper (필요시)
