const paths = {
  book: 'M3 4.5c3.5-1.1 6.5-.6 9 1.2 2.5-1.8 5.5-2.3 9-1.2v14c-3.5-1.1-6.5-.6-9 1.2-2.5-1.8-5.5-2.3-9-1.2z M12 6v13',
  down: 'm7 10 5 5 5-5',
  upload: 'M12 16V3m-5 5 5-5 5 5 M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  folder: 'M3 8V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  merge: 'M3 6h5l5 6h8 M3 18h5l3-4 M16 7l5 5-5 5',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3 M5 10h14v11H5z M12 14v3',
  download: 'M12 3v12m-5-5 5 5 5-5 M4 16v4h16v-4',
  file: 'M5 2h9l5 5v15H5z M14 2v6h5 M8 13h8 M8 17h6',
  layers: 'm3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  check: 'm4 12 5 5L20 6',
  close: 'm6 6 12 12M18 6 6 18',
}
export function Icon({ name, size = 20 }: { name: keyof typeof paths, size?: number }) {
  return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}
