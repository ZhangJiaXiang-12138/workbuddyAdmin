import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

/**
 * Vite 构建配置
 *
 * 关键设计：
 * 1. server.proxy —— 开发时把 /api 和 /health 请求转发到后端 8000 端口，
 *    这样前端代码里只写相对路径（如 /api/v1/auth/login），
 *    浏览器访问的是同源地址，不会有跨域（CORS）问题。
 * 2. @ 路径别名 —— 代码里用 @/api 代替 ../../../api，路径更清晰。
 */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    proxy: {
      // 后端 API 与健康检查都走代理
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true
      },
      '/health': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true
      }
    }
  }
})
