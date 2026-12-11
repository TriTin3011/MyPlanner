import { describe, expect, it } from 'vitest'
import {
  changeMinutes,
  finishTimer,
  formatClock,
  INITIAL_TIMER,
  isStarted,
  pauseTimer,
  remainingMs,
  resetTimer,
  sessionsToday,
  skipTimer,
  startTimer,
  stopTimer,
  switchMode,
  timerPhase,
} from './pomodoro'

describe('pomodoro', () => {
  it('counts down from an end time and keeps the rest when paused', () => {
    const running = startTimer(INITIAL_TIMER, 1000)
    expect(remainingMs(running, 61_000)).toBe(24 * 60_000)
    const paused = pauseTimer(running, 61_000)
    expect(remainingMs(paused, 999_999)).toBe(24 * 60_000)
    expect(remainingMs(startTimer(paused, 100_000), 100_000)).toBe(24 * 60_000)
  })

  it('counts only finished focus sessions and restarts the count on a new day', () => {
    const afterFocus = finishTimer(startTimer(INITIAL_TIMER, 0), '2026-11-24', 0)
    expect(sessionsToday(afterFocus, '2026-11-24')).toBe(1)
    expect(sessionsToday(finishTimer(afterFocus, '2026-11-24', 0), '2026-11-24')).toBe(1)
    expect(sessionsToday(afterFocus, '2026-11-25')).toBe(0)
    expect(sessionsToday(skipTimer(INITIAL_TIMER), '2026-11-24')).toBe(0)
  })

  it('starts the break by itself when focus ends', () => {
    const focusEnd = 25 * 60_000
    const onBreak = finishTimer(startTimer(INITIAL_TIMER, 0), '2026-11-24', focusEnd + 300)
    expect(onBreak.mode).toBe('break')
    expect(timerPhase(onBreak)).toBe('running')
    // Tính từ lúc phát hiện hết giờ, nên quãng nghỉ vẫn đủ 5 phút.
    expect(remainingMs(onBreak, focusEnd + 300)).toBe(5 * 60_000)
  })

  it('stops at the next focus session when the break ends and stays started until the user acts', () => {
    const onBreak = finishTimer(startTimer(INITIAL_TIMER, 0), '2026-11-24', 0)
    const waiting = finishTimer(onBreak, '2026-11-24', 5 * 60_000)
    expect(waiting.mode).toBe('focus')
    expect(waiting.endsAt).toBeNull()
    expect(timerPhase(waiting)).toBe('awaiting')
    expect(isStarted(waiting)).toBe(true)
    expect(remainingMs(waiting, 0)).toBe(25 * 60_000)

    expect(timerPhase(startTimer(waiting, 1000))).toBe('running')
    expect(isStarted(resetTimer(waiting))).toBe(false)
    expect(isStarted(switchMode(waiting, 'break'))).toBe(false)
  })

  it('stops a running break and goes back to a fresh focus session, keeping the day count', () => {
    const onBreak = finishTimer(startTimer(INITIAL_TIMER, 0), '2026-11-24', 0)
    const stopped = stopTimer(onBreak)
    expect(stopped.mode).toBe('focus')
    expect(isStarted(stopped)).toBe(false)
    expect(remainingMs(stopped, 0)).toBe(25 * 60_000)
    expect(sessionsToday(stopped, '2026-11-24')).toBe(1)
  })

  it('treats a state saved before the awaiting flag existed as ready', () => {
    const legacy = { ...INITIAL_TIMER, awaiting: undefined } as unknown as typeof INITIAL_TIMER
    expect(timerPhase(legacy)).toBe('ready')
  })

  it('keeps minutes within limits and locks the running mode', () => {
    expect(changeMinutes(INITIAL_TIMER, 'focus', 1).focusMinutes).toBe(30)
    expect(changeMinutes({ ...INITIAL_TIMER, breakMinutes: 1 }, 'break', -1).breakMinutes).toBe(1)
    const running = startTimer(INITIAL_TIMER, 0)
    expect(changeMinutes(running, 'focus', 1)).toBe(running)
    expect(changeMinutes(running, 'break', 1).breakMinutes).toBe(6)
  })

  it('formats the clock and rounds partial seconds up', () => {
    expect(formatClock(5 * 60_000)).toBe('5:00')
    expect(formatClock(61_001)).toBe('1:02')
    expect(formatClock(0)).toBe('0:00')
  })
})
