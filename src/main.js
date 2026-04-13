/** Démarre l’app Vue : Pinia + Router, puis montage dans #app (index.html) */
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import './asset/style.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
