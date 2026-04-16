# GitHub Actions Setup for Token Sync

## 1. tokens-figma repo에 트리거 워크플로우 추가

`minji0214/tokens-figma` repo에서 `.github/workflows/notify-design-system.yml` 파일 생성:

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

## 2. PAT 설정

1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens
2. Repository access: `Minji0214/design-system-study`
3. Permissions: `Contents: Write`, `Pull requests: Write`
4. `minji0214/tokens-figma` repo → Settings → Secrets → `HONG_KONG_PAT` 이름으로 등록
