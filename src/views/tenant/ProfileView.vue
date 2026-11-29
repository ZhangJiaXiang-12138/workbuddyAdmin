<script setup lang="ts">
/**
 * ============================================================
 * 公司信息页（租户视角）
 * ------------------------------------------------------------
 * 接口：
 *   GET   /api/v1-web/tenant/profile  —— 读取当前公司信息
 *   PATCH /api/v1-web/tenant/profile  —— 编辑组织资料（v0.5.0）
 *
 * 权限：编辑只开放给"公司所有者"（租户管理），
 *       普通员工只能查看；后端也会独立校验身份。
 *
 * 注意：PATCH 只能提交组织资料字段，不能改套餐 / 状态 /
 *       到期时间 / slug，多传字段后端会返回 422。
 *       后端实测不接受 null：除企业介绍 / Logo 可用空串清空外，
 *       其余字段不允许为空，前端设为必填，避免提交空值触发 422。
 * ============================================================
 */
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { tenantApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type { TenantOut, CompanyProfilePatch } from '@/types'

const userStore = useUserStore()

/** 只有公司所有者可以编辑组织资料（后端同样按此校验） */
const canEdit = computed(() => userStore.isTenantOwner)

const loading = ref(true)
const saving = ref(false)
const profile = ref<TenantOut | null>(null)
const formRef = ref<FormInstance>()

/** 表单只放 PATCH 允许的组织资料字段，不放 slug / 套餐 / 状态 */
const form = reactive({
  name: '',
  credit_code: '',
  legal_representative: '',
  contact_name: '',
  contact_phone: '',
  address: '',
  company_email: '',
  introduction: '',
  logo_url: ''
})

/**
 * 校验规则：与后端字段约束保持一致。
 * 除企业介绍 / Logo 外都设为必填，因为后端不接受这些字段为空或 null。
 */
const rules: FormRules = {
  name: [
    { required: true, message: '请输入公司名称', trigger: 'blur' },
    { max: 100, message: '公司名称最多 100 个字符', trigger: 'blur' }
  ],
  credit_code: [
    { required: true, message: '请输入统一社会信用代码', trigger: 'blur' },
    {
      pattern: /^[A-Z0-9]{18}$/,
      message: '信用代码为 18 位大写字母或数字',
      trigger: 'blur'
    }
  ],
  legal_representative: [
    { required: true, message: '请输入法人姓名', trigger: 'blur' },
    { max: 80, message: '法人姓名最多 80 个字符', trigger: 'blur' }
  ],
  contact_name: [
    { required: true, message: '请输入公司联系人', trigger: 'blur' },
    { max: 80, message: '联系人姓名最多 80 个字符', trigger: 'blur' }
  ],
  contact_phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    {
      pattern: /^[0-9+\s().-]+$/,
      message: '电话只能包含数字及 +、空格、括号、点、短横线',
      trigger: 'blur'
    },
    { min: 3, max: 32, message: '电话长度 3~32 个字符', trigger: 'blur' }
  ],
  address: [
    { required: true, message: '请输入单位地址', trigger: 'blur' },
    { max: 500, message: '单位地址最多 500 个字符', trigger: 'blur' }
  ],
  company_email: [
    { required: true, message: '请输入公司邮箱', trigger: 'blur' },
    { type: 'email', message: '公司邮箱格式不正确', trigger: 'blur' }
  ],
  introduction: [
    { max: 2000, message: '企业介绍最多 2000 个字符', trigger: 'blur' }
  ],
  logo_url: [
    { max: 2048, message: 'Logo 地址最多 2048 个字符', trigger: 'blur' }
  ]
}

/** 用接口数据回填表单；后端可能返回 null，统一显示为空串 */
function fillForm(data: TenantOut) {
  form.name = data.name || ''
  form.credit_code = data.credit_code || ''
  form.legal_representative = data.legal_representative || ''
  form.contact_name = data.contact_name || ''
  form.contact_phone = data.contact_phone || ''
  form.address = data.address || ''
  form.company_email = data.company_email || ''
  form.introduction = data.introduction || ''
  form.logo_url = data.logo_url || ''
}

/** 拉取公司信息（保存后 / 重置时复用） */
async function loadProfile() {
  loading.value = true
  try {
    const data = await tenantApi.getTenantProfile()
    profile.value = data
    fillForm(data)
  } catch {
    // 错误提示由请求拦截器统一处理
  } finally {
    loading.value = false
  }
}

