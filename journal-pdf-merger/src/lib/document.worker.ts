import { mergeJournal, readPdf } from './pdf.ts'
import { checkSize } from './files.ts'
import type { Job, Reply } from './protocol'

async function bytes(file: Blob) {
  checkSize(file.size)
  return new Uint8Array(await file.arrayBuffer())
}

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  try {
    if (data.kind === 'inspect') {
      const doc = await readPdf(await bytes(data.file), data.role)
      self.postMessage({ kind: 'inspected', pages: doc.getPageCount() } satisfies Reply)
    } else {
      const journal = await bytes(data.journal)
      const content = await bytes(data.content)
      const output = await mergeJournal(journal, content)
      const buffer = output.buffer as ArrayBuffer
      self.postMessage({ kind: 'merged', buffer } satisfies Reply, { transfer: [buffer] })
    }
  } catch (error) {
    self.postMessage({ kind: 'error', message: error instanceof Error ? error.message : 'Could not process this PDF.' } satisfies Reply)
  }
}
