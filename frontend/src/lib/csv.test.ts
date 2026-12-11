import { describe, expect, it } from 'vitest'
import type { BackupDto } from '../api/types'
import i18n from '../i18n'
import { buildActivityCsv } from './activityCsv'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('starts with a BOM and quotes commas, quotes and newlines', () => {
    const csv = toCsv([['a', 'b,c'], ['say "hi"', 'x\ny']])
    expect(csv).toBe('﻿a,"b,c"\r\n"say ""hi""","x\ny"\r\n')
  })

  it('neutralises cells Excel would run as a formula', () => {
    expect(toCsv([['=1+1', '@SUM(A1)', '-2', 'ok']])).toBe("﻿'=1+1,'@SUM(A1),'-2,ok\r\n")
  })
})

describe('buildActivityCsv', () => {
  const backup = {
    tasks: [
      { id: 't2', title: 'Đọc sách', date: '2026-11-02', done: false, tags: [], order: 0 },
      { id: 't1', title: 'Chạy bộ', date: '2026-11-01', done: true, tags: [], order: 0 },
    ],
    habits: [{ id: 'h1', title: 'Uống nước' }],
    habitLogs: [{ habitId: 'h1', date: '2026-11-01' }],
  } as unknown as BackupDto

  it('lists tasks and habit ticks by date, tasks first on the same day', () => {
    const lines = buildActivityCsv(backup, i18n.t).replace('﻿', '').trim().split('\r\n')
    expect(lines).toEqual([
      'Ngày,Loại,Tên,Trạng thái,Thẻ',
      '2026-11-01,Việc,Chạy bộ,Xong,',
      '2026-11-01,Thói quen,Uống nước,Xong,',
      '2026-11-02,Việc,Đọc sách,Chưa xong,',
    ])
  })
})
