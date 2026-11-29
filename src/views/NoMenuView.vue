<script setup lang="ts">
/**
 * 空菜单提示页
 * ------------------------------------------------------------
 * v0.6.1 起租户菜单严格等于平台分配的套餐：
 * 如果平台没有给这家公司分配任何菜单（或把套餐清空了），
 * 登录后没有可访问的页面，就落到这里给出明确提示，
 * 而不是停在一个会报"没有权限"的页面上。
 */
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

/** 退出登录，回到登录页 */
async function handleLogout() {
  try {
    await ElMessageBox.confirm('当前公司没有任何可用功能，确定退出登录吗？', '提示', {
      type: 'warning',
      confirmButtonText: '退出登录',
      cancelButtonText: '取消'
    })
    await userStore.logout()
    router.push('/login')
  } catch {
    // 用户取消
  }
}
</script>

<template>
  <div class="no-menu">
    <el-result icon="warning" title="当前公司暂未分配任何功能">
      <template #sub-title>
        <p>平台管理员还没有为「{{ userStore.tenantName || '当前公司' }}」分配套餐，或套餐内没有可用菜单。</p>
        <p>请联系平台管理员分配套餐后再试。</p>
      </template>
      <template #extra>
        <el-button type="primary" @click="handleLogout">退出登录</el-button>
      </template>
    </el-result>
  </div>
</template>

<style scoped>
.no-menu {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: #fff;
}
.no-menu p {
  margin: 4px 0;
  color: #606266;
  font-size: 14px;
}
</style>
