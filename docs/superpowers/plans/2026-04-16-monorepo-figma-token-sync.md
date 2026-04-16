# Monorepo + Figma Token Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** hong-kong 디자인 시스템을 pnpm 모노레포로 재구축하고, Figma Token Studio → GitHub Actions → Style Dictionary → CSS variables 자동 파이프라인을 구성하며, Radix UI 기반 Button 컴포넌트를 TDD로 구현한다.

**Architecture:** pnpm workspace로 `packages/*`(컴포넌트)와 `apps/*`(storybook)를 분리. `packages/tokens`는 Style Dictionary가 자동 생성하는 `globals.css`를 제공하며, Tailwind v4의 `@theme` 블록으로 CSS variables를 선언한다. 컴포넌트는 Radix UI + cva + `@hk/utils`의 cn utility로 구현한다.

**Tech Stack:** pnpm workspace, TypeScript, Tailwind v4, Radix UI, class-variance-authority, clsx, tailwind-merge, Style Dictionary v4, @tokens-studio/sd-transforms, tsup, vitest, @testing-library/react, Storybook v8, Chromatic, Biome

---

## 파일 맵

```
hong-kong/
├── pnpm-workspace.yaml              [CREATE] workspace 패키지 경로 정의
├── package.json                     [REPLACE] private 루트, 공통 dev deps
├── biome.json                       [CREATE] lint/format 설정
├── tsconfig.json                    [REPLACE] 루트 tsconfig (strict)
├── vitest.config.ts                 [CREATE] 루트 vitest 설정 (happy-dom)
├── vitest.workspace.ts              [CREATE] packages/* 워크스페이스 등록
├── tsup.config.ts                   [CREATE] 루트 tsup 설정 (컴포넌트 공유)
├── .nvmrc                           [CREATE] Node 버전 고정
├── scripts/
│   └── transform-tokens.ts          [CREATE] tokens.json → globals.css 변환
├── .github/workflows/
│   ├── sync-tokens.yml              [CREATE] cross-repo 토큰 sync 파이프라인
│   └── chromatic.yml                [CREATE] 시각적 회귀 테스트
├── packages/
│   ├── tokens/
│   │   ├── package.json             [CREATE] @hk/tokens, CSS 전용 패키지
│   │   └── src/
│   │       └── globals.css          [CREATE] @theme CSS variables (자동생성됨)
│   ├── utils/
│   │   ├── package.json             [CREATE] @hk/utils
│   │   ├── vitest.config.ts         [CREATE]
│   │   ├── vitest.setup.ts          [CREATE]
│   │   └── src/
│   │       ├── index.ts             [CREATE] cn() 함수
│   │       └── index.test.ts        [CREATE]
│   └── button/
│       ├── package.json             [CREATE] @hk/button
│       ├── tsup.config.ts           [CREATE]
│       ├── vitest.config.ts         [CREATE]
│       ├── vitest.setup.ts          [CREATE]
│       └── src/
│           ├── Button.tsx           [CREATE] Radix Slot + cva
│           ├── Button.test.tsx      [CREATE]
│           ├── Button.stories.tsx   [CREATE]
│           └── index.ts             [CREATE]
└── apps/
    └── storybook/
        ├── package.json             [CREATE] @hk/storybook (private)
        ├── vite.config.ts           [CREATE] @tailwindcss/vite 플러그인
        └── .storybook/
            ├── main.ts              [CREATE] packages/** stories 탐색
            └── preview.ts           [CREATE] @hk/tokens import
```

**삭제 대상:**
- `src/` 전체
- `index.html`, `vite.config.ts`, `postcss.config.js`, `tailwind.config.js`
- `tsconfig.node.json`
- `.github/workflows/` 기존 파일 전부

---

## Task 1: 기존 파일 정리

**Files:**
- Delete: `src/`, `index.html`, `vite.config.ts`, `postcss.config.js`, `tailwind.config.js`, `tsconfig.node.json`
- Delete: `.github/workflows/chromatic.yml`, `.github/workflows/test.yml` (기존 것)

- [ ] **Step 1: 기존 소스 파일 삭제**

