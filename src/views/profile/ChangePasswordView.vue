<script setup lang="ts">
/**
 * 修改密码页：POST /api/v1-web/auth/change-password
 * 改完后后端可能让旧 token 失效，这里提示用户重新登录以确保拿到新状态。
 */
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { authApi } from '@/api'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const loading = ref(false)

const form = reactive({
  current_password: '',
  new_password: '',
  confirm_password: ''
})

/** 自定义校验：两次输入的新密码必须一致 */
const validateConfirm = (_rule: unknown, value: string, callback: (e?: Error) => void) => {
  if (value !== form.new_password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const rules: FormRules = {
  current_password: [
    { required: true, message: '请输入当前密码', trigger: 'blur' }
  ],
  new_password: [
    // v0.6.2：后端密码长度下限由 12 放宽到 6，且改完会撤销全部会话
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 128, message: '新密码长度需为 6~128 位', trigger: 'blur' }
  ],
  confirm_password: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirm, trigger: 'blur' }
  ]
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await authApi.changePassword({
      current_password: form.current_password,
      new_password: form.new_password
    })
    ElMessage.success('密码修改成功')

    // 尝试弹确认框，用户取消也不影响（已改成功）
    try {
      await ElMessageBox.confirm(
        '密码已修改，建议重新登录以更新登录状态。',
        '提示',
        { confirmButtonText: '重新登录', cancelButtonText: '稍后再说', type: 'info' }
      )
      await userStore.logout()
      router.push('/login')
    } catch {
      // 用户取消，留在本页
    }

    // 清空表单
    formRef.value?.resetFields()
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page-container">
    <div class="page-card form-card">
      <div class="section-title">修改密码</div>
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="120px"
        class="password-form"
      >
        <el-form-item label="当前密码" prop="current_password">
          <el-input
            v-model="form.current_password"
            type="password"
            show-password
            placeholder="请输入当前密码"
          />
        </el-form-item>
        <el-form-item label="新密码" prop="new_password">
          <el-input
            v-model="form.new_password"
            type="password"
            show-password
            placeholder="请输入新密码（6~128 位）"
          />
        </el-form-item>
        <el-form-item label="确认新密码" prop="confirm_password">
          <el-input
            v-model="form.confirm_password"
            type="password"
            show-password
            placeholder="请再次输入新密码"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" @click="handleSubmit">
            确认修改
          </el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<style scoped>
.section-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 24px;
}

.form-card {
  max-width: 640px;
}

.password-form {
  max-width: 480px;
}
</style>
