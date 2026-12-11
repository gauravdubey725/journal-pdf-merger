import { createRoot } from 'react-dom/client'
import App from './App'
import './style.css'

const container = document.getElementById('root')!
let root = createRoot(container)
root.render(<App />)
window.addEventListener('pagehide', () => root.unmount())
window.addEventListener('pageshow', event => {
  if (event.persisted) { root = createRoot(container); root.render(<App />) }
})