```bash
cd /Users/jeonminji/conductor/workspaces/design-system-study/hong-kong
rm -rf src index.html vite.config.ts postcss.config.js tailwind.config.js tsconfig.node.json public
```

- [ ] **Step 2: 기존 GitHub Actions 삭제**

```bash
rm -f .github/workflows/chromatic.yml .github/workflows/test.yml
```

- [ ] **Step 3: 삭제 확인**

```bash
ls
```

Expected: `README.md docs node_modules package.json package-lock.json .github .storybook` 등만 남음  
(`node_modules`, `.storybook`도 나중에 정리됨)

- [ ] **Step 4: .storybook 삭제 (앱으로 이동 예정)**

```bash
rm -rf .storybook
```

- [ ] **Step 5: 커밋**

```bash
git add -A
git commit -m "chore: remove old files before monorepo restructure"
```

---

## Task 2: 루트 모노레포 설정

**Files:**
- Create: `pnpm-workspace.yaml`
- Replace: `package.json`
- Create: `biome.json`
- Replace: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `vitest.workspace.ts`
- Create: `tsup.config.ts`
- Create: `.nvmrc`

- [ ] **Step 1: .nvmrc 생성**

```bash
echo "20" > .nvmrc
```

- [ ] **Step 2: pnpm-workspace.yaml 생성**

파일 내용:
```yaml
packages:
  - packages/*
  - apps/*
```

- [ ] **Step 3: 루트 package.json 생성**

파일 내용:
```json
{
  "name": "hong-kong",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "pnpm --filter './packages/*' build",
    "dev:storybook": "pnpm --filter '@hk/storybook' dev",
    "build:storybook": "pnpm --filter '@hk/storybook' build",
    "test": "vitest",
    "lint": "biome lint .",
    "format": "biome format --write .",
    "sync:tokens": "tsx scripts/transform-tokens.ts"
  },
  "devDependencies": {
    "@biomejs/biome": "^2.4.10",
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.0.1",
    "@types/node": "^22.0.0",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.2.1",
    "happy-dom": "^15.0.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "tsx": "^4.19.2",
    "tsup": "^8.4.0",
    "typescript": "^5.6.3",
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Step 4: biome.json 생성**

파일 내용:
```json
{
  "$schema": "node_modules/@biomejs/biome/configuration_schema.json",
  "files": {
    "ignoreUnknown": false,
    "includes": ["**", "!**/dist", "!**/node_modules", "!**/*.test.js"]
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "lineWidth": 120
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "correctness": {
        "noUnusedImports": "error"
      },
      "suspicious": {
        "noExplicitAny": "warn"
      }
    }
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "single"
    }
  },
  "vcs": {
    "enabled": true,
    "clientKind": "git",
    "useIgnoreFile": true,
    "root": "."
  }
}
```

- [ ] **Step 5: tsconfig.json 교체**

파일 내용:
```json
{
  "compilerOptions": {
    "allowImportingTsExtensions": true,
    "allowJs": true,
    "lib": ["ESNext", "DOM"],
    "jsx": "react-jsx",
    "module": "ESNext",
    "moduleDetection": "force",
    "moduleResolution": "bundler",
    "noEmit": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "target": "ESNext",
    "verbatimModuleSyntax": true
  },
  "exclude": ["**/dist", "**/node_modules", "**/storybook-static"]
}
```

- [ ] **Step 6: vitest.config.ts 생성**

파일 내용:
```ts
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    css: true,
    environment: 'happy-dom',
    globals: true,
    passWithNoTests: true,
    watch: false,
  },
})
```

- [ ] **Step 7: vitest.workspace.ts 생성**

파일 내용:
```ts
import { defineWorkspace } from 'vitest/config'

