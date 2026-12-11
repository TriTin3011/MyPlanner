import type { TFunction } from 'i18next'

// Logic Pomodoro dạng hàm thuần: nhận trạng thái và thời điểm, trả trạng thái mới, nên test được không cần đồng hồ thật.
// Lưu mốc kết thúc (endsAt) thay vì đếm lùi từng giây, vì trình duyệt làm chậm setInterval khi tab chạy nền.

export type PomodoroMode = 'focus' | 'break'

export interface PomodoroTimer {
  mode: PomodoroMode
  focusMinutes: number
  breakMinutes: number
  endsAt: number | null
  pausedMs: number | null
  sessionsDate: string
  sessionsCount: number
  sound: boolean
  // Hết giờ nghỉ: đồng hồ đứng ở phiên tập trung kế tiếp, nhưng các khung nhỏ vẫn hiện để người dùng bấm Bắt đầu.
  awaiting: boolean
}

export const MINUTE_LIMITS: Record<PomodoroMode, { min: number; max: number; step: number }> = {
  focus: { min: 5, max: 120, step: 5 },
  break: { min: 1, max: 30, step: 1 },
}

export const INITIAL_TIMER: PomodoroTimer = {
  mode: 'focus',
  focusMinutes: 25,
  breakMinutes: 5,
  endsAt: null,
  pausedMs: null,
  sessionsDate: '',
  sessionsCount: 0,
  sound: true,
  awaiting: false,
}

export function minutesOf(timer: PomodoroTimer, mode: PomodoroMode) {
  return mode === 'focus' ? timer.focusMinutes : timer.breakMinutes
}

export function durationMs(timer: PomodoroTimer) {
  return minutesOf(timer, timer.mode) * 60_000
}

export function remainingMs(timer: PomodoroTimer, now: number) {
  if (timer.endsAt !== null) return Math.min(durationMs(timer), Math.max(0, timer.endsAt - now))
  return timer.pausedMs ?? durationMs(timer)
}

export function startTimer(timer: PomodoroTimer, now: number): PomodoroTimer {
  return { ...timer, endsAt: now + remainingMs(timer, now), pausedMs: null, awaiting: false }
}

export function pauseTimer(timer: PomodoroTimer, now: number): PomodoroTimer {
  return { ...timer, endsAt: null, pausedMs: remainingMs(timer, now) }
}

export function resetTimer(timer: PomodoroTimer): PomodoroTimer {
  return { ...timer, endsAt: null, pausedMs: null, awaiting: false }
}

export function switchMode(timer: PomodoroTimer, mode: PomodoroMode): PomodoroTimer {
  return { ...resetTimer(timer), mode }
}

export function skipTimer(timer: PomodoroTimer): PomodoroTimer {
  return switchMode(timer, timer.mode === 'focus' ? 'break' : 'focus')
}

// Tắt hẳn (nút X ở thanh nhỏ): dừng đếm và quay về phiên tập trung chưa chạy, nên isStarted() thành false và thanh ẩn.
// Khác resetTimer ở chỗ luôn về chế độ tập trung; số phiên đã xong trong ngày giữ nguyên.
export function stopTimer(timer: PomodoroTimer): PomodoroTimer {
  return switchMode(timer, 'focus')
}

export function sessionsToday(timer: PomodoroTimer, today: string) {
  return timer.sessionsDate === today ? timer.sessionsCount : 0
}

// Hết giờ. Tập trung xong: tính một phiên rồi tự chạy luôn quãng nghỉ.
// Nghỉ xong: đứng ở phiên tập trung kế tiếp và chờ người dùng bấm, không tự chạy.
// Quãng nghỉ tính từ `now` (lúc phát hiện hết giờ), không từ endsAt cũ: mở lại app sau lâu thì vẫn được nghỉ đủ.
export function finishTimer(timer: PomodoroTimer, today: string, now: number): PomodoroTimer {
  if (timer.mode === 'break') return { ...switchMode(timer, 'focus'), awaiting: true }
  const counted = { ...timer, sessionsDate: today, sessionsCount: sessionsToday(timer, today) + 1 }
  return startTimer(switchMode(counted, 'break'), now)
}

export type TimerPhase = 'running' | 'paused' | 'awaiting' | 'ready'

export function timerPhase(timer: PomodoroTimer): TimerPhase {
  if (timer.endsAt !== null) return 'running'
  if (timer.pausedMs !== null) return 'paused'
  return timer.awaiting ? 'awaiting' : 'ready'
}

// "Đã bắt đầu" quyết định thanh nhỏ, khung nổi và nút thu nhỏ có hiện hay không.
export function isStarted(timer: PomodoroTimer) {
  return timerPhase(timer) !== 'ready'
}

// Nhãn trạng thái và nút chính dùng chung cho modal, thanh nhỏ, PiP và cửa sổ nổi WPF, nên bốn nơi luôn nói cùng một câu.
export function timerLabels(timer: PomodoroTimer, t: TFunction) {
  switch (timerPhase(timer)) {
    case 'running':
      return { status: t(`pomodoro.running.${timer.mode}`), toggle: t('pomodoro.pause') }
    case 'paused':
      return { status: t('pomodoro.paused'), toggle: t('pomodoro.resume') }
    case 'awaiting':
      return { status: t('pomodoro.breakOver'), toggle: t('pomodoro.start') }
    default:
      return { status: t(`pomodoro.ready.${timer.mode}`), toggle: t('pomodoro.start') }
  }
}

export function changeMinutes(timer: PomodoroTimer, mode: PomodoroMode, direction: -1 | 1): PomodoroTimer {
  if (timer.mode === mode && timer.endsAt !== null) return timer
  const { min, max, step } = MINUTE_LIMITS[mode]
  const minutes = Math.min(max, Math.max(min, minutesOf(timer, mode) + direction * step))
  const changed = mode === 'focus' ? { ...timer, focusMinutes: minutes } : { ...timer, breakMinutes: minutes }
  return timer.mode === mode ? { ...changed, pausedMs: null } : changed
}

export function formatClock(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
