// Âm thanh "ting" khi đánh dấu xong một việc. Tự tổng hợp bằng Web Audio (hai nốt đi lên) thay vì tải file
// mp3: không thêm tài nguyên mạng, không vướng bản quyền, và PWA offline vẫn kêu được.
let shared: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null
  // Dùng chung một AudioContext: trình duyệt giới hạn số context, tạo mới mỗi lần tick sẽ bị chặn dần.
  shared ??= new window.AudioContext()
  return shared
}

export function playCompleteSound() {
  try {
    const audio = getContext()
    if (!audio) return
    // Context có thể đang "suspended" (chưa có thao tác người dùng); lần tick là một thao tác nên resume được.
    if (audio.state === 'suspended') void audio.resume()
    const start = audio.currentTime
    // Hai nốt C6 → G6, nốt sau chồng nhẹ lên nốt trước cho nghe như tiếng chuông nhỏ.
    ;[
      { freq: 1046.5, at: 0 },
      { freq: 1568, at: 0.09 },
    ].forEach(({ freq, at }) => {
      const gain = audio.createGain()
      gain.connect(audio.destination)
      gain.gain.setValueAtTime(0.0001, start + at)
      gain.gain.exponentialRampToValueAtTime(0.16, start + at + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + 0.35)
      const tone = audio.createOscillator()
      tone.type = 'sine'
      tone.frequency.value = freq
      tone.connect(gain)
      tone.start(start + at)
      tone.stop(start + at + 0.36)
    })
  } catch {
    // Trình duyệt chặn âm thanh thì bỏ qua: việc vẫn được đánh dấu xong bình thường.
  }
}
