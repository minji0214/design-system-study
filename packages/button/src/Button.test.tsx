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
