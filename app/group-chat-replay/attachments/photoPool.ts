import { isLightDevice } from './lightDevice'
import type { PhotoRequest, PhotoResponse } from '../worker/photo.worker'

type Job = {
  request: PhotoRequest
  resolve: (blob: Blob) => void
  reject: (error: Error) => void
}

const jobs = new Map<number, Job>()
const queue: Job[] = []
const idle: Worker[] = []
const working = new Map<Worker, number>()
let started = 0
let nextId = 1

// The graphics hardware does most of the work, so more workers than this only wait in line.
const poolSize = () =>
  isLightDevice() ? 2 : Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 1))

const next = (worker: Worker) => {
  working.delete(worker)
  const job = queue.shift()
  if (!job) {
    idle.push(worker)
    return
  }
  jobs.set(job.request.id, job)
  working.set(worker, job.request.id)
  worker.postMessage(job.request)
}

const startWorker = () => {
  started += 1
  const worker = new Worker(new URL('../worker/photo.worker.ts', import.meta.url))
  worker.onmessage = (event: MessageEvent<PhotoResponse>) => {
    const { id, blob, error } = event.data
    const job = jobs.get(id)
    jobs.delete(id)
    if (blob) job?.resolve(blob)
    else job?.reject(new Error(error || 'Could not prepare that photo.'))
    next(worker)
  }
  worker.onerror = () => {
    const current = working.get(worker)
    working.delete(worker)
    if (current !== undefined) {
      jobs.get(current)?.reject(new Error('Could not prepare that photo.'))
      jobs.delete(current)
    }
    const at = idle.indexOf(worker)
    if (at >= 0) idle.splice(at, 1)
    worker.terminate()
    started -= 1
    if (queue.length) next(startWorker())
  }
  return worker
}

export const warmPhotoPool = () => {
  if (typeof Worker === 'undefined') return
  while (started < poolSize()) idle.push(startWorker())
}

// Moves a photo to the front of the line, if it is still waiting in it.
export const hurryPhoto = (file: Blob) => {
  const at = queue.findIndex((job) => job.request.file === file)
  if (at > 0) queue.unshift(...queue.splice(at, 1))
}

// A copy small enough to show, made off the main thread.
export const preparePhoto = (file: Blob, heic: boolean, maxEdge: number, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    if (typeof Worker === 'undefined') {
      reject(new Error('Photo conversion is unavailable.'))
      return
    }
    warmPhotoPool()
    queue.push({ request: { id: nextId, file, heic, maxEdge, quality }, resolve, reject })
    nextId += 1
    const worker = idle.pop()
    if (worker) next(worker)
  })
