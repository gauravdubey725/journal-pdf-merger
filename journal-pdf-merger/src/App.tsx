import { useEffect, useRef, useState } from 'react'
import { Icon } from './components/Icon'
import journals from './config/journals.json'
import { checkSize, downloadName, formatSize } from './lib/files'
import { runJob } from './lib/run-job'

type Content = { file: File, pages: number }
type Sheet = { name: string, blob: Blob }
type Result = { url: string, filename: string, pages: number }
const explain = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.'

export default function App() {
  const [dark, setDark] = useState(() => (() => { try { return localStorage.getItem('journal-theme') === 'dark' } catch { return false } })())
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try { localStorage.setItem('journal-theme', dark ? 'dark' : 'light') } catch { /* Storage can be disabled. */ }
  }, [dark])
  const input = useRef<HTMLInputElement>(null)
  const mergeJob = useRef<AbortController | null>(null)
  const fileJob = useRef<AbortController | null>(null)
  const currentResult = useRef('')
  const dragDepth = useRef(0)
  const [subject, setSubject] = useState('')
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [sheetIssue, setSheetIssue] = useState('')
  const [content, setContent] = useState<Content | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [fileIssue, setFileIssue] = useState('')
  const [activeDrag, setActiveDrag] = useState(false)
  const [merging, setMerging] = useState(false)
  const [mergeIssue, setMergeIssue] = useState('')
  const [result, setResult] = useState<Result | null>(null)

  function forgetResult() {
    if (currentResult.current) URL.revokeObjectURL(currentResult.current)
    currentResult.current = ''
    setResult(null)
    setMergeIssue('')
  }

  useEffect(() => () => {
    mergeJob.current?.abort()
    fileJob.current?.abort()
    if (currentResult.current) URL.revokeObjectURL(currentResult.current)
  }, [])

  useEffect(() => {
    const selected = journals.find(entry => entry.name === subject)
    if (!selected) return
    const controller = new AbortController()
    const { signal } = controller
    const timer = window.setTimeout(() => {
      controller.abort()
      setSheetIssue('The journal sheet took too long to load. Select the subject again to retry.')
    }, 180_000)
    async function loadSheet() {
      try {
        const url = new URL(import.meta.env.BASE_URL + 'journals/' + encodeURIComponent(selected!.file), document.baseURI)
        const response = await fetch(url, { signal })
        if (!response.ok) throw new Error('The sheet is unavailable.')
        const blob = await response.blob()
        const checked = await runJob({ kind: 'inspect', file: blob, role: 'journal' }, signal)
        if (!signal.aborted && checked.kind === 'inspected') setSheet({ name: subject, blob })
      } catch (error) {
        if (!signal.aborted) setSheetIssue('Could not load this journal sheet. ' + explain(error) + ' Choose another subject or contact your administrator.')
      } finally { window.clearTimeout(timer) }
    }
    void loadSheet()
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [subject])

  function clearFile() {
    fileJob.current?.abort()
    fileJob.current = null
    setFile(null)
    setContent(null)
    setFileIssue('')
    forgetResult()
    if (input.current) input.current.value = ''
  }

  async function chooseFiles(files: FileList) {
    if (mergeJob.current || files.length === 0) return
    const [next, ...extra] = Array.from(files)
    clearFile()
    if (extra.length) { setFileIssue('Choose one content PDF at a time.'); return }
    const controller = new AbortController()
    fileJob.current = controller
    try {
      if (!/\.pdf$/i.test(next.name)) throw new Error('Choose a PDF file. Other file types are not supported.')
      checkSize(next.size)
      setFile(next)
      const checked = await runJob({ kind: 'inspect', file: next, role: 'content' }, controller.signal)
      if (!controller.signal.aborted && checked.kind === 'inspected') setContent({ file: next, pages: checked.pages })
    } catch (error) {
      if (!controller.signal.aborted) { setFileIssue(explain(error)); setFile(null) }
    } finally { if (fileJob.current === controller) fileJob.current = null }
  }

  async function merge() {
    if (mergeJob.current || !content || !sheet || sheet.name !== subject) return
    const controller = new AbortController()
    mergeJob.current = controller
    forgetResult()
    setMerging(true)
    try {
      const reply = await runJob({ kind: 'merge', journal: sheet.blob, content: content.file }, controller.signal)
      if (controller.signal.aborted || reply.kind !== 'merged') return
      const url = URL.createObjectURL(new Blob([reply.buffer], { type: 'application/pdf' }))
      currentResult.current = url
      setResult({ url, filename: downloadName(subject), pages: content.pages * 2 })
    } catch (error) {
      if (!controller.signal.aborted) setMergeIssue(explain(error))
    } finally {
      if (mergeJob.current === controller) { mergeJob.current = null; setMerging(false) }
    }
  }

  const ready = Boolean(sheet && sheet.name === subject && content)
  return <main className="shell">
    <header className="masthead">
      <button type="button" className="secondary theme-toggle" onClick={() => setDark(!dark)}>{dark ? "Light mode" : "Dark mode"}</button>
      <div className="mast-icon"><img src={import.meta.env.BASE_URL + 'journal.svg'} width="52" height="52" alt="" /></div>
      <h1>Journal PDF Merger</h1>
      <p>Select your journal, upload your content and download your merged PDF.</p>
    </header>
    <div className="workspace">
      <section className="step">
        <h2><span className="step-number" aria-hidden="true">1</span><label htmlFor="subject">Select subject</label></h2>
        <div className="select-wrap">
          <Icon name="book" />
          <select id="subject" value={subject} disabled={merging} aria-describedby="sheet-help" onChange={e => {
            setSheet(null); setSheetIssue(''); forgetResult(); setSubject(e.target.value)
          }}>
            <option value="">Choose a subject</option>
            {journals.map(entry => <option key={entry.name} value={entry.name}>{entry.name}</option>)}
          </select>
          <span className="chevron flex"><Icon name="down" size={17} /></span>
        </div>
        <p className="help" id="sheet-help" role="status">{subject && !sheet && !sheetIssue ? 'Checking journal sheet…' : 'Your subject’s journal sheet goes before every content page.'}</p>
        {sheetIssue && <p className="error" role="alert">{sheetIssue}</p>}
      </section>
      <section className="step">
        <h2><span className="step-number" aria-hidden="true">2</span>Upload your PDF</h2>
        <input className="file-input" type="file" ref={input} accept=".pdf,application/pdf" aria-label="Content PDF" disabled={merging}
          onChange={e => { const list = e.currentTarget.files; if (list?.length) void chooseFiles(list) }} />
        <div className={'drop-zone' + (activeDrag ? ' dragging' : '') + (file ? ' selected' : '')}
          onDragEnter={e => { e.preventDefault(); if (!merging) { dragDepth.current++; setActiveDrag(true) } }}
          onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = merging ? 'none' : 'copy' }}
          onDragLeave={e => { e.preventDefault(); if (--dragDepth.current <= 0) { dragDepth.current = 0; setActiveDrag(false) } }}
          onDrop={e => { e.preventDefault(); dragDepth.current = 0; setActiveDrag(false); void chooseFiles(e.dataTransfer.files) }}>
          {file ? <>
            <span className="file-icon"><Icon name="file" size={26} /></span>
            <div className="file-details"><strong>{file.name}</strong><span role="status">{formatSize(file.size)} · {content ? content.pages + (content.pages === 1 ? ' page' : ' pages') : 'Checking PDF…'}</span></div>
            <div className="file-actions ml-auto flex items-center gap-1"><button className="secondary" disabled={merging} onClick={() => input.current?.click()}>Replace</button>
            <button className="remove" disabled={merging} aria-label="Remove PDF" onClick={clearFile}><Icon name="close" size={18} /></button></div>
          </> : <>
            <span className="upload-icon"><Icon name="upload" size={24} /></span>
            <strong>{activeDrag ? 'Drop to select this file' : 'Drag and drop your PDF here'}</strong>
            <span className="limits">PDF only · Up to 100 MB</span>
            <button type="button" className="secondary browse" onClick={() => input.current?.click()}><Icon name="folder" size={16} />Browse Files</button>
          </>}
        </div>
        {fileIssue && <p className="error" role="alert">{fileIssue}</p>}
      </section>
      <section className="action-bar" aria-label="Merge and download">
        <div className="action-description" role="status">
          <span className="action-label"><Icon name={result ? 'check' : 'layers'} size={17} />{result ? 'Your PDF is ready' : 'Merged document'}</span>
          <span>{result ? result.pages + ' pages · Ready to download' : content ? content.pages + ' content ' + (content.pages === 1 ? 'page' : 'pages') + ' → ' + content.pages * 2 + ' final pages' : 'Journal sheet + content, page by page'}</span>
        </div>
        {result ? <a className="primary" download={result.filename} href={result.url}><Icon name="download" size={18} />Download PDF</a> :
          <button className="primary" disabled={!ready || merging} onClick={merge} aria-busy={merging}>
            {merging ? <span className="spinner" /> : <Icon name="merge" size={18} />}{merging ? 'Merging…' : 'Merge PDF'}
          </button>}
      </section>
      {mergeIssue && <p className="error merge-error" role="alert">{mergeIssue}</p>}
    </div>
    <footer><div className="privacy"><Icon name="lock" size={15} /><span>Your PDFs stay on your device.</span></div><p className="privacy"><strong>Fueled by her love.</strong></p></footer>
  </main>
}
