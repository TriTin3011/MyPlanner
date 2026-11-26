// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import type { DeadlineDto } from '../api/types'
import { DeadlineRow } from './DeadlineRow'

const base: DeadlineDto = {
  date: '2026-11-16',
  kind: 'goal',
  goalId: 'g-1',
  goalTitle: 'Thi IELTS 7.0',
  title: 'Thi IELTS 7.0',
  done: false,
  overdue: false,
}

function renderRow(deadline: DeadlineDto, showDate = false) {
  render(
    <MemoryRouter>
      <ul>
        <DeadlineRow deadline={deadline} showDate={showDate} />
      </ul>
    </MemoryRouter>,
  )
  return screen.getByRole('link')
}

describe('DeadlineRow', () => {
  afterEach(cleanup)

  it('sắp tới: link sang ?goal=<id>, không có chữ quá hạn', () => {
    const link = renderRow(base)
    expect(link.getAttribute('href')).toBe('/goals?goal=g-1')
    expect(link.getAttribute('data-state')).toBe('upcoming')
    expect(link.textContent).toContain('Hạn mục tiêu: Thi IELTS 7.0')
    expect(link.textContent).not.toContain('quá hạn')
  })

  it('quá hạn: trạng thái overdue, có chữ "quá hạn" và tên mục tiêu của bước', () => {
    const link = renderRow({ ...base, kind: 'step', title: 'Luyện đề 10', overdue: true })
    expect(link.getAttribute('data-state')).toBe('overdue')
    expect(link.textContent).toContain('Hạn bước: Luyện đề 10 · Thi IELTS 7.0 · quá hạn')
  })

  it('đã xong: gạch ngang và có chữ cho trình đọc màn hình', () => {
    const link = renderRow({ ...base, done: true })
    expect(link.getAttribute('data-state')).toBe('done')
    expect(link.className).toContain('line-through')
    expect(link.textContent).toContain('đã xong')
  })

  it('showDate thêm "dd/mm · " ở đầu (thẻ tháng của Năm)', () => {
    const link = renderRow(base, true)
    expect(link.textContent?.startsWith('16/11 · ')).toBe(true)
  })
})
