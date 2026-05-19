import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import { createPinia } from 'pinia'
import router from './router'
import { warmUpModels } from './utils/faceRecognition'

const app = createApp(App)
app.use(createPinia())
app.use(router)

app.mount('#app')

if (typeof window !== 'undefined') {
  warmUpModels().catch(err => {
    console.warn('Face model preload skipped:', err)
  })
}