export default defineWorkspace(['packages/*'])
```

- [ ] **Step 8: 루트 tsup.config.ts 생성**

파일 내용:
```ts
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  clean: true,
  dts: true,
  format: ['esm', 'cjs'],
})
```

- [ ] **Step 9: pnpm 설치**

```bash
# npm이 설치된 상태에서 pnpm으로 전환
npm install -g pnpm@9
pnpm install
```

Expected: `node_modules/.pnpm` 생성, 기존 `package-lock.json` 대신 `pnpm-lock.yaml` 생성

- [ ] **Step 10: 커밋**

```bash
git add -A
git commit -m "chore: initialize pnpm monorepo structure"
```

---

## Task 3: packages/tokens — CSS variables 패키지

**Files:**
- Create: `packages/tokens/package.json`
- Create: `packages/tokens/src/globals.css`

- [ ] **Step 1: 디렉토리 생성**

```bash
mkdir -p packages/tokens/src
```

- [ ] **Step 2: packages/tokens/package.json 생성**

파일 내용:
```json
{
  "name": "@hk/tokens",
  "version": "0.0.1",
  "description": "Design tokens for hong-kong design system (auto-generated from Figma)",
  "private": false,
  "type": "module",
  "exports": {
    ".": "./src/globals.css"
  },
  "files": ["src"],
  "license": "MIT"
}
```

- [ ] **Step 3: packages/tokens/src/globals.css 생성 (placeholder)**

파일 내용:
```css
/* AUTO-GENERATED — DO NOT EDIT MANUALLY */
/* Run `pnpm sync:tokens` to regenerate from Figma tokens */
/* Last synced: never */

@theme {
  /* Colors */
  --color-black: #000000;
  --color-white: #ffffff;
  --color-gray-100: #f7fafc;
  --color-gray-200: #edf2f7;
  --color-gray-300: #e2e8f0;
  --color-gray-400: #cbd5e0;
  --color-gray-500: #a0aec0;
  --color-gray-600: #718096;
  --color-gray-700: #4a5568;
  --color-gray-800: #2d3748;
  --color-gray-900: #1a202c;

  /* Spacing */
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 32px;
  --spacing-xl: 64px;

  /* Border Radius */
  --radius-sm: 4px;
  --radius-lg: 8px;
  --radius-xl: 16px;
}
```

이 파일은 `pnpm sync:tokens` 실행 시 덮어쓰여진다. 초기 placeholder는 tokens-figma repo의 값을 손으로 옮겨온 것.

- [ ] **Step 4: 커밋**

```bash
git add packages/tokens
git commit -m "feat: add @hk/tokens package with placeholder CSS variables"
```

---

## Task 4: Style Dictionary 변환 스크립트

**Files:**
- Create: `scripts/transform-tokens.ts`

- [ ] **Step 1: Style Dictionary 패키지 설치**

```bash
pnpm add -D style-dictionary @tokens-studio/sd-transforms -w
```

`-w` = workspace root에 설치

- [ ] **Step 2: scripts 디렉토리 생성**

```bash
mkdir -p scripts
```

- [ ] **Step 3: scripts/transform-tokens.ts 생성**

파일 내용:
```ts
import { readFileSync } from 'node:fs'
import StyleDictionary from 'style-dictionary'
import { register } from '@tokens-studio/sd-transforms'

// Tokens Studio 전용 transforms 등록 ($value, $type, 수식 해석 등)
register(StyleDictionary)

// Tailwind v4 @theme 블록 형식의 커스텀 포매터
StyleDictionary.registerFormat({
  name: 'css/tailwind-theme',
  format: ({ dictionary }) => {
    const timestamp = new Date().toISOString()
    const vars = dictionary.allTokens
      .map((token) => `  --${token.name}: ${token.value};`)
      .join('\n')
    return `/* AUTO-GENERATED — DO NOT EDIT MANUALLY */\n/* Last synced: ${timestamp} */\n\n@theme {\n${vars}\n}\n`
  },
})

// 토큰 경로 → Tailwind v4 CSS variable 네이밍 변환
// colors.gray.100 → color-gray-100 (Tailwind v4 color utility 호환)
// borderRadius.sm → radius-sm
// fontSizes.body → font-size-body
StyleDictionary.registerTransform({
  name: 'name/tailwind-v4',
  type: 'name',
  transform: (token) => {
    return token.path
      .join('-')
      .toLowerCase()
      .replace(/^colors-/, 'color-')
      .replace(/^borderradius-/, 'radius-')
      .replace(/^fontsizes-/, 'font-size-')
      .replace(/^fontweights-/, 'font-weight-')
      .replace(/^lineheights-/, 'line-height-')
      .replace(/^letterspacings-/, 'letter-spacing-')
  },
})

