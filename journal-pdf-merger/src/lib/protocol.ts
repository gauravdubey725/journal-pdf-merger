export type Job = { kind: 'inspect', file: Blob, role: 'journal' | 'content' }
  | { kind: 'merge', journal: Blob, content: File }

export type Reply = { kind: 'inspected', pages: number }
  | { kind: 'merged', buffer: ArrayBuffer }
  | { kind: 'error', message: string }
