<script setup lang="ts">
/**
 * ============================================================
 * 主布局：动态侧边栏 + 顶部栏 + 内容区（对齐后端 v0.4.0）
 * ------------------------------------------------------------
 * 关键变化：
 * 1. 侧边栏不写死，来自 GET /auth/menus（后端已按身份/套餐/角色过滤）。
 *    菜单节点：directory 显示为分组，menu 显示为可点击项，button 不渲染。
 * 2. 平台管理员与公司账号的菜单由后端分别返回，前端只负责渲染。
 * 3. 没有"租户切换器"：会话绑定公司，换公司必须登出重新登录。
 * ============================================================
 */
import { computed, ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { ArrowDown, SwitchButton } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import type { MenuTree } from '@/types'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const isCollapse = ref(false)
const activePath = computed(() => route.path)
const pageTitle = computed(() => route.meta.title || '管理后台')

/** 后端 icon 是字符串（初始都是 Menu），这里做常见图标名映射 */
const iconMap: Record<string, string> = {
  Dashboard: 'DataBoard',
  Menu: 'Menu',
  Setting: 'Setting'
}

/**
 * 后端菜单树 → Element Plus el-menu 需要的结构。
 * 规则：
 *   - 只取 type=directory / menu 的节点（button 是权限点，不进侧边栏）
 *   - 只显示 is_active 的节点
 *   - directory 有子项时用 el-sub-menu，menu 用 el-menu-item
 *   - 过滤掉"空目录"（无任何可显示子项）
 */
/**
 * 某个页面节点当前身份能否进入：
 * 平台管理员不能进 tenant 专属页面（会话不绑定公司，后端会 403）；
 * 公司账号不能进 platform 专属页面。
 */
function canVisit(node: MenuTree): boolean {
  if (node.audience === 'platform') return userStore.isPlatformAdmin
  if (node.audience === 'tenant') return !userStore.isPlatformAdmin
  return true // shared 两端都能进
}

function visibleChildren(node: MenuTree): MenuTree[] {
  return (node.children || []).filter(
    (c) => c.is_active && c.type !== 'button' && c.route_path && canVisit(c)
  )
}

function hasVisible(node: MenuTree): boolean {
  if (node.type === 'menu' && node.is_active && node.route_path && canVisit(node)) return true
  return visibleChildren(node).some(hasVisible)
}

const sideMenus = computed(() =>
  userStore.menus.filter((m) => m.is_active && m.type !== 'button' && hasVisible(m))
)

/** 退出登录：确认后清后端会话 + 本地状态，跳登录页 */
async function handleLogout(command: string) {
  if (command !== 'logout') return
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })
    await userStore.logout()
    router.push('/login')
  } catch {
    // 用户取消，什么都不做
  }
}

/**
 * 账户类页面：从右上角头像菜单进入，不属于业务菜单，始终允许。
 * v0.6.1 起租户菜单严格等于套餐分配，业务页面没分配就跳回套餐内首页。
 */
const ACCOUNT_PATHS = new Set(['/profile', '/profile/password', '/no-menu'])

/** 套餐没有分配当前页面时：回到套餐内第一个菜单；一个都没分配则进空状态页 */
function ensureLandingPage() {
  if (!userStore.menusLoaded) return
  const current = route.path
  if (ACCOUNT_PATHS.has(current)) return
  if (userStore.hasMenuPath(current)) return
  const home = userStore.homePath
  router.replace(home && home !== current ? home : '/no-menu')
}

// 菜单加载完成或路由变化后校正落地页，避免停在"没有权限"的页面上
watch(
  () => [route.path, userStore.menusLoaded, userStore.menus.length] as const,
  ensureLandingPage,
  { immediate: true }
)

/** 刷新页面后 localStorage 有 token 但 Pinia 内存是空的，需要补拉 */
onMounted(async () => {
  if (!userStore.userInfo || userStore.menus.length === 0) {
    await userStore.restore()
  }
})
</script>