// tokens.json 읽기 (GitHub Actions에서는 루트에 다운로드됨, 로컬에서는 직접 경로 지정)
const tokensPath = process.env.TOKENS_PATH ?? 'tokens.json'
const raw = JSON.parse(readFileSync(tokensPath, 'utf-8'))

// core 토큰만 변환 (light/dark/theme는 추후 확장)
const sd = new StyleDictionary({
  tokens: raw.core as Record<string, unknown>,
  preprocessors: ['tokens-studio'],
  platforms: {
    css: {
      transforms: ['ts/resolveMath', 'ts/size/px', 'name/tailwind-v4'],
      files: [
        {
          destination: 'packages/tokens/src/globals.css',
          format: 'css/tailwind-theme',
        },
      ],
    },
  },
})

await sd.buildAllPlatforms()
console.log('✅ tokens synced → packages/tokens/src/globals.css')
```

- [ ] **Step 4: 로컬 테스트 — tokens.json 가져오기**

```bash
curl -o tokens.json \
  https://raw.githubusercontent.com/minji0214/tokens-figma/main/tokens.json
```

- [ ] **Step 5: 스크립트 실행 확인**

```bash
pnpm sync:tokens
```

Expected: `packages/tokens/src/globals.css` 업데이트됨, 터미널에 `✅ tokens synced` 출력

- [ ] **Step 6: tokens.json gitignore에 추가 (임시 파일)**

`.gitignore`에 다음 추가:
```
tokens.json
```

- [ ] **Step 7: 커밋**

```bash
git add scripts/transform-tokens.ts packages/tokens/src/globals.css .gitignore
git commit -m "feat: add Style Dictionary token transform script"
```

---

## Task 5: GitHub Actions — 토큰 자동 sync 파이프라인

**Files:**
- Create: `.github/workflows/sync-tokens.yml`

> **사전 설정 필요 (GitHub 웹에서):**
> 1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained token 생성
>    - Repository access: `Minji0214/design-system-study` (hong-kong repo)
>    - Permissions: `Contents: Write`, `Pull requests: Write`
> 2. `minji0214/tokens-figma` repo → Settings → Secrets → `HONG_KONG_PAT` 이름으로 등록

- [ ] **Step 1: .github/workflows 디렉토리 확인**

```bash
ls .github/workflows/
```

- [ ] **Step 2: sync-tokens.yml 생성**

파일 내용:
```yaml
name: Sync Figma Tokens

on:
  repository_dispatch:
    types: [tokens-updated]
  workflow_dispatch: # 수동 실행도 가능

jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout hong-kong repo
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install

      - name: Fetch latest tokens.json from tokens-figma
        run: |
          curl -f -o tokens.json \
            https://raw.githubusercontent.com/minji0214/tokens-figma/main/tokens.json
          echo "tokens.json downloaded successfully"

      - name: Transform tokens with Style Dictionary
        run: pnpm sync:tokens

      - name: Create Pull Request
        uses: peter-evans/create-pull-request@v6
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
          commit-message: 'chore: sync tokens from figma'
          title: 'chore: sync tokens from figma'
          body: |
            Figma Token Studio에서 자동으로 생성된 PR입니다.

            **변경 파일:** `packages/tokens/src/globals.css`

            이 PR은 `tokens-figma` repo에 push가 발생했을 때 자동으로 생성됩니다.
          branch: chore/sync-tokens
          delete-branch: true
          labels: 'tokens,automated'
```

- [ ] **Step 3: tokens-figma repo에 트리거 워크플로우 추가**

`tokens-figma` repo에서 직접 파일 생성: `.github/workflows/notify-design-system.yml`

```yaml
name: Notify Design System

on:
  push:
    branches: [main]
    paths:
      - 'tokens.json'

jobs:
  dispatch:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger hong-kong token sync
        uses: peter-evans/repository-dispatch@v3
        with:
          token: ${{ secrets.HONG_KONG_PAT }}
          repository: Minji0214/design-system-study
          event-type: tokens-updated
