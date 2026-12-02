/**
 * ============================================================
 * Axios 请求统一封装（对齐后端 v0.4.0）
 * ------------------------------------------------------------
 * 集中处理三件事：
 *
 * 1. 【请求拦截】自动注入：
 *    - Authorization: Bearer <token>   证明"我是谁"
 *    - X-Tenant-ID: <租户 ID>          证明"我在哪家公司"
 *    v0.4.0 关键点：登录接口本身也要带 X-Tenant-ID（先 resolve-tenant 拿 ID）。
 *    平台接口固定用平台 ID（1），公司接口用登录返回的 tenant_id。
 *
 * 2. 【响应拦截】成功时返回 data，失败时统一弹错误提示。
 *    后端错误格式：{"error":{"code","message","request_id"}}
 *    message 在参数校验失败时是 [{field, message}] 数组。
 *
 * 3. 【401 处理】登录页保留业务错误提示；业务页 token 失效则清状态跳登录。
 * ============================================================
 */
import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'

/** 本地存储 key，集中定义避免硬编码写错 */
export const STORAGE_KEYS = {
  TOKEN: 'hunadmin_token',
  /** v0.5.0：一次性刷新令牌，续期后必须替换为新值 */
  REFRESH_TOKEN: 'hunadmin_refresh_token',
  TENANT_ID: 'hunadmin_tenant_id'
} as const

/** 平台固定租户 ID（后端 PLATFORM_TENANT_ID = "1"，公司租户从 2 递增） */
export const PLATFORM_TENANT_ID = '1'

/**
 * 创建 axios 实例：baseURL 留空，请求走 Vite 代理转发到后端。
 * 代理配置见 vite.config.ts（/api → http://127.0.0.1:8000）。
 */
const request = axios.create({
  baseURL: '',
  timeout: 15000
})

/** 请求拦截器：每次发请求前自动加认证头与租户头 */
request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // 平台接口强制使用平台 ID：路径标记为 /platform/ 时覆盖，
    // 避免当前是公司会话时误用公司 ID 调平台接口而被拒绝。
    const isPlatformApi = String(config.url || '').includes('/platform/')
    if (isPlatformApi) {
      config.headers['X-Tenant-ID'] = PLATFORM_TENANT_ID
    } else {
      const tenantId = localStorage.getItem(STORAGE_KEYS.TENANT_ID)
      if (tenantId) {
        config.headers['X-Tenant-ID'] = tenantId
      }
    }

    return config
  },
  (error) => Promise.reject(error)
)

/**
 * 令牌续期（v0.5.0）：用 refresh_token 换新 token 对。
 * 用独立 axios 实例调用，避免走本拦截器的 401 逻辑造成递归。
 * 全局只发起一次刷新，并发请求共享同一个 Promise。
 */
let refreshPromise: Promise<string | null> | null = null

async function doRefresh(): Promise<string | null> {
  const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)
  const tenantId = localStorage.getItem(STORAGE_KEYS.TENANT_ID)
  if (!refreshToken) return null

  try {
    // 独立实例：不经过 request 的拦截器
    const resp = await axios.post(
      '/api/v1-web/auth/refresh',
      { refresh_token: refreshToken },
      { headers: tenantId ? { 'X-Tenant-ID': tenantId } : {} }
    )
    const data = resp.data as {
      access_token: string
      refresh_token: string
    }
    // 一次性令牌：必须用新值替换旧值
    localStorage.setItem(STORAGE_KEYS.TOKEN, data.access_token)
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refresh_token)
    return data.access_token
  } catch {
    return null
  }
}

function getRefreshPromise(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

/** 带重试标记的请求配置扩展 */
type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean }

/** 响应拦截器：成功时返回 data，失败时统一提示 */
request.interceptors.response.use(
  (response) => {
    // 204 无内容响应（如删除成功）返回空对象
    if (response.status === 204) return {}
    return response.data
  },
  async (error: AxiosError<{
    detail?: string | unknown
    error?: {
      code?: string
      message?: string | Array<{ field?: string; message?: string }>
    }
  }>) => {
    const body = error.response?.data
    const detail = body?.detail
    const businessMessage = body?.error?.message
    let message = '请求失败，请稍后重试'

    if (Array.isArray(businessMessage) && businessMessage.length > 0) {
      message = businessMessage
        .map((item) => `${item.field || '参数'}：${item.message || '格式错误'}`)
        .join('；')
    } else if (typeof businessMessage === 'string') {
      message = businessMessage
    } else if (typeof detail === 'string') {
      message = detail
    } else if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { msg?: string }
      message = first?.msg ? `参数错误：${first.msg}` : '参数校验失败'
    }

    const config = error.config as RetryConfig | undefined
    const isLoginPage = window.location.pathname === '/login'
    const isRefreshApi = String(config?.url || '').includes('/auth/refresh')

    // 401 处理：
    //   - 登录页：账号密码错误，保留后端提示
    //   - refresh 接口自身 401：刷新失败，直接清登录态
    //   - 业务页：先尝试自动续期，成功则重放原请求（仅一次）
    if (error.response?.status === 401 && !isLoginPage) {
      if (isRefreshApi || config?._retried) {
        // 刷新失败或已重试过，清理登录态
        localStorage.removeItem(STORAGE_KEYS.TOKEN)
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN)
        localStorage.removeItem(STORAGE_KEYS.TENANT_ID)
        if (!isLoginPage) window.location.href = '/login'
        return Promise.reject(error)
      }

      const newToken = await getRefreshPromise()
      if (newToken && config) {
        // 续期成功：用新 token 重放原请求
        config._retried = true
        config.headers.Authorization = `Bearer ${newToken}`
        return request(config)
      }

      // 续期失败：清登录态跳登录
      message = '登录已过期，请重新登录'
      localStorage.removeItem(STORAGE_KEYS.TOKEN)
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN)
      localStorage.removeItem(STORAGE_KEYS.TENANT_ID)
      window.location.href = '/login'
    } else if (error.response?.status === 403 && !businessMessage) {
      message = '无权访问：权限不足、非公司成员，或公司已停用/到期'
    } else if (error.response?.status === 429) {
      message = '登录失败次数过多，请 15 分钟后再试'
    } else if (error.response?.status === 409 && !businessMessage) {
      message = '操作冲突：记录仍被使用或已存在'
    } else if (error.code === 'ECONNABORTED') {
      message = '请求超时，请检查后端服务是否启动'
    }

    ElMessage.error(message)
    return Promise.reject(error)
  }
)

export default request
