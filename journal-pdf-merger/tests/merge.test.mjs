import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PDFDocument, PDFName, PDFArray, decodePDFRawStream, degrees } from 'pdf-lib'
import { mergeJournal, readPdf } from '../src/lib/pdf.ts'
import { MAX_BYTES, checkSize, downloadName } from '../src/lib/files.ts'

const journal = await readFile(new URL('../public/journals/compiler-design.pdf', import.meta.url))
async function contentBytes(count) {
  const doc = await PDFDocument.create()
  for (let i = 0; i < count; i++) {
    const page = doc.addPage(i % 2 ? [600, 330 + i] : [350, 580 + i])
    page.setRotation(degrees(i % 4 * 90))
    page.setCropBox(5, 6, page.getWidth() - 10, page.getHeight() - 12)
    page.drawText('Practical assignment page ' + (i + 1), { x: 16, y: 180 })
  }
  return doc.save({ addDefaultPage: false })
}
function fingerprint(page) {
  const contents = page.node.Contents()
  const streams = contents instanceof PDFArray ? contents.asArray().map(ref => page.doc.context.lookup(ref)) : [contents]
  return {
    streams: streams.filter(Boolean).map(stream => Buffer.from(decodePDFRawStream(stream).decode()).toString('base64')),
    media: page.getMediaBox(), crop: page.getCropBox(), rotation: page.getRotation().angle,
  }
}
for (const count of [1, 2, 4, 5, 10, 25, 250]) {
  test(count + ' content pages retain their streams, dimensions, crop and rotation in exact order', async () => {
    const bytes = await contentBytes(count)
    const original = Buffer.from(bytes)
    const input = await PDFDocument.load(bytes)
    const output = await PDFDocument.load(await mergeJournal(journal, bytes))
    const sheet = fingerprint((await PDFDocument.load(journal)).getPage(0))
    assert.equal(output.getPageCount(), 2 * count)
    assert.equal(new Set(output.getPages().map(page => page.ref.toString())).size, 2 * count)
    for (let i = 0; i < count; i++) {
      assert.deepEqual(fingerprint(output.getPage(2 * i)), sheet)
      assert.deepEqual(fingerprint(output.getPage(2 * i + 1)), fingerprint(input.getPage(i)))
    }
    assert.deepEqual(Buffer.from(bytes), original)
  })
}
test('rejects empty, oversized, renamed, damaged, truncated and zero-page PDFs', async () => {
  assert.throws(() => checkSize(MAX_BYTES + 1), /100 MB/)
  for (const [bytes, pattern] of [
    [new Uint8Array(), /empty/], [Buffer.from('PK fake.pdf'), /not a PDF/],
    [Buffer.from('%PDF-1.7\n%%EOF'), /damaged/],
    [(await contentBytes(1)).subarray(0, -20), /incomplete/],
    [await contentBytes(0), /no pages/],
  ]) await assert.rejects(readPdf(bytes, 'content'), pattern)
})
test('rejects a password-protected file and a journal with multiple pages', async () => {
  const locked = await readFile(new URL('./fixtures/locked.pdf', import.meta.url))
  await assert.rejects(readPdf(locked, 'content'), /password-protected/)
  await assert.rejects(mergeJournal(await contentBytes(2), await contentBytes(1)), /exactly one page/)
})
test('preserves embedded image bytes and content catalog entries', async () => {
  const doc = await PDFDocument.create()
  const page = doc.addPage([450, 300])
  const image = await doc.embedPng('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO2WZQAAAABJRU5ErkJggg==')
  page.drawImage(image, { x: 20, y: 30, width: 40, height: 40 })
  doc.catalog.set(PDFName.of('Lang'), doc.context.obj('en'))
  const before = await doc.save()
  const output = await PDFDocument.load(await mergeJournal(journal, before))
  assert.deepEqual(fingerprint(output.getPage(1)), fingerprint((await PDFDocument.load(before)).getPage(0)))
  assert.deepEqual(output.context.lookup(image.ref).getContents(), doc.context.lookup(image.ref).getContents())
  assert.equal(String(output.catalog.get(PDFName.of('Lang'))), '/en')
})
test('creates predictable filenames, including non-Latin subjects', () => {
  assert.equal(downloadName('Computer Science'), 'Computer_Science_Merged_Journal.pdf')
  assert.equal(downloadName('गणित / II'), 'गणित_II_Merged_Journal.pdf')
})

