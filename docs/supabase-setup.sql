-- ==========================================
-- FDE Discovery Web: Supabase Vector DB Setup
-- ==========================================
-- 아래 전체 코드를 복사하여 Supabase 대시보드의 [SQL Editor]에 붙여넣고 실행(Run)하세요.

-- 1. pgvector 익스텐션 활성화 (벡터 데이터 검색에 필수)
create extension if not exists vector;

-- 2. 분석된 유저의 회의록/문서 데이터를 저장할 테이블 생성
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,       -- 유저 간 데이터 격리 (User Isolation) 식별자
  project_id text not null,    -- 프로젝트(미팅) 고유 ID
  content text not null,       -- 실제 텍스트 내용 (조회 대상 본문)
  metadata jsonb,              -- 작성된 시각, 문서 타입(PRD, 스키마 등) 등 추가 정보
  embedding vector(1536),      -- OpenAI text-embedding-3-small 모델의 1536 차원 벡터
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. 빠른 유사도 검색(Vector Search)을 위한 HNSW 인덱스 생성
create index on documents using hnsw (embedding vector_cosine_ops);

-- 4. 저장된 벡터를 검색하여 가장 유사한 문서를 반환하는 RAG 전용 SQL 함수생성
create or replace function match_documents (
  query_embedding vector(1536), -- 질문을 변환한 벡터값
  match_threshold float,        -- 유사도 기준 (예: 0.7)
  match_count int,              -- 상위 몇 개를 가져올지 (예: 5개)
  p_user_id text                -- [핵심] 현재 로그인한 유저 ID 필터!
)
returns table (
  id uuid,
  user_id text,
  project_id text,
  content text,
  metadata jsonb,
  similarity float
)
language sql stable
as $$
  select
    documents.id,
    documents.user_id,
    documents.project_id,
    documents.content,
    documents.metadata,
    1 - (documents.embedding <=> query_embedding) as similarity
  from documents
  -- 🚨 여기서 본인의 데이터만 검색하도록 완벽하게 사용자 공간 격리(Isolate)
  where documents.user_id = p_user_id
    and 1 - (documents.embedding <=> query_embedding) > match_threshold
  order by documents.embedding <=> query_embedding
  limit match_count;
$$;
