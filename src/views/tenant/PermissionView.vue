<script setup lang="ts">
/**
 * ============================================================
 * 我的权限页
 * ------------------------------------------------------------
 * v0.4.0 重要变化：
 *   GET /api/v1-web/tenant/my-permissions → 返回 string[]（权限编码）
 *   GET /api/v1-web/tenant/permissions    → 返回 PermissionOut[]（编码+中文名）
 *
 * 所以我不能直接用 my-permissions 的结果渲染（它没有中文名），
 * 而是：拿编码列表 → 拿权限字典 → 按编码匹配出中文名展示。
 * ============================================================
 */
import { ref, computed, onMounted } from 'vue'
import { tenantApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type { PermissionOut } from '@/types'

const userStore = useUserStore()

const loading = ref(true)
/** 权限字典：编码 → 中文名 */
const dictionary = ref<PermissionOut[]>([])

/**
 * 我拥有的权限（带中文名）
 * 从 store 的权限编码 + 字典匹配出来
 */
const myPermissions = computed(() => {
  // 公司所有者默认拥有全部权限，直接展示整个字典
  const codes = userStore.isTenantOwner
    ? dictionary.value.map((p) => p.code)
    : userStore.permissions

  return codes.map((code) => {
    const match = dictionary.value.find((p) => p.code === code)
    return {
      code,
      name: match?.name || code // 字典里找不到时退而显示编码本身
    }
  })
})

onMounted(async () => {
  try {
    // 并行拉权限字典和个人权限编码
    const [dict] = await Promise.all([
      tenantApi.listPermissions(),
      // store 里已有权限编码，这里兜底再拉一次（比如直接刷新页面）
      userStore.fetchPermissions()
    ])
    dictionary.value = dict
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="page-container">
    <div class="page-card" v-loading="loading">
      <div class="section-header">
        <span class="section-title">我的权限</span>
        <el-tag type="success">共 {{ myPermissions.length }} 项</el-tag>
        <el-tag v-if="userStore.isTenantOwner" type="warning" size="small">
          公司所有者 · 默认拥有全部权限
        </el-tag>
      </div>

      <div v-if="myPermissions.length" class="permission-list">
        <div v-for="p in myPermissions" :key="p.code" class="permission-item">
          <el-icon color="#409eff"><CircleCheckFilled /></el-icon>
          <span class="permission-name">{{ p.name }}</span>
          <code class="permission-code">{{ p.code }}</code>
        </div>
      </div>
      <el-empty v-else description="当前账号暂无权限" />

      <el-alert
        type="info"
        :closable="false"
        show-icon
        style="margin-top: 20px"
        title="权限由你所在的角色决定"
        description="如需新增权限，请联系公司所有者在「角色权限」页面中调整。"
      />
    </div>
  </div>
</template>

<style scoped>
.section-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
}

.permission-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.permission-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  background: #f5f7fa;
  border-radius: 6px;
  border: 1px solid #e4e7ed;
}

.permission-name {
  font-weight: 500;
  flex: 1;
}

.permission-code {
  font-size: 12px;
  color: #909399;
  background: #fff;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid #e4e7ed;
}
</style>
