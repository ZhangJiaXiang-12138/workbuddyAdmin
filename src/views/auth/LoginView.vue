<script setup lang="ts">
/**
 * ============================================================
 * 登录页（对齐后端 v0.4.0）
 * ------------------------------------------------------------
 * 新版登录分两步：
 *   1. 输入公司全名 → GET /auth/resolve-tenant 拿 tenant_id
 *   2. 输入用户名 + 密码 → POST /auth/login（带 X-Tenant-ID）
 *
 * 平台管理员：公司名填 "admin"，用户名 admin。
 * 注意：账号是公司内唯一，不是邮箱；密码登录只校验非空。
 * ============================================================
 */
import { ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { OfficeBuilding, User, Lock } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const loading = ref(false)

/** 表单：公司名 + 用户名 + 密码 */
const form = reactive({
  tenantName: '',
  username: '',
  password: ''
})

/** 校验规则：公司名、账号只校验非空，密码最大 128 */
const rules: FormRules = {
  tenantName: [
    { required: true, message: '请输入公司全名（平台入口填 admin）', trigger: 'blur' }
  ],
  username: [
    { required: true, message: '请输入账号', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { max: 128, message: '密码最多 128 位', trigger: 'blur' }
  ]
}

/** 提交登录 */
async function handleLogin() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await userStore.login(form.tenantName, form.username, form.password)
    ElMessage.success('登录成功')

    // 回到登录前想访问的页面；没有则进套餐内第一个菜单（v0.6.1 起不再默认工作台）
    const redirect = (route.query.redirect as string) || userStore.homePath || '/'
    router.push(redirect)
  } catch {
    // 错误提示已在 request.ts 拦截器中统一弹出
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-box">
      <!-- 品牌标题 -->
      <div class="login-header">
        <div class="login-logo">H</div>
        <h1>HunAdmin</h1>
        <p>多租户管理后台</p>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="0"
        size="large"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="tenantName">
          <el-input
            v-model="form.tenantName"
            placeholder="公司全名（平台入口填 admin）"
            :prefix-icon="OfficeBuilding"
            clearable
          />
        </el-form-item>

        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入账号"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            class="login-btn"
            :loading="loading"
            @click="handleLogin"
          >
            {{ loading ? '登录中...' : '登 录' }}
          </el-button>
        </el-form-item>
      </el-form>

      <!-- 提示：公司名称精确匹配，示例账号只作联调参考 -->
      <div class="login-tip">
        公司名需与系统内登记的完整名称一致；平台运营方请输入 admin
      </div>
      <div class="login-footer">© 2026 HunAdmin · 企业内部管理系统</div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
}

.login-box {
  width: 420px;
  background: #fff;
  border-radius: 12px;
  padding: 40px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-logo {
  width: 56px;
  height: 56px;
  margin: 0 auto 16px;
  background: #409eff;
  color: #fff;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  font-weight: bold;
}

.login-header h1 {
  margin: 0 0 8px 0;
  font-size: 24px;
  color: #303133;
}

.login-header p {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.login-btn {
  width: 100%;
  height: 44px;
  font-size: 16px;
  letter-spacing: 4px;
}

.login-tip {
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
  margin-top: 4px;
}

.login-footer {
  text-align: center;
  color: #c0c4cc;
  font-size: 12px;
  margin-top: 16px;
}
</style>
