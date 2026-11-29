/**
 * ============================================================
 * 用户状态仓库（Pinia）—— 对齐后端 v0.4.0
 * ------------------------------------------------------------
 * 全局保存：
 *   1. token        —— 登录凭证（持久化到 localStorage）
 *   2. tenantId     —— 登录会话绑定的公司 ID（不可运行时切换）
 *   3. userInfo     —— 当前账号（含 identity 身份）
 *   4. permissions  —— 当前账号在公司内的权限编码
 *   5. menus        —— 后端返回的可见菜单树（动态侧边栏）
 *
 * v0.4.0 关键变化：
 *   - 登录分两步：先 resolve-tenant(公司名) 拿 tenant_id，再登录。
 *   - 已删除 /auth/tenants：没有"一个账号切换多家公司"，
 *     换公司必须重新走登录流程（logout → login）。
 *   - is_platform_admin 改为 identity 字符串判断。
 * ============================================================
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi, tenantApi } from '@/api'
import { STORAGE_KEYS, PLATFORM_TENANT_ID } from '@/api/request'
import type {
  UserOut,
  PermissionCode,
  MenuTree,
  Identity,
  TenantLookup
} from '@/types'

export const useUserStore = defineStore('user', () => {
  /* -------------------- 状态 -------------------- */

  /** 登录 token，从 localStorage 恢复 */
  const token = ref<string>(localStorage.getItem(STORAGE_KEYS.TOKEN) || '')

  /** 登录会话绑定的公司 ID（从 localStorage 恢复） */
  const tenantId = ref<string>(
    localStorage.getItem(STORAGE_KEYS.TENANT_ID) || ''
  )

  /** 当前账号资料 */
  const userInfo = ref<UserOut | null>(null)

  /** 当前账号权限编码（租户权限；平台账号为空） */
  const permissions = ref<PermissionCode[]>([])

  /** 当前账号可见菜单树（后端按身份/套餐/角色过滤后的结果） */
  const menus = ref<MenuTree[]>([])

  /** 菜单是否已经拉取过（区分"还没加载"和"平台没分配任何菜单"） */
  const menusLoaded = ref(false)

  /* -------------------- 计算属性 -------------------- */

  const isLogged = computed(() => !!token.value)

  /** 平台管理员：身份字符串判断 */
  const isPlatformAdmin = computed(
    () => userInfo.value?.identity === ('平台管理员' as Identity)
  )

  /** 公司所有者（后端叫"租户管理"） */
  const isTenantOwner = computed(
    () => userInfo.value?.identity === ('租户管理' as Identity)
  )

  /** 当前公司名（登录后由 token / me 返回） */
  const tenantName = computed(() => userInfo.value?.tenant_name || '')

  /**
   * 套餐分配给当前公司（或平台）的全部可点击页面路径。
   * v0.6.1：后端菜单严格等于套餐范围，前端不再有"默认页面"概念，
   * 所有跳转都应以此集合为准。
   */
  const assignedPaths = computed(() => {
    const paths = new Set<string>()
    const walk = (nodes: MenuTree[]) => {
      for (const node of nodes) {
        if (!node.is_active) continue
        if (node.type === 'menu' && node.route_path) paths.add(node.route_path)
        if (node.children?.length) walk(node.children)
      }
    }
    walk(menus.value)
    return paths
  })

  /** 套餐内第一个可访问页面，作为登录后的落地页 */
  const homePath = computed(() => {
    let found = ''
    const walk = (nodes: MenuTree[]): boolean => {
      for (const node of nodes) {
        if (!node.is_active) continue
        if (node.type === 'menu' && node.route_path) {
          found = node.route_path
          return true
        }
        if (node.children?.length && walk(node.children)) return true
      }
      return false
    }
    walk(menus.value)
    return found
  })

  /** 某个页面是否在套餐分配范围内 */
  function hasMenuPath(path: string): boolean {
    return assignedPaths.value.has(path)
  }

  /**
   * 是否拥有某权限码。
   * v0.6.0：所有者权限同样来自套餐（后端 /tenant/my-permissions 返回），
   * 不再默认拥有全部权限，否则会出现按钮可见但接口返回 403。
   * 平台账号不自动获得公司内权限。
   */
  function hasPerm(code: PermissionCode): boolean {
    if (isPlatformAdmin.value) return false
    return permissions.value.includes(code)
  }

  /* -------------------- 动作 -------------------- */

  /**
   * 登录（新版两步）：
   *   1. resolve-tenant(公司全名)  → tenant_id
   *   2. login(username, password)  → token（请求头带 tenant_id）
   *   3. 拉当前账号与权限、菜单
   *
   * @param tenantName 公司全名，平台入口填 "admin"
   */
  async function login(tenantName: string, username: string, password: string) {
    // 第一步：查询公司，拿到 tenant_id 并写入本地（请求拦截器会读它加头）
    const lookup: TenantLookup = await authApi.resolveTenant(tenantName.trim())
    localStorage.setItem(STORAGE_KEYS.TENANT_ID, lookup.tenant_id)
    tenantId.value = lookup.tenant_id

    // 第二步：登录拿 token
    const res = await authApi.login({ username, password })
    token.value = res.access_token
    localStorage.setItem(STORAGE_KEYS.TOKEN, res.access_token)
    // v0.5.0：保存一次性刷新令牌
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, res.refresh_token)

    // 后端返回的 tenant_id 为准，确保与会话绑定一致
    tenantId.value = res.tenant_id
    localStorage.setItem(STORAGE_KEYS.TENANT_ID, res.tenant_id)

    // 第三步：必须先拿用户资料确认身份，再决定是否拉租户权限。
    // 平台账号的会话不属于任何公司，调 /tenant/my-permissions 会 403。
    await fetchUserInfo()
    await Promise.all([fetchPermissions(), fetchMenus()])
  }

  /** 拉取当前账号资料 */
  async function fetchUserInfo() {
    userInfo.value = await authApi.getMe()
  }

  /** 拉取权限编码（平台账号不适用，直接清空） */
  async function fetchPermissions() {
    // 平台账号或平台 ID（00001）都不能调租户接口，否则 403
    if (
      isPlatformAdmin.value ||
      !tenantId.value ||
      tenantId.value === PLATFORM_TENANT_ID
    ) {
      permissions.value = []
      return
    }
    try {
      permissions.value = await tenantApi.getMyPermissions()
    } catch {
      permissions.value = []
    }
  }

  /** 拉取可见菜单树（动态侧边栏数据源） */
  async function fetchMenus() {
    try {
      menus.value = await authApi.getMyMenus()
    } catch {
      menus.value = []
    } finally {
      // 无论成功失败都算"加载过"，避免空套餐被当成"还没加载"
      menusLoaded.value = true
    }
  }

  /** 刷新页面后恢复登录态：补齐内存里丢失的用户、权限、菜单 */
  async function restore() {
    if (!token.value || !tenantId.value) return
    // 同样先确认身份，再拉权限，避免平台账号误调租户接口
    await fetchUserInfo()
    await Promise.all([fetchPermissions(), fetchMenus()])
  }

  /** 退出登录：清后端会话 + 清本地所有状态 */
  async function logout() {
    try {
      await authApi.logout()
    } catch {
      // token 已过期时后端登出会失败，本地状态照样要清
    } finally {
      token.value = ''
      tenantId.value = ''
      userInfo.value = null
      permissions.value = []
      menus.value = []
      menusLoaded.value = false
      localStorage.removeItem(STORAGE_KEYS.TOKEN)
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN)
      localStorage.removeItem(STORAGE_KEYS.TENANT_ID)
    }
  }

  return {
    token,
    tenantId,
    userInfo,
    permissions,
    menus,
    menusLoaded,
    isLogged,
    isPlatformAdmin,
    isTenantOwner,
    tenantName,
    assignedPaths,
    homePath,
    hasMenuPath,
    hasPerm,
    login,
    logout,
    restore,
    fetchUserInfo,
    fetchPermissions,
    fetchMenus,
    PLATFORM_TENANT_ID
  }
})