```

이 파일은 `minji0214/tokens-figma` repo에 추가해야 한다. GitHub 웹 UI에서 직접 생성하거나 로컬에서 해당 repo를 clone해서 추가.

- [ ] **Step 4: 커밋 (hong-kong repo)**

```bash
git add .github/workflows/sync-tokens.yml
git commit -m "feat: add GitHub Actions token sync pipeline"
```

---

## Task 6: packages/utils — cn utility (TDD)

**Files:**
- Create: `packages/utils/package.json`
- Create: `packages/utils/vitest.config.ts`
- Create: `packages/utils/vitest.setup.ts`
- Create: `packages/utils/src/index.ts`
- Create: `packages/utils/src/index.test.ts`

- [ ] **Step 1: 디렉토리 생성**

```bash
mkdir -p packages/utils/src
```

- [ ] **Step 2: packages/utils/package.json 생성**

파일 내용:
```json
{
  "name": "@hk/utils",
  "version": "0.0.1",
  "description": "Utility functions for hong-kong design system",
  "private": false,
  "type": "module",
  "exports": "./src/index.ts",
  "files": ["dist"],
  "scripts": {
    "build": "tsup",
    "clean": "rm -rf dist node_modules",
    "lint": "biome lint src",
    "test": "vitest",
    "typecheck": "tsc --noEmit",
    "prepack": "pnpm run build"
  },
  "dependencies": {
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.5.4"
  },
  "devDependencies": {
    "tsup": "*",
    "typescript": "*",
    "vitest": "*"
  },
  "publishConfig": {
    "access": "public",
    "exports": {
      ".": {
        "import": {
          "types": "./dist/index.d.ts",
          "default": "./dist/index.js"
        },
        "require": {
          "types": "./dist/index.d.cts",
          "default": "./dist/index.cjs"
        }
      }
    }
  },
  "license": "MIT"
}
```

- [ ] **Step 3: packages/utils/vitest.config.ts 생성**

파일 내용:
```ts
import { mergeConfig, defineProject } from 'vitest/config'
import defaultConfig from '../../vitest.config'

export default mergeConfig(
  defaultConfig,
  defineProject({
    test: {
      setupFiles: './vitest.setup.ts',
    },
  }),
)
```

- [ ] **Step 4: packages/utils/vitest.setup.ts 생성**

파일 내용:
```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 5: 실패하는 테스트 먼저 작성 (TDD)**

`packages/utils/src/index.test.ts` 파일 내용:
```ts
import { describe, expect, it } from 'vitest'
import { cn } from './index'

describe('cn', () => {
  it('단일 클래스를 그대로 반환한다', () => {
    expect(cn('foo')).toBe('foo')
  })

  it('여러 클래스를 공백으로 합친다', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it('falsy 값을 무시한다', () => {
    expect(cn('foo', undefined, null, false, 'bar')).toBe('foo bar')
  })

  it('조건부 클래스를 지원한다', () => {
    expect(cn({ foo: true, bar: false })).toBe('foo')
  })

  it('Tailwind 충돌 클래스를 마지막 값으로 병합한다', () => {
    // px-2와 px-4가 충돌 → 나중에 오는 px-4가 이긴다
    expect(cn('px-2', 'px-4')).toBe('px-4')
  })

  it('Tailwind 충돌 클래스를 나중 인수 기준으로 합친다', () => {
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500')
  })
})
```

- [ ] **Step 6: 테스트 실행 — 실패 확인**

```bash
pnpm --filter @hk/utils test
```

Expected: FAIL — `Cannot find module './index'`

- [ ] **Step 7: cn 구현**

`packages/utils/src/index.ts` 파일 내용:
```ts
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
```

- [ ] **Step 8: 테스트 실행 — 통과 확인**

```bash
pnpm --filter @hk/utils test
```

Expected: 6 tests PASS

- [ ] **Step 9: 패키지 설치 후 커밋**

```bash
pnpm install
git add packages/utils
git commit -m "feat: add @hk/utils with cn() utility"
```

---

## Task 7: apps/storybook 설정

**Files:**
- Create: `apps/storybook/package.json`
- Create: `apps/storybook/vite.config.ts`
- Create: `apps/storybook/.storybook/main.ts`
- Create: `apps/storybook/.storybook/preview.ts`

