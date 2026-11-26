import { Repeat2 } from 'lucide-react'

interface RecurringButtonProps {
  label: string
  // Số quy tắc đang bật; undefined thì chưa có dữ liệu nên không vẽ huy hiệu.
  count?: number
  onClick: () => void
}

// Nút mở modal Việc lặp lại (SPEC §6.3, §9): viên thuốc xanh nhạt viền mực, huy hiệu số tròn xanh đậm.
// Dùng chung ở Hôm nay và Kế hoạch tuần để hai nơi luôn giống nhau.
export function RecurringButton({ label, count, onClick }: RecurringButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className="sketch flex min-h-11 cursor-pointer items-center gap-1.5 bg-accent-tint px-3 text-sm font-bold text-primary-ink hover:brightness-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <Repeat2 size={16} aria-hidden="true" />
      {label}
      {count !== undefined && (
        <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1.5 text-xs leading-5 text-white">
          {count}
        </span>
      )}
    </button>
  )
}
