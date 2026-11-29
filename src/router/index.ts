/**
 * ============================================================
 * 路由配置（对齐后端 v0.4.0 菜单 route_path）
 * ------------------------------------------------------------
 * 路径与后端菜单树保持一致，例如：
 *   工作台 /dashboard、成员 /tenant/member、平台菜单 /platform/menu
 * 这样后端 /auth/menus 返回的 route_path 能直接当路由用。
 *
 * 注意：侧边栏是"动态菜单"（从 /auth/menus 拉取），
 * 这里的路由表只负责"页面组件注册 + 访问守卫"，不再生成菜单。
 * ============================================================
 */
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

/** 路由元信息扩展 */
declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    /** 仅平台管理员可访问 */
    platformOnly?: boolean
    /** 仅公司账号（租户管理/普通员工）可访问 */
    tenantOnly?: boolean
    title?: string
    icon?: string
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    name: 'Layout',
    component: () => import('@/layout/MainLayout.vue'),
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      /* ---------- 概览 ---------- */
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/DashboardView.vue'),
        meta: { title: '工作台', icon: 'DataBoard' }
      },
      /* ---------- 组织管理（租户） ---------- */
      {
        path: 'tenant/profile',
        name: 'TenantProfile',
        component: () => import('@/views/tenant/ProfileView.vue'),
        meta: { title: '公司信息', icon: 'OfficeBuilding', tenantOnly: true }
      },
      {
        path: 'tenant/member',
        name: 'TenantMembers',
        component: () => import('@/views/tenant/MemberView.vue'),
        meta: { title: '人员管理', icon: 'User', tenantOnly: true }
      },
      {
        path: 'tenant/role',
        name: 'TenantRoles',
        component: () => import('@/views/tenant/RoleView.vue'),
        meta: { title: '角色管理', icon: 'Key', tenantOnly: true }
      },
      {
        path: 'tenant/department',
        name: 'TenantDepartments',
        component: () => import('@/views/tenant/DepartmentView.vue'),
        meta: { title: '部门管理', icon: 'Grid', tenantOnly: true }
      },
      /* ---------- 系统管理 ---------- */
      {
        path: 'tenant/audit',
        name: 'TenantLogs',
        component: () => import('@/views/tenant/TenantLogView.vue'),
        meta: { title: '操作日志', icon: 'Tickets', tenantOnly: true }
      },
      {
        // 数据库菜单 route_path = /tenants（不是 /platform/tenant）
        path: 'tenants',
        name: 'PlatformTenants',
        component: () => import('@/views/platform/TenantView.vue'),
        meta: { title: '租户管理', icon: 'OfficeBuilding', platformOnly: true }
      },
      {
        // 数据库菜单 route_path = /package（不是 /platform/package）
        path: 'package',
        name: 'PlatformPackages',
        component: () => import('@/views/platform/PackageView.vue'),
        meta: { title: '租户套餐', icon: 'Box', platformOnly: true }
      },
      {
        // 兼容旧路径，避免历史链接失效
        path: 'platform/package',
        redirect: '/package'
      },
      {
        // 数据库菜单 route_path = /menus（不是 /platform/menu）
        path: 'menus',
        name: 'PlatformMenus',
        component: () => import('@/views/platform/MenuView.vue'),
        meta: { title: '菜单管理', icon: 'Menu', platformOnly: true }
      },
      {
        path: 'platform/dictionary',
        name: 'PlatformDictionaries',
        component: () => import('@/views/platform/DictionaryView.vue'),
        meta: { title: '字典管理', icon: 'Collection', platformOnly: true }
      },
      {
        path: 'platform/audit',
        name: 'PlatformLogs',
        component: () => import('@/views/platform/PlatformLogView.vue'),
        meta: { title: '全系统操作日志', icon: 'Document', platformOnly: true }
      },
      /* ---------- 账户设置 ---------- */
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/profile/ProfileView.vue'),
        meta: { title: '个人中心', icon: 'User' }
      },
      {
        path: 'profile/password',
        name: 'ChangePassword',
        component: () => import('@/views/profile/ChangePasswordView.vue'),
        meta: { title: '修改密码', icon: 'Lock' }
      },
      /* ---------- 空菜单提示（套餐未分配任何功能） ---------- */
      {
        path: 'no-menu',
        name: 'NoMenu',
        component: () => import('@/views/NoMenuView.vue'),
        meta: { title: '暂无可用功能' }
      }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

/** 全局前置守卫 */
router.beforeEach((to) => {
  const userStore = useUserStore()

  // 1. 需要登录但没登录 → 登录页，记下原目标
  if (to.meta.requiresAuth && !userStore.isLogged) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  // 2. 已登录访问登录页 → 首页
  if (to.path === '/login' && userStore.isLogged) {
    return { path: '/' }
  }

  // 3. 平台页面仅平台管理员；公司页面仅公司账号
  //    后端也会独立校验，这里拦一道避免明显越权
  if (to.meta.platformOnly && !userStore.isPlatformAdmin) return { path: '/' }
  if (to.meta.tenantOnly && userStore.isPlatformAdmin) return { path: '/' }
})

export default router