- [ ] **Step 1: 디렉토리 생성**

```bash
mkdir -p apps/storybook/.storybook
```

- [ ] **Step 2: apps/storybook/package.json 생성**

파일 내용:
```json
{
  "name": "@hk/storybook",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "storybook dev -p 6006",
    "build": "storybook build",
    "chromatic": "chromatic --exit-zero-on-changes"
  },
  "dependencies": {
    "@hk/tokens": "workspace:*",
    "@hk/utils": "workspace:*"
  },
  "devDependencies": {
    "@chromatic-com/storybook": "^3.0.0",
    "@storybook/addon-a11y": "^8.0.0",
    "@storybook/addon-essentials": "^8.0.0",
    "@storybook/addon-interactions": "^8.0.0",
    "@storybook/addon-links": "^8.0.0",
    "@storybook/blocks": "^8.0.0",
    "@storybook/react": "^8.0.0",
    "@storybook/react-vite": "^8.0.0",
    "@storybook/test": "^8.0.0",
    "@tailwindcss/vite": "^4.0.0",
    "chromatic": "^11.0.0",
    "storybook": "^8.0.0",
    "tailwindcss": "^4.0.0",
    "vite": "^6.0.0"
  }
}
```

- [ ] **Step 3: apps/storybook/vite.config.ts 생성**

파일 내용:
```ts
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

- [ ] **Step 4: apps/storybook/.storybook/main.ts 생성**

파일 내용:
```ts
import type { StorybookConfig } from '@storybook/react-vite'

export default {
  stories: ['../../packages/**/*.stories.@(ts|tsx)'],
  addons: [
    '@storybook/addon-essentials',
    '@storybook/addon-interactions',
    '@storybook/addon-links',
    '@storybook/addon-a11y',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {
      builder: {
        viteConfigPath: './vite.config.ts',
      },
    },
  },
} satisfies StorybookConfig
```

- [ ] **Step 5: apps/storybook/.storybook/preview.ts 생성**

파일 내용:
```ts
import '@hk/tokens'
import type { Preview } from '@storybook/react'

export default {
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    options: {
      storySort: {
        order: ['Components'],
      },
    },
  },
} satisfies Preview
```

- [ ] **Step 6: 패키지 설치**

```bash
pnpm install
```

- [ ] **Step 7: Storybook 실행 확인**

```bash
pnpm dev:storybook
```

Expected: http://localhost:6006 에서 빈 Storybook 실행 (아직 story 없음)  
오류 없이 실행되면 성공. Ctrl+C로 종료.

- [ ] **Step 8: 커밋**

```bash
git add apps/storybook
git commit -m "feat: add Storybook app with Tailwind v4 and @hk/tokens"
```

---

## Task 8: packages/button — Radix 기반 Button 컴포넌트 (TDD)

**Files:**
- Create: `packages/button/package.json`
- Create: `packages/button/tsup.config.ts`
- Create: `packages/button/vitest.config.ts`
- Create: `packages/button/vitest.setup.ts`
- Create: `packages/button/src/Button.tsx`
- Create: `packages/button/src/Button.test.tsx`
- Create: `packages/button/src/Button.stories.tsx`
- Create: `packages/button/src/index.ts`

- [ ] **Step 1: 디렉토리 생성**

```bash
mkdir -p packages/button/src
```

- [ ] **Step 2: packages/button/package.json 생성**

파일 내용:
```json
{
  "name": "@hk/button",
  "version": "0.0.1",
  "description": "Button component for hong-kong design system",
  "private": false,
  "type": "module",
  "exports": "./src/index.ts",
  "files": ["dist"],
  "scripts": {
    "build": "tsup",
    "clean": "rm -rf dist node_modules",
    "lint": "biome lint src",
    "test": "vitest",
    "typecheck": "tsc --noEmit",
    "prepack": "pnpm run build"
  },
  "dependencies": {
    "@hk/utils": "workspace:*",
    "@radix-ui/react-slot": "^1.1.0",
    "class-variance-authority": "^0.7.1"
  },
  "peerDependencies": {
    "react": ">= 18",
    "react-dom": ">= 18"
  },
  "devDependencies": {
    "@storybook/addon-essentials": "*",
    "@storybook/react": "*",
    "@storybook/react-vite": "*",
    "@storybook/test": "*",
    "@testing-library/jest-dom": "*",
    "@testing-library/react": "*",
    "@testing-library/user-event": "^14.6.1",
    "happy-dom": "*",
    "react": "*",
    "react-dom": "*",
    "storybook": "*",
    "tsup": "*",
    "typescript": "*",
    "vitest": "*"
  },
  "publishConfig": {
    "access": "public",
    "exports": {
      ".": {
        "import": {
          "types": "./dist/index.d.ts",
          "default": "./dist/index.js"
        },
        "require": {
          "types": "./dist/index.d.cts",
          "default": "./dist/index.cjs"
        }
      }
    }
  },
  "license": "MIT"
}
```

- [ ] **Step 3: packages/button/tsup.config.ts 생성**

파일 내용:
```ts
import defaultConfig from '../../tsup.config'
export default defaultConfig
```

- [ ] **Step 4: packages/button/vitest.config.ts 생성**

파일 내용:
```ts
import { mergeConfig, defineProject } from 'vitest/config'
import defaultConfig from '../../vitest.config'