<template>
  <el-container class="layout">
    <!-- ========== 左侧动态菜单 ========== -->
    <el-aside :width="isCollapse ? '64px' : '220px'" class="layout-aside">
      <div class="logo">
        <span class="logo-icon">H</span>
        <span v-show="!isCollapse" class="logo-text">HunAdmin</span>
      </div>

      <el-menu
        :default-active="activePath"
        :collapse="isCollapse"
        :collapse-transition="false"
        router
        background-color="#001529"
        text-color="#bfcbd9"
        active-text-color="#409eff"
        class="side-menu"
      >
        <!-- 递归渲染菜单树：目录用 sub-menu，页面用 menu-item -->
        <template v-for="node in sideMenus" :key="node.id">
          <el-sub-menu v-if="node.type === 'directory'" :index="node.route_path || node.id">
            <template #title>
              <el-icon><component :is="iconMap[node.icon] || 'Menu'" /></el-icon>
              <span>{{ node.name }}</span>
            </template>
            <!-- 二级：子目录或页面 -->
            <template v-for="child in visibleChildren(node)" :key="child.id">
              <el-menu-item v-if="child.type === 'menu'" :index="child.route_path">
                <el-icon><component :is="iconMap[child.icon] || 'Menu'" /></el-icon>
                <span>{{ child.name }}</span>
              </el-menu-item>
            </template>
          </el-sub-menu>

          <el-menu-item v-else :index="node.route_path">
            <el-icon><component :is="iconMap[node.icon] || 'Menu'" /></el-icon>
            <span>{{ node.name }}</span>
          </el-menu-item>
        </template>
      </el-menu>

      <div class="collapse-btn" @click="isCollapse = !isCollapse">
        <el-icon><ArrowDown :class="{ rotated: isCollapse }" /></el-icon>
        <span v-if="!isCollapse">收起菜单</span>
      </div>
    </el-aside>

    <!-- ========== 右侧：顶栏 + 内容 ========== -->
    <el-container>
      <el-header class="layout-header">
        <div class="header-left">
          <span class="page-title">{{ pageTitle }}</span>
          <el-tag v-if="userStore.isPlatformAdmin" type="danger" size="small">
            平台管理员
          </el-tag>
          <el-tag v-else-if="userStore.isTenantOwner" type="warning" size="small">
            公司所有者
          </el-tag>
          <el-tag v-else type="info" size="small">普通员工</el-tag>
          <!-- 当前公司（会话绑定，不可切换） -->
          <span class="tenant-name">{{ userStore.tenantName }}</span>
        </div>

        <div class="header-right">
          <el-dropdown trigger="click" @command="handleLogout">
            <span class="user-dropdown">
              <el-avatar :size="32" style="background: #409eff">
                {{ userStore.userInfo?.display_name?.charAt(0) || 'U' }}
              </el-avatar>
              <span class="user-name">
                {{ userStore.userInfo?.display_name || '用户' }}
              </span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile" @click="router.push('/profile')">
                  个人中心
                </el-dropdown-item>
                <el-dropdown-item command="password" @click="router.push('/profile/password')">
                  修改密码
                </el-dropdown-item>
                <el-dropdown-item command="logout" divided>
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="layout-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.layout { height: 100%; }
.layout-aside {
  background: #001529;
  transition: width 0.3s;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.logo {
  height: 60px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  white-space: nowrap;
}
.logo-icon {
  width: 28px;
  height: 28px;
  background: #409eff;
  color: #fff;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 16px;
  flex-shrink: 0;
}
.logo-text { color: #fff; font-size: 18px; font-weight: 600; }
.side-menu { flex: 1; border-right: none; overflow-y: auto; }
.collapse-btn {
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #909399;
  cursor: pointer;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  white-space: nowrap;
}
.collapse-btn:hover { color: #fff; background: rgba(255, 255, 255, 0.05); }
.rotated { transform: rotate(90deg); }
.layout-header {
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}
.header-left, .header-right { display: flex; align-items: center; gap: 12px; }
.page-title { font-size: 17px; font-weight: 600; color: #303133; }
.tenant-name { color: #606266; font-size: 13px; }
.user-dropdown {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;
}
.user-name { font-size: 14px; }
.layout-main { background: #f0f2f5; padding: 0; overflow-y: auto; }
</style>
