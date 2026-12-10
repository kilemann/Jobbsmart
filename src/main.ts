import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { installGlobalErrorHandlers, logError } from './lib/errorLog'
import { applyTheme, watchSystemTheme } from './lib/theme'
import './styles/main.css'

installGlobalErrorHandlers()
applyTheme()
watchSystemTheme()

const app = createApp(App)
app.config.errorHandler = (err, _instance, info) => {
  logError(err instanceof Error ? err.message : String(err), `vue:${info}`)
  console.error(err)
}
app.use(createPinia())
app.use(router)
app.mount('#app')
