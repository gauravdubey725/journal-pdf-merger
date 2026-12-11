import { EncryptedPDFError, PDFDocument, PDFName } from 'pdf-lib'

import { checkSize } from './files.ts'

export const MAX_PAGES = 2000
export type Role = 'content' | 'journal'

export async function readPdf(bytes: Uint8Array, role: Role) {
  checkSize(bytes.byteLength)
  const decoder = new TextDecoder('ascii')
  if (!/^%PDF-\d\.\d/.test(decoder.decode(bytes.subarray(0, 8)))) {
    throw new Error('This file is not a PDF. Choose a file exported as PDF.')
  }
  if (!decoder.decode(bytes.subarray(-4096)).includes('%%EOF')) {
    throw new Error('This PDF appears incomplete. Export a fresh copy and try again.')
  }
  let document: PDFDocument
  let count: number
  try {
    document = await PDFDocument.load(bytes, { throwOnInvalidObject: true, updateMetadata: false })
    if (!document.catalog || !document.catalog.get(PDFName.of('Pages'))) throw new Error()
    const pages = document.getPages()
    count = pages.length
    if (count !== document.catalog.Pages().Count().asNumber()) throw new Error()
    for (const page of pages) {
      const { width, height } = page.getSize()
      if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error()
    }
  } catch (error) {
    // The ES5 build of pdf-lib can return a plain Error for this subclass.
    if (error instanceof EncryptedPDFError || (error instanceof Error && error.message === new EncryptedPDFError().message)) {
      throw new Error('This PDF is password-protected. Choose an unlocked copy.')
    }
    throw new Error('This PDF could not be read. It may be damaged. Export a fresh copy and try again.')
  }
  if (role === 'journal' && count !== 1) throw new Error('The journal sheet must contain exactly one page.')
  if (count === 0) throw new Error('This PDF has no pages. Choose another PDF.')
  if (count > MAX_PAGES) throw new Error('Choose a PDF with 2,000 pages or fewer.')
  return document
}

export async function mergeJournal(journalBytes: Uint8Array, contentBytes: Uint8Array) {
  // Load the content into a private working document. Its existing pages, streams,
  // resource dictionaries and catalog remain part of the same PDF object graph.
  const content = await readPdf(contentBytes, 'content')
  const journal = await readPdf(journalBytes, 'journal')
  const count = content.getPageCount()
  // One copier shares the sheet's fonts and images across distinct page objects.
  const sheets = await content.copyPages(journal, Array<number>(count).fill(0))
  for (let index = 0; index < count; index++) content.insertPage(index * 2, sheets[index])
  if (content.getPageCount() !== count * 2) throw new Error('The output page count could not be verified.')
  return content.save({ addDefaultPage: false, updateFieldAppearances: false })
}