export default mergeConfig(
  defaultConfig,
  defineProject({
    test: {
      setupFiles: './vitest.setup.ts',
    },
  }),
)
```

- [ ] **Step 5: packages/button/vitest.setup.ts 생성**

파일 내용:
```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 6: 실패하는 테스트 먼저 작성 (TDD)**

`packages/button/src/Button.test.tsx` 파일 내용:
```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('label 텍스트를 화면에 표시한다', () => {
    render(<Button>클릭</Button>)
    expect(screen.getByRole('button', { name: '클릭' })).toBeInTheDocument()
  })

  it('기본 타입은 button이다', () => {
    render(<Button>클릭</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })

  it('클릭 시 onClick 핸들러가 호출된다', async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()
    render(<Button onClick={handleClick}>클릭</Button>)

    await user.click(screen.getByRole('button'))

    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('disabled 상태에서 클릭해도 onClick이 호출되지 않는다', async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()
    render(<Button disabled onClick={handleClick}>클릭</Button>)

    await user.click(screen.getByRole('button'))

    expect(handleClick).not.toHaveBeenCalled()
  })

  it('variant=primary일 때 data-variant 속성이 primary이다', () => {
    render(<Button variant="primary">클릭</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('data-variant', 'primary')
  })

  it('variant=secondary일 때 data-variant 속성이 secondary이다', () => {
    render(<Button variant="secondary">클릭</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('data-variant', 'secondary')
  })

  it('asChild=true일 때 button 태그가 아닌 자식 태그로 렌더링된다', () => {
    render(
      <Button asChild>
        <a href="/home">홈으로</a>
      </Button>
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '홈으로' })).toBeInTheDocument()
  })
})
```

- [ ] **Step 7: 테스트 실행 — 실패 확인**

```bash
pnpm --filter @hk/button test
```

Expected: FAIL — `Cannot find module './Button'`

- [ ] **Step 8: Button 컴포넌트 구현**

`packages/button/src/Button.tsx` 파일 내용:
```tsx
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { type ComponentPropsWithoutRef } from 'react'
import { cn } from '@hk/utils'

const buttonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center rounded font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-[--color-gray-900] text-[--color-white] hover:bg-[--color-gray-700]',
        secondary: 'border border-[--color-gray-900] text-[--color-gray-900] hover:bg-[--color-gray-100]',
        ghost: 'text-[--color-gray-700] hover:bg-[--color-gray-100]',
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        md: 'h-10 px-4 text-base',
        lg: 'h-12 px-6 text-lg',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export interface ButtonProps
  extends ComponentPropsWithoutRef<'button'>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = ({
  variant,
  size,
  className,
  asChild = false,
  type = 'button',
  ...props
}: ButtonProps) => {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      data-variant={variant ?? 'primary'}
      className={cn(buttonVariants({ variant, size }), className)}
      type={asChild ? undefined : type}
      {...props}
    />
  )
}
```

- [ ] **Step 9: 테스트 실행 — 통과 확인**

