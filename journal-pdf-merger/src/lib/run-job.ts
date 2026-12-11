import type { Job, Reply } from './protocol'

export function runJob(job: Job, signal: AbortSignal): Promise<Exclude<Reply, { kind: 'error' }>> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted()
    const worker = new Worker(new URL('./document.worker.ts', import.meta.url), { type: 'module' })
    const dispose = () => {
      window.clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      worker.terminate()
    }
    const fail = (error: Error) => { dispose(); reject(error) }
    const cancel = () => fail(new DOMException('Cancelled', 'AbortError'))
    const timer = window.setTimeout(() => fail(new Error('This PDF took too long to process on this device. Try a smaller PDF.')), 180_000)
    signal.addEventListener('abort', cancel, { once: true })
    worker.onerror = () => fail(new Error('PDF processing stopped. Reload the page and try again, or use a smaller PDF.'))
    worker.onmessageerror = () => fail(new Error('Could not read the processing result. Try again.'))
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      dispose()
      if (data.kind === 'error') reject(new Error(data.message))
      else resolve(data)
    }
    try { worker.postMessage(job) } catch { fail(new Error('Could not start PDF processing on this device.')) }
  })
}
