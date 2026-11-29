<script setup lang="ts">
/**
 * 工作台首页：展示当前登录账号与公司概况。
 * v0.4.0：平台管理员没有"当前公司"，只显示身份信息；
 * 公司账号额外拉 /tenant/profile 和权限数。
 */
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { tenantApi } from '@/api'
import { PLATFORM_TENANT_ID } from '@/api/request'
import type { TenantOut } from '@/types'

const router = useRouter()
const userStore = useUserStore()

const profile = ref<TenantOut | null>(null)
const permissionCount = ref(0)

onMounted(async () => {
  // 平台会话 tenant_id 是 00001，不属于任何公司，不拉租户接口
  if (!userStore.tenantId || userStore.tenantId === PLATFORM_TENANT_ID) return

  // v0.6.1：菜单严格等于套餐，未分配公司信息就不要请求，
  // 否则会弹出"当前角色没有此操作权限"的无意义提示。
  const canReadProfile = userStore.hasMenuPath('/tenant/profile')
  try {
    const [p, perms] = await Promise.all([
      canReadProfile ? tenantApi.getTenantProfile() : Promise.resolve(null),
      tenantApi.getMyPermissions()
    ])
    profile.value = p
    permissionCount.value = perms.length
  } catch {
    // 拉取失败不阻塞页面，拦截器已提示
  }
})

/** 身份标签文本 */
const identityLabel = () => userStore.userInfo?.identity || ''
</script>

<template>
  <div class="page-container">
    <el-card class="welcome-card" shadow="never">
      <div class="welcome-content">
        <div>
          <h2>你好，{{ userStore.userInfo?.display_name }} 👋</h2>
          <p class="text-secondary">
            欢迎使用 HunAdmin 多租户管理后台
            <el-tag v-if="userStore.isPlatformAdmin" type="danger" size="small" style="margin-left: 8px">
              平台管理员
            </el-tag>
            <el-tag v-else-if="userStore.isTenantOwner" type="warning" size="small" style="margin-left: 8px">
              公司所有者
            </el-tag>
          </p>
        </div>
        <el-button
          v-if="!userStore.isPlatformAdmin && userStore.hasMenuPath('/tenant/member')"
          type="primary"
          @click="router.push('/tenant/member')"
        >
          进入人员管理
        </el-button>
      </div>
    </el-card>

    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="8">
        <el-card shadow="never">
          <div class="stat-card">
            <div class="stat-label">{{ userStore.isPlatformAdmin ? '登录身份' : '当前公司' }}</div>
            <div class="stat-value stat-text">
              {{ userStore.isPlatformAdmin ? identityLabel() : (profile?.name || userStore.tenantName || '未选择') }}
            </div>
            <div class="stat-desc text-secondary">
              {{ userStore.isPlatformAdmin ? '平台运营方入口' : `标识：${profile?.slug || '-'}` }}
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never">
          <div class="stat-card">
            <div class="stat-label">我的权限</div>
            <div class="stat-value">{{ userStore.isPlatformAdmin ? '全部' : permissionCount }}</div>
            <div class="stat-desc text-secondary">
              {{ userStore.isPlatformAdmin ? '平台管理权限' : '项可用功能权限' }}
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never">
          <div class="stat-card">
            <div class="stat-label">开通时间</div>
            <div class="stat-value stat-date">
              {{ profile?.created_at?.slice(0, 10) || '-' }}
            </div>
            <div class="stat-desc text-secondary">公司创建日期</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 快捷入口：只显示套餐分配的页面，没分配的不出现，避免点进去 403 -->
    <el-card class="quick-card" shadow="never" style="margin-top: 16px">
      <template #header><div class="card-header">快捷入口</div></template>
      <el-row :gutter="12">
        <template v-if="userStore.isPlatformAdmin">
          <el-col v-if="userStore.hasMenuPath('/tenants')" :span="6">
            <el-button class="quick-btn" @click="router.push('/tenants')">
              <el-icon><OfficeBuilding /></el-icon><span>租户管理</span>
            </el-button>
          </el-col>
          <el-col v-if="userStore.hasMenuPath('/package')" :span="6">
            <el-button class="quick-btn" @click="router.push('/package')">
              <el-icon><Box /></el-icon><span>租户套餐</span>
            </el-button>
          </el-col>
          <el-col v-if="userStore.hasMenuPath('/menus')" :span="6">
            <el-button class="quick-btn" @click="router.push('/menus')">
              <el-icon><Menu /></el-icon><span>菜单管理</span>
            </el-button>
          </el-col>
          <el-col v-if="userStore.hasMenuPath('/platform/dictionary')" :span="6">
            <el-button class="quick-btn" @click="router.push('/platform/dictionary')">
              <el-icon><Collection /></el-icon><span>字典管理</span>
            </el-button>
          </el-col>
        </template>
        <template v-else>
          <el-col v-if="userStore.hasMenuPath('/tenant/profile')" :span="6">
            <el-button class="quick-btn" @click="router.push('/tenant/profile')">
              <el-icon><OfficeBuilding /></el-icon><span>公司信息</span>
            </el-button>
          </el-col>
          <el-col v-if="userStore.hasMenuPath('/tenant/member')" :span="6">
            <el-button class="quick-btn" @click="router.push('/tenant/member')">
              <el-icon><User /></el-icon><span>人员管理</span>
            </el-button>
          </el-col>
          <el-col v-if="userStore.hasMenuPath('/tenant/role')" :span="6">
            <el-button class="quick-btn" @click="router.push('/tenant/role')">
              <el-icon><Key /></el-icon><span>角色管理</span>
            </el-button>
          </el-col>
          <el-col v-if="userStore.hasMenuPath('/tenant/department')" :span="6">
            <el-button class="quick-btn" @click="router.push('/tenant/department')">
              <el-icon><Grid /></el-icon><span>部门管理</span>
            </el-button>
          </el-col>
          <el-col v-if="userStore.hasMenuPath('/tenant/audit')" :span="6">
            <el-button class="quick-btn" @click="router.push('/tenant/audit')">
              <el-icon><Tickets /></el-icon><span>操作日志</span>
            </el-button>
          </el-col>
        </template>
      </el-row>
    </el-card>
  </div>
</template>

<style scoped>
.welcome-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
}
.welcome-content { display: flex; justify-content: space-between; align-items: center; color: #fff; }
.welcome-content h2 { margin: 0 0 8px 0; font-size: 22px; }
.welcome-content .text-secondary { color: rgba(255, 255, 255, 0.8); margin: 0; }
.stat-card { text-align: center; padding: 10px 0; }
.stat-label { color: #909399; font-size: 13px; margin-bottom: 10px; }
.stat-value { font-size: 24px; font-weight: 600; color: #303133; margin-bottom: 6px; }
.stat-text { font-size: 18px; }
.stat-date { font-size: 20px; }
.stat-desc { font-size: 12px; }
.card-header { font-weight: 600; }
.quick-btn {
  width: 100%; height: 80px;
  display: flex; flex-direction: column;
  justify-content: center; gap: 6px; font-size: 14px;
}
.quick-btn .el-icon { font-size: 24px; }
</style>
