<script setup lang="ts">
/**
 * ============================================================
 * 平台租户管理页（仅平台管理员可见）
 * ------------------------------------------------------------
 * 对应接口：
 *   GET   /api/v1-web/platform/tenants        列表（分页）
 *   POST  /api/v1-web/platform/tenants        新建
 *   PATCH /api/v1-web/platform/tenants/{id}   修改（启用/停用、改名、改到期时间）
 *
 * 页面结构：工具栏 → 表格 → 分页 → 新增/编辑弹窗
 * 这是后台管理最典型的"增删改查"页面，掌握了它，其他页面都是同一个套路。
 * ============================================================
 */
import { ref, reactive, onMounted } from 'vue'
import {
  ElMessage,
  ElMessageBox,
  type FormInstance,
  type FormRules
} from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { platformApi } from '@/api'
import type {
  TenantOut,
  TenantCreate,
  TenantPatch,
  PackageOut,
  PageQuery
} from '@/types'

/* -------------------- 分配套餐（抽屉） -------------------- */
/** 套餐抽屉是否显示 */
const packageDrawerVisible = ref(false)
/** 正在分配套餐的公司 */
const packageTenant = ref<TenantOut | null>(null)
/** 全部启用套餐（勾选来源） */
const allPackages = ref<PackageOut[]>([])
/** 当前公司已绑定套餐 ID */
const selectedPackageIds = ref<string[]>([])
/** 抽屉加载中 */
const packageLoading = ref(false)

/* -------------------- 列表状态 -------------------- */

/** 表格数据 */
const list = ref<TenantOut[]>([])
/** 总条数 */
const total = ref(0)
/** 加载中 */
const loading = ref(false)

/** 分页与搜索参数 */
const query = reactive<PageQuery>({
  page: 1,
  page_size: 20
})

/* -------------------- 弹窗状态 -------------------- */

/** 弹窗是否显示 */
const dialogVisible = ref(false)
/** 弹窗标题（新增 / 编辑） */
const dialogTitle = ref('')
/** 当前正在编辑的租户 ID，新增时为空 */
const editingId = ref<string>('')

/** 表单引用 */
const formRef = ref<FormInstance>()

/**
 * 弹窗表单数据
 * 新增时用 TenantCreate 的全部字段；编辑时只用 TenantPatch 的字段。
 * 这里合并成一个对象，提交时按场景挑选字段。
 */
const form = reactive({
  name: '',
  slug: '',
  // v0.5.0 组织资料字段
  credit_code: '',
  legal_representative: '',
  contact_name: '',
  contact_phone: '',
  address: '',
  company_email: '',
  introduction: '',
  logo_url: '',
  package_ids: [] as string[],
  // 所有者账号字段（仅新建时）
  owner_username: '',
  owner_email: '',
  owner_name: '',
  owner_password: '',
  is_active: true,
  expires_at: ''
})

/** 全部启用套餐（新建租户时可选初始套餐） */
const availablePackages = ref<PackageOut[]>([])

