import { changeEntry, markMealEaten } from '../diary/diaryApi.ts'
import { ApiError, NetworkError } from '../http.ts'
import { reloadAllResources } from '../useAsyncResource.ts'
import { recordWeight } from '../weight/weightApi.ts'

export type PendingWrite =
  | { kind: 'entry-eaten'; date: string; entryId: string; eaten: boolean }
  | { kind: 'meal-eaten'; date: string; mealName: string; eaten: boolean }
  | { kind: 'weight'; date: string; kilograms: number }

type QueuedWrite = PendingWrite & { id: string }

const STORAGE_KEY = 'lyra:pending-writes'
const PERSONAL_CACHES = ['lyra-api', 'lyra-avatar']

const refusals = new Map<string, ApiError>()
let flushing: Promise<unknown> = Promise.resolve()

export function pendingWrites(): PendingWrite[] {
  return queued()
}

function queued(): QueuedWrite[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as QueuedWrite[]
}

function store(writes: QueuedWrite[]) {
  if (writes.length === 0) localStorage.removeItem(STORAGE_KEY)
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(writes))
}

function targetOf(write: PendingWrite): string {
  if (write.kind === 'entry-eaten') return `entry:${write.entryId}`
  if (write.kind === 'meal-eaten') return `meal:${write.date}:${write.mealName}`
  return `weight:${write.date}`
}

function dropWhere(isDropped: (write: QueuedWrite) => boolean) {
  store(queued().filter((write) => !isDropped(write)))
}

function send(write: PendingWrite): Promise<unknown> {
  if (write.kind === 'entry-eaten') return changeEntry(write.entryId, { eaten: write.eaten })
  if (write.kind === 'meal-eaten') return markMealEaten(write.date, write.mealName, write.eaten)
  return recordWeight(write.date, write.kilograms)
}

export async function writeOrQueue(write: PendingWrite): Promise<void> {
  const id = crypto.randomUUID()
  dropWhere((queuedWrite) => targetOf(queuedWrite) === targetOf(write))
  store([...queued(), { ...write, id }])
  await sendQueued()
  const refusal = refusals.get(id)
  refusals.delete(id)
  if (refusal) throw refusal
}

export function cancelPendingWeight(date: string) {
  dropWhere((write) => write.kind === 'weight' && write.date === date)
}

function sendQueued(): Promise<boolean> {
  const run = flushing.then(sendAll, sendAll)
  flushing = run.catch(() => false)
  return run
}

export async function flushPendingWrites(): Promise<void> {
  if (await sendQueued()) reloadAllResources()
}

async function sendAll(): Promise<boolean> {
  let hasQueueChanged = false
  for (let write = queued()[0]; write; write = queued()[0]) {
    try {
      await send(write)
    } catch (cause) {
      if (cause instanceof NetworkError) break
      if (!(cause instanceof ApiError)) throw cause
      if (cause.status >= 500) break
      refusals.set(write.id, cause)
    }
    const sentId = write.id
    dropWhere((queuedWrite) => queuedWrite.id === sentId)
    hasQueueChanged = true
  }
  return hasQueueChanged
}

export async function forgetOfflineData() {
  store([])
  refusals.clear()
  if ('caches' in window) await Promise.all(PERSONAL_CACHES.map((name) => caches.delete(name)))
}
