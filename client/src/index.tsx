import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import './styles/markdown.css';

import './i18n/config'
import { registerDopameActions } from './dopame/actions'

// Dopame: hand the declared actions (acde.config.jsonc "actions") to the system agent.
void registerDopameActions()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)