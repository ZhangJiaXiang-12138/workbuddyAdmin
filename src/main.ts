/**
 * ============================================================
 * 应用入口
 * ------------------------------------------------------------
 * 按顺序装配：
 *   1. Element Plus 组件库 + 图标 + 中文语言包
 *   2. Pinia 状态管理
 *   3. Vue Router 路由
 *   4. 全局样式
 * ============================================================
 */
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import 'element-plus/dist/index.css'
import './styles/index.css'

import App from './App.vue'
import router from './router'

const app = createApp(App)

// 注册所有 Element Plus 图标，模板里可直接用 <el-icon><User /></el-icon>
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(createPinia())
app.use(router)
// 传入 zhCn 让分页、日期选择器等组件显示中文
app.use(ElementPlus, { locale: zhCn })

app.mount('#app')
