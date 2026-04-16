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
    expect(cn('px-2', 'px-4')).toBe('px-4')
  })

  it('Tailwind 충돌 클래스를 나중 인수 기준으로 합친다', () => {
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500')
  })
})