```bash
pnpm --filter @hk/button test
```

Expected: 7 tests PASS

- [ ] **Step 10: Button.stories.tsx 생성**

`packages/button/src/Button.stories.tsx` 파일 내용:
```tsx
import type { Meta, StoryObj } from '@storybook/react'
import { Button } from './Button'

const meta = {
  title: 'Components/Button',
  component: Button,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'ghost'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    disabled: {
      control: 'boolean',
    },
    asChild: {
      control: 'boolean',
    },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {
  args: {
    children: '버튼',
    variant: 'primary',
    size: 'md',
  },
}

export const Secondary: Story = {
  args: {
    children: '버튼',
    variant: 'secondary',
    size: 'md',
  },
}

export const Ghost: Story = {
  args: {
    children: '버튼',
    variant: 'ghost',
    size: 'md',
  },
}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
      <Button {...args} size="sm">Small</Button>
      <Button {...args} size="md">Medium</Button>
      <Button {...args} size="lg">Large</Button>
    </div>
  ),
  args: { variant: 'primary' },
}

export const Disabled: Story = {
  args: {
    children: '비활성화',
    disabled: true,
  },
}

export const AsLink: Story = {
  render: () => (
    <Button asChild>
      <a href="https://example.com" target="_blank" rel="noreferrer">
        링크로 렌더링
      </a>
    </Button>
  ),
}
```

- [ ] **Step 11: index.ts 생성**

`packages/button/src/index.ts` 파일 내용:
```ts
export { Button, type ButtonProps } from './Button'
```

- [ ] **Step 12: 패키지 설치 및 전체 테스트 실행**

```bash
pnpm install
pnpm test
```

Expected: @hk/utils 6 tests PASS, @hk/button 7 tests PASS

- [ ] **Step 13: Storybook에서 Button 확인**

```bash
pnpm dev:storybook
```

http://localhost:6006 → Components/Button 확인. Primary, Secondary, Ghost, Sizes, Disabled, AsLink 스토리가 보이면 성공.

- [ ] **Step 14: 커밋**

```bash
git add packages/button
git commit -m "feat: add @hk/button with Radix Slot + cva (TDD)"
```

---

## Task 9: Chromatic GitHub Action

**Files:**
- Create: `.github/workflows/chromatic.yml`

- [ ] **Step 1: chromatic.yml 생성**

파일 내용:
```yaml
name: Chromatic

on: push

jobs:
  chromatic:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Setup pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 9

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install

      - name: Run Chromatic
        uses: chromaui/action@latest
        with:
          projectToken: ${{ secrets.CHROMATIC_PROJECT_TOKEN }}
          workingDir: apps/storybook
          buildScriptName: build
```

- [ ] **Step 2: 커밋**

```bash
git add .github/workflows/chromatic.yml
git commit -m "feat: add Chromatic visual regression test workflow"
```

---

## Task 10: 최종 검증 및 PR

- [ ] **Step 1: 전체 테스트 실행**

```bash
pnpm test
```

Expected: 모든 테스트 PASS

- [ ] **Step 2: 전체 빌드 확인**

```bash
pnpm build
```

Expected: `packages/utils/dist/`, `packages/button/dist/` 생성됨

- [ ] **Step 3: Storybook 최종 확인**

```bash
pnpm dev:storybook
```

http://localhost:6006 → Components/Button에서 모든 스토리 정상 렌더링 확인.

- [ ] **Step 4: PR 생성**

```bash
git push origin minji0214/figma-token-sync
gh pr create \
  --title "feat: monorepo restructure + figma token sync pipeline" \
  --body "## Summary
- pnpm 모노레포로 재구축 (packages/*, apps/*)
- Figma Token Studio → Style Dictionary → CSS variables 자동 파이프라인
- @hk/tokens: Tailwind v4 @theme CSS variables
- @hk/utils: cn() utility (TDD)
- @hk/button: Radix Slot + cva 기반 Button (TDD)
- apps/storybook: Tailwind v4 + @hk/tokens 연동
- GitHub Actions: sync-tokens.yml + chromatic.yml

## 참조
- Spec: docs/superpowers/specs/2026-04-16-figma-token-sync-design.md" \
  --base main
```
