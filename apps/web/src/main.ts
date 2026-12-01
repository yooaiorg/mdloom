import { createApp } from 'vue'
import { createPinia } from 'pinia'

import 'vant/es/toast/style'
import 'vant/es/dialog/style'

import '@/assets/main.scss'
import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
