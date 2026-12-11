export const MAX_BYTES = 100 * 1024 * 1024

export function checkSize(size: number) {
  if (size === 0) throw new Error('This file is empty. Choose a PDF with at least one page.')
  if (size > MAX_BYTES) throw new Error('This file exceeds 100 MB. Choose a smaller PDF.')
}

export function downloadName(subject: string) {
  const name = subject.normalize('NFKC').trim().replace(/[^\p{L}\p{M}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '')
  return (name || 'Subject') + '_Merged_Journal.pdf'
}

export function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? Math.max(1, Math.ceil(bytes / 1024)) + ' KB' : (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}
