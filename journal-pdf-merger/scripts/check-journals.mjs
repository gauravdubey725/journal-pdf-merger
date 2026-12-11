import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { readPdf } from '../src/lib/pdf.ts'

const entries = JSON.parse(await readFile(new URL('../src/config/journals.json', import.meta.url), 'utf8'))
if (!Array.isArray(entries) || !entries.length) throw new Error('Configure at least one subject.')
const subjects = new Set()
const files = new Set()
for (const { name, file } of entries) {
  if (typeof name !== 'string' || !name.trim() || subjects.has(name.trim().toLowerCase())) {
    throw new Error('Subject names must be nonempty and unique.')
  }
  if (typeof file !== 'string' || !/^[a-zA-Z0-9][\w.-]*\.pdf$/i.test(file) || files.has(file.toLowerCase())) {
    throw new Error('Use a unique PDF filename for ' + name + '.')
  }
  subjects.add(name.trim().toLowerCase())
  files.add(file.toLowerCase())
  try { await readPdf(await readFile(resolve('public/journals', file)), 'journal') }
  catch (error) { throw new Error(name + ' (' + file + '): ' + error.message) }
}
console.log('Validated ' + entries.length + ' single-page journal sheets.')

