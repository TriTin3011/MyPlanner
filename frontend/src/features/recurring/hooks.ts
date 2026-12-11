import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { keys } from '../../api/keys'
import type { RecurringTaskDto, SaveRecurringRequest } from '../../api/types'
import { materializeRecurring } from '../today/hooks'

// Việc lặp lại (SPEC §12.2). Quy tắc nằm ở BE; FE chỉ CRUD quy tắc và nhờ BE sinh Task qua materialize.

export async function getRecurring() {
  const response = await api.get<RecurringTaskDto[]>('/recurring')
  return response.data
}

export function useRecurring() {
  return useQuery({ queryKey: keys.recurring, queryFn: getRecurring })
}

export async function createRecurring(request: SaveRecurringRequest) {
  const response = await api.post<RecurringTaskDto>('/recurring', request)
  return response.data
}

// `today` gửi qua query để BE dọn việc tương lai chưa xong mà lịch mới không còn khớp (SPEC §12.2).
export async function updateRecurring(today: string, { id, request }: { id: string; request: SaveRecurringRequest }) {
  const response = await api.put<RecurringTaskDto>(`/recurring/${id}`, request, { params: { today } })
  return response.data
}

// Xoá quy tắc: BE xoá luôn việc từ `today` trở đi chưa xong; việc ngày đã qua và việc đã xong giữ làm lịch sử.
export async function deleteRecurring(today: string, id: string) {
  await api.delete(`/recurring/${id}`, { params: { today } })
}

// Sau mỗi thay đổi quy tắc: sinh Task cho hôm nay..+7 rồi làm mới danh sách quy tắc và mọi màn có Task.
function useRecurringMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>, today: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: TInput) => {
      const result = await mutationFn(input)
      await materializeRecurring(today)
      return result
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.recurring }),
        queryClient.invalidateQueries({ queryKey: keys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: keys.tasks.all }),
        queryClient.invalidateQueries({ queryKey: keys.stats.all }),
      ]),
  })
}

export function useCreateRecurring(today: string) {
  return useRecurringMutation(createRecurring, today)
}

export function useUpdateRecurring(today: string) {
  return useRecurringMutation(
    (input: { id: string; request: SaveRecurringRequest }) => updateRecurring(today, input),
    today,
  )
}

export function useDeleteRecurring(today: string) {
  return useRecurringMutation((id: string) => deleteRecurring(today, id), today)
}

export async function reorderRecurring(ids: string[]) {
  await api.put('/recurring/reorder', { ids })
}

// Kéo thả trong modal: xếp lại ngay trong cache (optimistic), lỗi thì trả bản cũ, xong thì làm mới từ BE.
// Thứ tự chỉ ảnh hưởng danh sách quy tắc, không đổi Task đã sinh, nên không cần materialize.
export function useReorderRecurring() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reorderRecurring,
    onMutate: async (ids: string[]) => {
      await queryClient.cancelQueries({ queryKey: keys.recurring })
      const previous = queryClient.getQueryData<RecurringTaskDto[]>(keys.recurring)
      if (previous) {
        const byId = new Map(previous.map((r) => [r.id, r]))
        const next = ids.flatMap((id, order) => {
          const rule = byId.get(id)
          return rule ? [{ ...rule, order }] : []
        })
        queryClient.setQueryData<RecurringTaskDto[]>(keys.recurring, next)
      }
      return { previous }
    },
    onError: (_error, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(keys.recurring, context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.recurring }),
  })
}
