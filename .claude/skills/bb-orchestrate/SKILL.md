---
name: bb-orchestrate
description: 'Phase 2: 승인된 계획대로 BrickBell 코드를 작성한다 (FSD·DDD 레이어 순서 준수)'
when_to_use: '/bb-plan 계획이 승인된 뒤 구현할 때.'
argument-hint: <BB-번호> [db|api|web|ds|infra]
---

# Phase 2: Orchestrate

## 컨텍스트
!`grep -rlE "^status: in-progress" requirements/features --include=README.md 2>/dev/null || echo "(in-progress 없음)"`
!`git status --short 2>/dev/null | head -30`

대상: $ARGUMENTS — 스펙과 Phase 1 계획을 다시 읽고 시작한다. 계획이 승인되지 않았으면 멈춘다.
루트 `README.md` 와 맡은 레이어 파일을 읽는다. 레이어를 주면 그것만, 없으면 "나눠서 하기" 표 순서대로 한다.
시작할 때 루트 `status` 와 표의 그 레이어를 in-progress 로 바꾼다.

## 실행 규칙
1. **레이어 순서대로** 만든다(계획의 순서). 아래 레이어를 먼저 끝내고 위로 올라간다.
2. **스펙에 없는 것은 만들지 않는다.** 필요하면 멈추고 스펙 수정을 제안한다(in-progress 면 Changelog 초안 포함).
3. web
   - fragment 는 표시 컴포넌트 옆, 쿼리는 `views/*/api`, mutation 은 `features/*/api`. 작성 후 `pnpm relay`.
   - 시멘틱 토큰 클래스만. `web.md` Layout Explanation 의 px 를 그대로 Tailwind 로 옮긴다. 시안이 아니라 **스펙**이 기준이다.
   - 상태(로딩·빈 화면·에러·로그인 전)와 문구를 스펙 표 그대로.
4. api
   - domain 은 프레임워크 없이. 유스케이스에서만 `transaction.atomic()`. 외부 호출은 트랜잭션 밖, 후속 작업은 `on_commit`.
   - resolver 는 얇게, DataLoader 로 N+1 방지. 스키마가 바뀌면 `pnpm schema:pull`.
5. db
   - 마이그레이션은 의미 하나씩, `--name` 으로 이름. 스키마와 데이터 변경을 섞지 않는다. 인덱스는 Concurrently.
6. ds
   - cva 변형 + 스토리(필수 목록) + 상호작용 테스트를 함께.
7. 법: 사진·세일 제보·알림 화면이면 `legal.md` 문구를 원문 그대로 넣는다.
8. 테스트를 코드와 같이 쓴다(도메인·순수 함수·유스케이스·mutation 동시성).

## 보고 형식
```
✅ [레이어] 작업
   - 생성/수정: path
   - 메모: (결정한 것, 스펙과 다른 점)
```
끝나면 전체 요약과 "스펙과 달라진 점" 목록. 달라진 점이 있으면 Changelog 초안을 붙인다.
