import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import AppDialogHost from './components/AppDialogHost'
import { initI18n } from './lib/i18n'
import './styles.css'

void initI18n()

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
    {/* 挂在最外层，欢迎页/加载中也用应用内弹窗 */}
    <AppDialogHost />
  </React.StrictMode>
)
