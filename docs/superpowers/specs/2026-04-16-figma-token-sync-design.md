# Design Spec: Figma Token Sync + Monorepo Design System

**Date:** 2026-04-16  
**Branch:** minji0214/figma-token-sync

---

## Overview

hong-kong 디자인 시스템을 완전히 재구축한다. 기존 코드는 제거하고 아래 아키텍처로 새로 시작한다.

**목표:**
- side/krakow(sipe-design-system)와 동일한 모노레포 구조
- Figma Token Studio → tokens-figma repo → GitHub Actions → Style Dictionary → CSS variables 자동 파이프라인
- Radix UI 기반 컴포넌트, npm 패키지로 배포
- Tailwind v4 + CSS variables 스타일링
- side와 동일한 테스트 아키텍처

---

## 1. 디렉토리 구조

```
hong-kong/
├── apps/
│   └── storybook/               # Storybook 앱 (컴포넌트 showcase)
│       ├── .storybook/
│       ├── stories/
│       └── package.json
├── packages/
│   ├── tokens/                  # Style Dictionary 변환 결과물
│   │   ├── src/
│   │   │   └── globals.css      # @theme CSS variables (자동 생성, 직접 수정 금지)
│   │   └── package.json         # @hk/tokens
│   ├── utils/                   # cn utility 등 공통 유틸
│   │   ├── src/
│   │   │   └── index.ts
│   │   └── package.json         # @hk/utils
│   ├── button/
│   │   ├── src/
│   │   │   ├── Button.tsx
│   │   │   ├── Button.stories.tsx
│   │   │   ├── Button.test.tsx
│   │   │   └── index.ts
│   │   ├── package.json         # @hk/button
│   │   ├── tsup.config.ts
│   │   └── vitest.config.ts
│   └── ...                      # 추가 컴포넌트 패키지
├── scripts/
│   └── transform-tokens.ts      # tokens.json → globals.css 변환 (Style Dictionary)
├── .github/
│   └── workflows/
│       ├── sync-tokens.yml      # 토큰 자동 sync 파이프라인
│       └── chromatic.yml
├── pnpm-workspace.yaml
├── package.json                 # 루트 (private: true)
├── biome.json                   # lint/format
├── tsconfig.json
└── vitest.workspace.ts
```

---

## 2. 토큰 파이프라인

### 흐름

```
Figma (Token Studio 플러그인)
        │
        │ GitHub Sync (무료 플랜)
        ↓
minji0214/tokens-figma repo
  └── tokens.json  ← push
        │
        │ repository_dispatch 이벤트 (cross-repo webhook)
        ↓
hong-kong repo
  .github/workflows/sync-tokens.yml
        │
        │ scripts/transform-tokens.ts 실행
        │ (Style Dictionary)
        ↓
packages/tokens/src/globals.css 업데이트
        │
        │ PR 자동 생성
        ↓
"chore: sync tokens from figma" PR
```

### tokens.json → globals.css 변환 예시

**Input (tokens-figma/tokens.json):**
```json
{
  "core": {
    "colors": {
      "gray": { "100": { "$value": "#f7fafc" } }
    },
    "spacing": {
      "xs": { "$value": "4" },
      "sm": { "$value": "8" }
    },
    "borderRadius": {
      "sm": { "$value": "4" },
      "lg": { "$value": "8" }
    }
  },
  "light": {
    "fg": {
      "default": { "$value": "{colors.black}" }
    }
  }
}
```

**Output (packages/tokens/src/globals.css):**
```css
/* AUTO-GENERATED — DO NOT EDIT MANUALLY */
/* Last synced: 2026-04-16T00:00:00Z */

@theme {
  /* Colors */
  --color-gray-100: #f7fafc;

  /* Spacing */
  --spacing-xs: 4px;
  --spacing-sm: 8px;

  /* Border Radius */
  --radius-sm: 4px;
  --radius-lg: 8px;

  /* Semantic (light) */
  --fg-default: #000000;
}
```

### GitHub Actions: sync-tokens.yml

