type HeicJob = {
  id: number
  buffer: ArrayBuffer
  maxEdge: number
  quality: number
  resolve: (blob: Blob) => void
  reject: (error: Error) => void
}

type HeicResponse = {
  id: number
  blob?: Blob
  error?: string
}

const jobs = new Map<number, HeicJob>()
const queue: HeicJob[] = []
const idle: Worker[] = []
const busy = new Map<Worker, number>()
const workers: Worker[] = []
let nextId = 1
let started = false

const poolSize = () => {
  const cores = navigator.hardwareConcurrency || 4
  const compact = window.matchMedia('(max-width: 550px)').matches
  return Math.max(2, Math.min(compact ? 3 : 6, Math.max(2, cores - 1)))
}

const assign = (worker: Worker, job: HeicJob) => {
  jobs.set(job.id, job)
  busy.set(worker, job.id)
  worker.postMessage(
    { id: job.id, buffer: job.buffer, maxEdge: job.maxEdge, quality: job.quality },
    [job.buffer]
  )
}

const pump = (worker: Worker) => {
  busy.delete(worker)
  const next = queue.shift()
  if (next) assign(worker, next)
  else idle.push(worker)
}

const createWorker = () => {
  const worker = new Worker('/group-chat-wrapped/heic.worker.js')
  worker.onmessage = (event: MessageEvent<HeicResponse>) => {
    const job = jobs.get(event.data.id)
    jobs.delete(event.data.id)
    if (job) {
      if (event.data.blob) job.resolve(event.data.blob)
      else job.reject(new Error(event.data.error || 'Could not convert that photo.'))
    }
    pump(worker)
  }
  worker.onerror = () => {
    const jobId = busy.get(worker)
    if (jobId != null) {
      const job = jobs.get(jobId)
      jobs.delete(jobId)
      job?.reject(new Error('Could not convert that photo.'))
    }
    const index = workers.indexOf(worker)
    if (index >= 0) workers.splice(index, 1)
    const idleIndex = idle.indexOf(worker)
    if (idleIndex >= 0) idle.splice(idleIndex, 1)
    busy.delete(worker)
    worker.terminate()
    pump(createWorker())
  }
  workers.push(worker)
  idle.push(worker)
  return worker
}

export const warmHeicPool = () => {
  if (typeof Worker === 'undefined' || started) return
  started = true
  const count = poolSize()
  for (let index = 0; index < count; index += 1) createWorker()
}

export const convertHeicForDisplay = async (file: Blob, maxEdge = 1400, quality = 0.78) => {
  warmHeicPool()
  if (!workers.length) throw new Error('Photo conversion is unavailable.')
  const buffer = await file.arrayBuffer()
  return new Promise<Blob>((resolve, reject) => {
    const job: HeicJob = { id: nextId, buffer, maxEdge, quality, resolve, reject }
    nextId += 1
    const worker = idle.pop()
    if (worker) assign(worker, job)
    else queue.push(job)
  })
}
