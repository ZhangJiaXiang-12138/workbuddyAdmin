/**
 * ============================================================
 * 认证与账号接口（/api/v1-web/auth/*）—— 对齐后端 v0.4.0
 * ------------------------------------------------------------
 * 登录流程（新版必须两步）：
 *   1. resolve-tenant(公司全名) → 拿到 tenant_id
 *   2. login(username, password, 带 X-Tenant-ID) → 拿到 token
 *      平台入口的公司名固定为 "admin"，tenant_id 为 00001。
 *
 * 注意：后端已删除 /auth/tenants（一个账号切换多家公司）接口，
 * 登录会话绑定单一公司，跨公司必须重新登录。
 * ============================================================
 */
import request from './request'
import type {
  TenantLookup,
  LoginIn,
  TokenOut,
  RefreshIn,
  UserOut,
  PasswordChange,
  MenuTree,
  DictionaryOptions,
  HealthOut
} from '@/types'

/** 登录前查询公司：GET /api/v1-web/auth/resolve-tenant（公开） */
export function resolveTenant(tenantName: string): Promise<TenantLookup> {
  return request.get('/api/v1-web/auth/resolve-tenant', {
    params: { tenant_name: tenantName }
  })
}

/**
 * 账号密码登录：POST /api/v1-web/auth/login
 * X-Tenant-ID 由拦截器统一注入（调用前先写入 localStorage）。
 */
export function login(data: LoginIn): Promise<TokenOut> {
  return request.post('/api/v1-web/auth/login', data)
}

/**
 * 令牌续期：POST /api/v1-web/auth/refresh（v0.5.0）
 * 成功返回新的 token 对，调用方必须用新 refresh_token 替换旧值。
 */
export function refreshToken(data: RefreshIn): Promise<TokenOut> {
  return request.post('/api/v1-web/auth/refresh', data)
}

/** 当前账号：GET /api/v1-web/auth/me */
export function getMe(): Promise<UserOut> {
  return request.get('/api/v1-web/auth/me')
}

/** 退出登录：POST /api/v1-web/auth/logout */
export function logout(): Promise<void> {
  return request.post('/api/v1-web/auth/logout')
}

/** 修改密码：POST /api/v1-web/auth/change-password（成功后所有会话失效） */
export function changePassword(data: PasswordChange): Promise<void> {
  return request.post('/api/v1-web/auth/change-password', data)
}

/** 当前账号可见菜单树：GET /api/v1-web/auth/menus */
export function getMyMenus(): Promise<MenuTree[]> {
  return request.get('/api/v1-web/auth/menus')
}

/** 按编码读取业务字典选项：GET /api/v1-web/auth/dictionaries/{code}/options */
export function getDictionaryOptions(code: string): Promise<DictionaryOptions> {
  return request.get(`/api/v1-web/auth/dictionaries/${code}/options`)
}

/** 服务存活检查：GET /health/live（公开） */
export function healthLive(): Promise<HealthOut> {
  return request.get('/health/live')
}

/** 数据库就绪检查：GET /health/ready（公开） */
export function healthReady(): Promise<HealthOut> {
  return request.get('/health/ready')
}
