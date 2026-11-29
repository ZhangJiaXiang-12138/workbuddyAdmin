<script setup lang="ts">
/**
 * 个人中心：展示当前登录账号信息（来自 GET /auth/me）。
 * v0.4.0：账号含 username、identity 身份、所属公司与 ID。
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const user = computed(() => userStore.userInfo)

/** 身份标签颜色 */
const identityType = computed(() => {
  if (user.value?.identity === '平台管理员') return 'danger'
  if (user.value?.identity === '租户管理') return 'warning'
  return 'info'
})
</script>

<template>
  <div class="page-container">
    <el-card shadow="never" style="max-width: 720px">
      <template #header>
        <div class="card-header">
          <span>个人中心</span>
          <el-button type="primary" link @click="router.push('/profile/password')">
            修改密码
          </el-button>
        </div>
      </template>

      <el-descriptions :column="1" border>
        <el-descriptions-item label="账号 ID">{{ user?.id || '-' }}</el-descriptions-item>
        <el-descriptions-item label="登录名">{{ user?.username || '-' }}</el-descriptions-item>
        <el-descriptions-item label="姓名">{{ user?.display_name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ user?.email || '-' }}</el-descriptions-item>
        <el-descriptions-item label="身份">
          <el-tag :type="identityType" size="small">{{ user?.identity || '-' }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="所属公司">{{ user?.tenant_name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="公司 ID">{{ user?.tenant_id || '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>
  </div>
</template>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}
</style>