```yaml
name: Sync Figma Tokens
on:
  repository_dispatch:
    types: [tokens-updated]

jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - run: pnpm install
      - name: Fetch latest tokens.json
        run: |
          curl -o tokens.json \
            https://raw.githubusercontent.com/minji0214/tokens-figma/main/tokens.json
      - name: Transform tokens
        run: pnpm tsx scripts/transform-tokens.ts
      - name: Create PR
        uses: peter-evans/create-pull-request@v6
        with:
          title: "chore: sync tokens from figma"
          branch: chore/sync-tokens
          commit-message: "chore: sync tokens from figma"
```

### tokens-figma repo 트리거 설정

`tokens-figma` repo의 GitHub Actions에서 push 시 hong-kong으로 dispatch:
```yaml
- name: Trigger hong-kong token sync
  uses: peter-evans/repository-dispatch@v3
  with:
    token: ${{ secrets.HONG_KONG_PAT }}
    repository: minji0214/hong-kong  # 실제 repo명 확인 필요
    event-type: tokens-updated
```

---

## 3. 컴포넌트 패키지 구조

### 패키지 네이밍
`@hk/tokens`, `@hk/utils`, `@hk/button`, `@hk/input`, ...

### 컴포넌트 코드 패턴

```tsx
// packages/button/src/Button.tsx
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@hk/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded font-medium transition-colors',
  {
    variants: {
      variant: {
        primary: 'bg-[--color-primary] text-white hover:opacity-90',
        secondary: 'border border-[--color-primary] text-[--color-primary]',
        ghost: 'hover:bg-[--color-gray-100]',
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        md: 'h-10 px-4',
        lg: 'h-12 px-6 text-lg',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends React.ComponentPropsWithoutRef<'button'>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = ({ variant, size, className, asChild = false, ...props }: ButtonProps) => {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
```

---

## 4. 테스트 아키텍처 (side 동일)

| 레이어 | 도구 | 대상 |
|--------|------|------|
| 단위 테스트 | vitest + @testing-library/react | 로직, props, 렌더링 |
| 시각적 테스트 | Chromatic | UI 회귀 방지 |
| 인터랙션 테스트 | Storybook `play()` | 사용자 흐름 |
| 접근성 테스트 | @storybook/addon-a11y | a11y |

### vitest 설정 (루트)

```ts
// vitest.workspace.ts
import { defineWorkspace } from 'vitest/config'

export default defineWorkspace([
  'packages/*/vitest.config.ts',
])
```

### 컴포넌트별 vitest 설정

```ts
// packages/button/vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './vitest.setup.ts',
  },
})
```

---

## 5. 핵심 의존성

| 패키지 | 용도 |
|--------|------|
| `pnpm` | 패키지 매니저 (workspace) |
| `tailwindcss@^4` | 스타일링 (CSS variables 기반) |
| `@radix-ui/*` | 접근성 보장 헤드리스 컴포넌트 |
| `class-variance-authority` | variant 관리 |
| `clsx` + `tailwind-merge` | cn utility |
| `style-dictionary` | tokens.json → CSS variables 변환 |
| `tsup` | 패키지 빌드 |
| `vitest` | 단위 테스트 |
| `storybook@^8` | 컴포넌트 문서/테스트 |
| `chromatic` | 시각적 회귀 테스트 |
| `@biomejs/biome` | lint/format |
| `typescript` | 타입 |

---

## 6. 구현 순서

1. 루트 모노레포 설정 (pnpm workspace, biome, tsconfig)
2. `packages/tokens` 설정 + Style Dictionary 스크립트
3. GitHub Actions 토큰 sync 파이프라인
4. `packages/utils` (cn utility)
5. `apps/storybook` 설정
6. `packages/button` (첫 번째 컴포넌트 — 패턴 검증용)
7. 추가 컴포넌트 패키지

---

## 결정 사항

- **기존 hong-kong 코드**: 전부 제거, 새로 시작
- **스타일링**: Tailwind v4 + CSS variables (`@theme`)
- **컴포넌트 배포**: npm 패키지 (`@hk/*`)
- **토큰 변환**: Style Dictionary (오픈소스)
- **Cross-repo 트리거**: `repository_dispatch` + PAT
- **Lint/Format**: Biome (side와 동일)
