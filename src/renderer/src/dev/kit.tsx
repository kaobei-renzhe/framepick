import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles.css'
import { KitGallery } from './KitGallery'

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <KitGallery />
  </StrictMode>
)