/** 表单校验规则：新增时必填，编辑时这些字段也带了值所以一并校验无妨 */
const rules: FormRules = {
  name: [{ required: true, message: '请输入租户名称', trigger: 'blur' }],
  slug: [
    { required: true, message: '请输入租户标识', trigger: 'blur' },
    {
      pattern: /^[a-z0-9-]+$/,
      message: '标识只能包含小写字母、数字和连字符',
      trigger: 'blur'
    }
  ],
  // v0.5.0 组织资料校验
  credit_code: [
    { required: true, message: '请输入统一社会信用代码', trigger: 'blur' },
    {
      pattern: /^[A-Z0-9]{18}$/,
      message: '信用代码为 18 位大写字母或数字',
      trigger: 'blur'
    }
  ],
  legal_representative: [
    { required: true, message: '请输入法人姓名', trigger: 'blur' }
  ],
  contact_name: [
    { required: true, message: '请输入公司联系人', trigger: 'blur' }
  ],
  contact_phone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    {
      pattern: /^[0-9+\s().-]+$/,
      message: '电话只能包含数字及 +、空格、括号、点、短横线',
      trigger: 'blur'
    }
  ],
  address: [
    { required: true, message: '请输入单位地址', trigger: 'blur' }
  ],
  company_email: [
    { required: true, message: '请输入公司邮箱', trigger: 'blur' },
    { type: 'email', message: '公司邮箱格式不正确', trigger: 'blur' }
  ],
  introduction: [
    { max: 2000, message: '企业介绍最多 2000 字', trigger: 'blur' }
  ],
  owner_username: [
    { required: true, message: '请输入管理员登录名', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z0-9_][a-zA-Z0-9_.-]{2,63}$/,
      message: '登录名需 3~64 位，字母/数字/下划线开头',
      trigger: 'blur'
    }
  ],
  owner_email: [
    { required: true, message: '请输入管理员邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ],
  owner_name: [
    { required: true, message: '请输入管理员姓名', trigger: 'blur' }
  ],
  // v0.6.2：后端密码长度下限由 12 放宽到 6，新账号必须填 6~128 位
  owner_password: [
    { required: true, message: '请输入初始密码', trigger: 'blur' },
    { min: 6, max: 128, message: '密码长度需为 6~128 位', trigger: 'blur' }
  ]
}

/* -------------------- 数据加载 -------------------- */

/** 拉取租户列表 */
async function loadList() {
  loading.value = true
  try {
    const res = await platformApi.listTenants(query)
    list.value = res.items
    total.value = res.total
  } catch {
    // 错误提示已在拦截器统一处理
  } finally {
    loading.value = false
  }
}

/** 切换页码 */
function handlePageChange(page: number) {
  query.page = page
  loadList()
}

/** 切换每页条数 */
function handleSizeChange(size: number) {
  query.page = 1
  query.page_size = size
  loadList()
}

/** 重置搜索并刷新 */
function handleReset() {
  query.page = 1
  query.page_size = 20
  loadList()
}

/* -------------------- 新增 / 编辑 -------------------- */

/** 打开新增弹窗 */
function openCreateDialog() {
  editingId.value = ''
  dialogTitle.value = '新建租户'
  // 重置表单（用 Object.assign 逐字段清空）
  Object.assign(form, {
    name: '',
    slug: '',
    credit_code: '',
    legal_representative: '',
    contact_name: '',
    contact_phone: '',
    address: '',
    company_email: '',
    introduction: '',
    logo_url: '',
    package_ids: [],
    owner_username: '',
    owner_email: '',
    owner_name: '',
    owner_password: '',
    is_active: true,
    expires_at: ''
  })
  dialogVisible.value = true
}

/** 打开编辑弹窗，把行数据填进表单 */
function openEditDialog(row: TenantOut) {
  editingId.value = row.id
  dialogTitle.value = `编辑租户 - ${row.name}`
  Object.assign(form, {
    name: row.name,
    slug: row.slug,
    // v0.5.0 组织资料字段（编辑时回填）
    credit_code: row.credit_code || '',
    legal_representative: row.legal_representative || '',
    contact_name: row.contact_name || '',
    contact_phone: row.contact_phone || '',
    address: row.address || '',
    company_email: row.company_email || '',
    introduction: row.introduction || '',
    logo_url: row.logo_url || '',
    package_ids: [...(row.package_ids || [])],
    // 编辑时这几个字段不提交，填值只是为了显示
    owner_username: '',
    owner_email: '',
    owner_name: '',
    owner_password: '',
    is_active: row.is_active,
    expires_at: row.expires_at || ''
  })
  dialogVisible.value = true
}

/** 提交表单：按新增 / 编辑分别调用不同接口 */
async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  try {
    if (editingId.value) {
      // 编辑：提交 TenantPatch（含组织资料字段）
      const data: TenantPatch = {
        name: form.name,
        credit_code: form.credit_code,
        legal_representative: form.legal_representative,
        contact_name: form.contact_name,
        contact_phone: form.contact_phone,
        address: form.address,
        company_email: form.company_email,
        introduction: form.introduction,
        logo_url: form.logo_url,
        package_ids: form.package_ids,
        is_active: form.is_active,
        expires_at: form.expires_at || null
      }
      await platformApi.updateTenant(editingId.value, data)
      ElMessage.success('修改成功')
    } else {
      // 新增：提交 TenantCreate 全部字段
      const data: TenantCreate = {
        name: form.name,
        slug: form.slug,
        credit_code: form.credit_code,
        legal_representative: form.legal_representative,
        contact_name: form.contact_name,
        contact_phone: form.contact_phone,
        address: form.address,
        company_email: form.company_email,
        introduction: form.introduction,
        logo_url: form.logo_url,
        package_ids: form.package_ids,
        owner_username: form.owner_username,
        owner_email: form.owner_email,
        owner_name: form.owner_name,
        owner_password: form.owner_password
      }
      await platformApi.createTenant(data)
      ElMessage.success('租户创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch {
    // 错误已在拦截器处理
  }
}

/** 删除（停用）租户：后端没有删除接口，用"停用"代替 */
async function handleToggleActive(row: TenantOut) {
  const action = row.is_active ? '停用' : '启用'
  try {
    await ElMessageBox.confirm(
      `确定要${action}租户「${row.name}」吗？`,
      '提示',
      { type: 'warning', confirmButtonText: '确定', cancelButtonText: '取消' }
    )
    await platformApi.updateTenant(row.id, { is_active: !row.is_active })
    ElMessage.success(`${action}成功`)
    loadList()
  } catch {
    // 取消就不处理
  }
}

/** 打开套餐分配抽屉：拉取全部套餐 + 该公司当前绑定 */
async function openPackageDrawer(row: TenantOut) {
  packageTenant.value = row
  packageDrawerVisible.value = true
  packageLoading.value = true
  try {
    const [all, bound] = await Promise.all([
      platformApi.listPackages({ page: 1, page_size: 100, is_active: true }),
      platformApi.getTenantPackages(row.id)
    ])
    allPackages.value = all.items
    selectedPackageIds.value = bound.map((p) => p.id)
  } catch {
    // 统一错误处理
  } finally {
    packageLoading.value = false
  }
}

/** 提交套餐分配（整体替换） */
async function handleAssignPackages() {
  if (!packageTenant.value) return
  try {
    await platformApi.assignTenantPackages(packageTenant.value.id, {
      package_ids: selectedPackageIds.value
    })
    ElMessage.success('套餐分配成功')
    packageDrawerVisible.value = false
    loadList()
  } catch {
    // 统一错误处理
  }
}

/** 加载启用的套餐（新建租户时可选初始套餐） */
async function loadAvailablePackages() {
  try {
    const res = await platformApi.listPackages({ page: 1, page_size: 100, is_active: true })
    availablePackages.value = res.items
  } catch {
    // 统一错误处理
  }
}

/** 组件挂载时加载数据 */
onMounted(() => {
  loadList()
  loadAvailablePackages()
})
</script>

<template>
  <div class="page-container">
    <div class="page-card">
      <!-- ========== 工具栏 ========== -->
      <div class="table-toolbar">
        <div class="toolbar-left">
          <span class="table-title">租户列表</span>
          <span class="text-secondary">共 {{ total }} 个租户</span>
        </div>
        <div class="toolbar-right">
          <el-button :icon="Refresh" @click="handleReset">刷新</el-button>
          <el-button type="primary" :icon="Plus" @click="openCreateDialog">
            新建租户
          </el-button>
        </div>
      </div>

      <!-- ========== 表格 ========== -->
      <el-table
        :data="list"
        v-loading="loading"
        border
        stripe
        style="width: 100%"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="租户名称" min-width="140" />
        <el-table-column prop="slug" label="标识" width="120" />
        <!-- v0.5.0 组织信息 -->
        <el-table-column prop="credit_code" label="信用代码" width="170" show-overflow-tooltip />
        <el-table-column prop="legal_representative" label="法人" width="100" />
        <el-table-column prop="contact_name" label="联系人" width="100" />
        <el-table-column prop="company_email" label="公司邮箱" min-width="160" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
              {{ row.is_active ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="到期时间" width="130">
          <template #default="{ row }">
            {{ row.expires_at ? row.expires_at.slice(0, 10) : '永不过期' }}
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }">
            {{ row.created_at?.replace('T', ' ').slice(0, 19) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEditDialog(row)">
              编辑
            </el-button>
            <el-button link type="warning" @click="openPackageDrawer(row)">
              套餐
            </el-button>
            <el-button
              link
              :type="row.is_active ? 'danger' : 'success'"
              @click="handleToggleActive(row)"
            >
              {{ row.is_active ? '停用' : '启用' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- ========== 分页 ========== -->
      <div class="pagination-bar">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.page_size"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <!-- ========== 新增 / 编辑弹窗 ========== -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="680px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="租户名称" prop="name">
          <el-input v-model="form.name" placeholder="如：某某科技有限公司" />
        </el-form-item>
        <el-form-item label="租户标识" prop="slug">
          <el-input
            v-model="form.slug"
            placeholder="如：acme（小写字母、数字、连字符）"
            :disabled="!!editingId"
          />
        </el-form-item>

        <!-- ======== v0.5.0 组织信息 ======== -->
        <el-divider content-position="left">组织信息</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="信用代码" prop="credit_code">
              <el-input v-model="form.credit_code" placeholder="18 位统一社会信用代码" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="法人姓名" prop="legal_representative">
              <el-input v-model="form.legal_representative" placeholder="法定代表人" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="公司联系人" prop="contact_name">
              <el-input v-model="form.contact_name" placeholder="联系人姓名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="contact_phone">
              <el-input v-model="form.contact_phone" placeholder="联系电话" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="公司邮箱" prop="company_email">
          <el-input v-model="form.company_email" placeholder="公司对外邮箱" />
        </el-form-item>
        <el-form-item label="单位地址" prop="address">
          <el-input v-model="form.address" placeholder="公司注册地址" />
        </el-form-item>
        <el-form-item label="Logo 地址" prop="logo_url">
          <el-input v-model="form.logo_url" placeholder="http/https 图片地址（只保存地址，不提供上传）" />
        </el-form-item>
        <el-form-item label="企业介绍" prop="introduction">
          <el-input
            v-model="form.introduction"
            type="textarea"
            :rows="3"
            maxlength="2000"
            show-word-limit
            placeholder="企业简介（选填）"
          />
        </el-form-item>

        <!-- 只有新增时才显示管理员信息 -->
        <template v-if="!editingId">
          <el-form-item label="管理员登录名" prop="owner_username">
            <el-input v-model="form.owner_username" placeholder="该公司的登录账号（公司内唯一）" />
          </el-form-item>
          <el-form-item label="管理员邮箱" prop="owner_email">
            <el-input v-model="form.owner_email" placeholder="管理员联系邮箱" />
          </el-form-item>
          <el-form-item label="管理员姓名" prop="owner_name">
            <el-input v-model="form.owner_name" placeholder="管理员姓名" />
          </el-form-item>
          <el-form-item label="初始密码" prop="owner_password">
            <el-input
              v-model="form.owner_password"
              placeholder="新账号必填 6~128 位"
              type="password"
              show-password
            />
          </el-form-item>
          <el-form-item label="初始套餐">
            <el-select
              v-model="form.package_ids"
              multiple
              clearable
              placeholder="不选则分配默认套餐；选空数组需手动清空"
              style="width: 100%"
            >
              <el-option
                v-for="p in availablePackages"
                :key="p.id"
                :label="p.name"
                :value="p.id"
              />
            </el-select>
            <div class="text-secondary" style="font-size: 12px">
              不选择时后端自动分配启用的默认套餐
            </div>
          </el-form-item>
        </template>

        <!-- 只有编辑时才显示状态和到期时间 -->
        <template v-else>
          <el-form-item label="启用状态">
            <el-switch v-model="form.is_active" active-text="启用" inactive-text="停用" />
          </el-form-item>
          <el-form-item label="到期时间">
            <!-- v0.4.0：后端要求输入带时区，value-format 末尾的 Z 会输出 +08:00 这样的偏移 -->
            <el-date-picker
              v-model="form.expires_at"
              type="datetime"
              placeholder="留空表示永不过期"
              value-format="YYYY-MM-DDTHH:mm:ssZ"
              style="width: 100%"
            />
          </el-form-item>
        </template>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- ========== 分配套餐抽屉 ========== -->
    <el-drawer
      v-model="packageDrawerVisible"
      :title="`分配套餐 - ${packageTenant?.name || ''}`"
      size="420px"
    >
      <div v-loading="packageLoading">
        <p class="text-secondary" style="margin-top: 0">
          勾选该公司可用的套餐（可多选，功能取并集）。取消全部勾选表示不分配任何套餐。
        </p>
        <el-checkbox-group v-model="selectedPackageIds" class="package-list">
          <el-checkbox
            v-for="p in allPackages"
            :key="p.id"
            :value="p.id"
            border
            class="package-item"
          >
            <div>
              <strong>{{ p.name }}</strong>
              <span v-if="p.is_default" style="color: #e6a23c">（默认）</span>
              <div class="text-secondary" style="font-size: 12px">
                {{ p.description || '无说明' }} · ¥{{ p.price }}
              </div>
            </div>
          </el-checkbox>
        </el-checkbox-group>
        <el-empty v-if="!allPackages.length && !packageLoading" description="暂无启用套餐" />
      </div>
      <template #footer>
        <el-button @click="packageDrawerVisible = false">取消</el-button>
        <el-button type="primary" @click="handleAssignPackages">保存分配</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.table-title {
  font-size: 16px;
  font-weight: 600;
}
.package-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.package-item {
  margin-right: 0;
  width: 100%;
  height: auto;
  white-space: normal;
}
</style>