/** 保存组织资料 */
async function handleSave() {
  if (!canEdit.value || !formRef.value) return

  // 先走前端校验，避免无效请求
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  saving.value = true
  try {
    // 前端已校验必填，直接提交字符串；
    // 企业介绍 / Logo 后端允许传空串表示清空。
    const payload: CompanyProfilePatch = {
      name: form.name,
      credit_code: form.credit_code,
      legal_representative: form.legal_representative,
      contact_name: form.contact_name,
      contact_phone: form.contact_phone,
      address: form.address,
      company_email: form.company_email,
      introduction: form.introduction,
      logo_url: form.logo_url
    }

    const updated = await tenantApi.updateTenantProfile(payload)
    profile.value = updated
    fillForm(updated)
    // 公司名可能变化，同步刷新全局资料（影响侧边栏/个人中心显示）
    await userStore.fetchUserInfo()
    ElMessage.success('公司资料已保存；若修改了公司名称，下次登录请使用新名称')
  } catch {
    // 错误提示由请求拦截器统一处理
  } finally {
    saving.value = false
  }
}

onMounted(loadProfile)
</script>

<template>
  <div class="page-container" v-loading="loading">
    <!-- 基本信息：只允许后端管理，这里只读展示 -->
    <el-card class="page-card" shadow="never">
      <template #header>
        <span class="section-title">基本信息</span>
      </template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="租户标识">
          <el-tag size="small">{{ profile?.slug || '-' }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag
            v-if="profile"
            :type="profile.is_active ? 'success' : 'info'"
            size="small"
          >
            {{ profile.is_active ? '启用' : '停用' }}
          </el-tag>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="到期时间">
          {{ profile?.expires_at ? profile.expires_at.slice(0, 10) : '永不过期' }}
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">
          {{ profile?.created_at?.replace('T', ' ').slice(0, 19) || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="已购套餐" :span="2">
          <template v-if="profile?.packages?.length">
            <el-tag
              v-for="item in profile.packages"
              :key="item.id"
              size="small"
              class="package-tag"
              :type="item.is_active ? 'primary' : 'info'"
            >
              {{ item.name }}
            </el-tag>
          </template>
          <span v-else class="text-secondary">未分配套餐</span>
        </el-descriptions-item>
        <el-descriptions-item label="租户 ID" :span="2">
          <span class="text-secondary">{{ profile?.id || '-' }}</span>
        </el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- 组织资料：公司所有者可编辑 -->
    <el-card class="page-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span class="section-title">组织资料</span>
          <el-tag :type="canEdit ? 'success' : 'info'" size="small">
            {{ canEdit ? '可编辑' : '只读' }}
          </el-tag>
        </div>
      </template>

      <el-alert
        v-if="!canEdit"
        type="info"
        :closable="false"
        show-icon
        title="只有公司所有者可以修改组织资料。如需修改，请联系公司管理员。"
        class="edit-tip"
      />

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="130px"
        :disabled="!canEdit || saving"
      >
        <el-row :gutter="20">
          <el-col :xs="24" :sm="12">
            <el-form-item label="公司名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入公司名称" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item label="统一信用代码" prop="credit_code">
              <el-input v-model="form.credit_code" placeholder="18 位大写字母或数字" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item label="法人代表" prop="legal_representative">
              <el-input v-model="form.legal_representative" placeholder="请输入法人姓名" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item label="公司联系人" prop="contact_name">
              <el-input v-model="form.contact_name" placeholder="请输入联系人姓名" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item label="联系电话" prop="contact_phone">
              <el-input v-model="form.contact_phone" placeholder="如 010-12345678" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item label="公司邮箱" prop="company_email">
              <el-input v-model="form.company_email" placeholder="如 office@example.com" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="单位地址" prop="address">
              <el-input v-model="form.address" placeholder="请输入单位地址" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="企业介绍" prop="introduction">
              <el-input
                v-model="form.introduction"
                type="textarea"
                :rows="4"
                maxlength="2000"
                show-word-limit
                placeholder="请输入企业介绍（最多 2000 字）"
              />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="Logo 地址" prop="logo_url">
              <el-input v-model="form.logo_url" placeholder="填写 http/https 图片地址，留空表示未设置" />
              <div class="field-hint">只保存图片地址，暂不提供上传功能</div>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <div v-if="canEdit" class="form-actions">
        <el-button type="primary" :loading="saving" @click="handleSave">
          保存修改
        </el-button>
        <el-button :disabled="saving" @click="loadProfile">重置</el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.section-title {
  font-size: 16px;
  font-weight: 600;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.page-card {
  margin-bottom: 20px;
}

.edit-tip {
  margin-bottom: 20px;
}

.form-actions {
  margin-top: 8px;
  padding-left: 130px;
}

.package-tag {
  margin-right: 8px;
}

.field-hint {
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}
</style>
