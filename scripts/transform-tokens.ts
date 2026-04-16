import { readFileSync } from 'node:fs'
import StyleDictionary from 'style-dictionary'
import { register } from '@tokens-studio/sd-transforms'

// Tokens Studio 전용 transforms 등록 ($value, $type, 수식 해석 등)
// StyleDictionary v5: register on the class (static registry) before instantiation
await register(StyleDictionary)

// Tailwind v4 @theme 블록 형식의 커스텀 포매터
// StyleDictionary v5 with usesDtcg: true uses token.$value (W3C DTCG format)
StyleDictionary.registerFormat({
  name: 'css/tailwind-theme',
  format: ({ dictionary, options }) => {
    const timestamp = new Date().toISOString()
    const usesDtcg = options?.usesDtcg ?? false
    const vars = dictionary.allTokens
      .map((token) => {
        const value = usesDtcg ? (token as Record<string, unknown>)['$value'] : token.value
        return `  --${token.name}: ${value};`
      })
      .join('\n')
    return `/* AUTO-GENERATED — DO NOT EDIT MANUALLY */\n/* Last synced: ${timestamp} */\n\n@theme {\n${vars}\n}\n`
  },
})

// 토큰 경로 → Tailwind v4 CSS variable 네이밍 변환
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
      .replace(/^letterspacing-/, 'letter-spacing-')
      .replace(/^fontfamilies-/, 'font-family-')
      .replace(/^paragraphspacing-/, 'paragraph-spacing-')
  },
})

// tokens.json 읽기
const tokensPath = process.env['TOKENS_PATH'] ?? 'tokens.json'
const raw = JSON.parse(readFileSync(tokensPath, 'utf-8'))

// core 토큰만 변환 (light/dark/theme는 추후 확장)
// usesDtcg: true — tokens use W3C DTCG $value/$type format (Tokens Studio v2+)
const sd = new StyleDictionary({
  tokens: raw.core as Record<string, unknown>,
  preprocessors: ['tokens-studio'],
  usesDtcg: true,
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
console.warn('⚠️  Known limitations: font-weight tokens from Figma may use string values (Regular/Bold) instead of numeric. Letter-spacing tokens may use % instead of px/em. Review these manually in packages/tokens/src/globals.css if used in components.')
