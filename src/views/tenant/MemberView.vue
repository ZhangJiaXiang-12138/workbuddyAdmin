<script setup lang="ts">
/**
 * ============================================================
 * 成员管理页
 * ------------------------------------------------------------
 * 对应接口：
 *   GET   /api/v1-web/tenant/members            列表（分页）
 *   POST  /api/v1-web/tenant/members            新建成员
 *   PATCH /api/v1-web/tenant/members/{id}       修改（启停 / 角色 / 部门）
 *   GET   /api/v1-web/tenant/roles/all          角色下拉选项（不分页）
 *   GET   /api/v1-web/tenant/departments        部门下拉选项（完整树）
 *
 * 联动设计：新建成员时要选角色和部门，所以打开弹窗时
 * 并行拉取角色和部门列表，填充到下拉框里。
 * v0.6.3：角色改调不分页接口；部门返回嵌套树，用 el-tree-select 展示层级。
 * ============================================================
 */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { tenantApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type {
  MemberOut,
  MemberCreate,
  MemberPatch,
  RoleOut,
  DepartmentOut,
  PageQuery
} from '@/types'

/* -------------------- 列表状态 -------------------- */
/** 全局权限状态：新建成员仅公司所有者可用（v0.4.0） */
const userStore = useUserStore()

const loading = ref(false)
const list = ref<MemberOut[]>([])
const total = ref(0)
const query = reactive<PageQuery>({ page: 1, page_size: 20 })

/* -------------------- 弹窗状态 -------------------- */
const dialogVisible = ref(false)
const dialogTitle = ref('')
const editingId = ref<string>('')
const formRef = ref<FormInstance>()

const form = reactive({
  username: '',
  email: '',
  display_name: '',
  password: '',
  role_ids: [] as string[],
  department_id: '' as string | null,
  is_active: true
})

const rules: FormRules = {
  // v0.4.0：登录名公司内唯一，3~64 位字母数字下划线点中划线
  username: [
    { required: true, message: '请输入登录名', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_][a-zA-Z0-9_.-]{2,63}$/, message: '登录名需 3~64 位，字母/数字/下划线开头', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ],
  display_name: [
    { required: true, message: '请输入显示名称', trigger: 'blur' }
  ],
  // v0.6.2：后端密码长度下限由 12 放宽到 6，新建账号必填 6~128 位
  password: [
    { required: true, message: '请输入初始密码', trigger: 'blur' },
    { min: 6, max: 128, message: '密码长度需为 6~128 位', trigger: 'blur' }
  ]
}

/* -------------------- 下拉选项数据 -------------------- */
/** 角色选项（新建弹窗用） */
const roleOptions = ref<RoleOut[]>([])
/** 部门选项（新建弹窗用） */
const departmentOptions = ref<DepartmentOut[]>([])

/* -------------------- 数据加载 -------------------- */

async function loadList() {
  loading.value = true
  try {
    const res = await tenantApi.listMembers(query)
    list.value = res.items
    total.value = res.total
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
}

/** 并行加载角色和部门下拉（v0.6.3：角色用不分页接口，部门返回完整树） */
async function loadOptions() {
  try {
    const [roles, departments] = await Promise.all([
      tenantApi.listAllRoles(),
      tenantApi.listDepartments()
    ])
    roleOptions.value = roles
    departmentOptions.value = departments
  } catch {
    // 统一错误处理
  }
}

function handlePageChange(page: number) {
  query.page = page
  loadList()
}

function handleSizeChange(size: number) {
  query.page = 1
  query.page_size = size
  loadList()
}

/* -------------------- 新增 / 编辑 -------------------- */

function openCreateDialog() {
  editingId.value = ''
  dialogTitle.value = '新建成员'
  Object.assign(form, {
    username: '',
    email: '',
    display_name: '',
    password: '',
    role_ids: [],
    department_id: null,
    is_active: true
  })
  dialogVisible.value = true
}

function openEditDialog(row: MemberOut) {
  editingId.value = row.id
  dialogTitle.value = `编辑成员 - ${row.display_name}`
  Object.assign(form, {
    username: row.username,
    email: row.email,
    display_name: row.display_name,
    password: '',
    role_ids: [...row.role_ids],
    department_id: row.department_id,
    is_active: row.is_active
  })
  dialogVisible.value = true
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  try {
    if (editingId.value) {
      // 编辑：PATCH 只提交有权限修改的字段（v0.4.0：PATCH 只更新提交字段）
      const data: MemberPatch = {
        is_active: form.is_active,
        department_id: form.department_id
      }
      // role_ids 只有公司所有者能改，非所有者不要提交这个字段，否则 403
      if (userStore.isTenantOwner) {
        data.role_ids = form.role_ids
      }
      await tenantApi.updateMember(editingId.value, data)
      ElMessage.success('修改成功')
    } else {
      // 新建：MemberCreate（v0.4.0：username / password 均必填）
      const data: MemberCreate = {
        username: form.username,
        email: form.email,
        display_name: form.display_name,
        password: form.password,
        role_ids: form.role_ids,
        department_id: form.department_id
      }
      await tenantApi.createMember(data)
      ElMessage.success('成员创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch {
    // 统一错误处理
  }
}

/** 快速切换启用/禁用（表格里的开关） */
async function handleToggleActive(row: MemberOut, value: boolean) {
  try {
    await tenantApi.updateMember(row.id, { is_active: value })
    ElMessage.success(value ? '已启用' : '已禁用')
  } catch {
    // 失败时把开关恢复原状
    row.is_active = !value
  }
}

onMounted(() => {
  loadList()
  loadOptions()
})
</script>

<template>
  <div class="page-container">
    <div class="page-card">
      <div class="table-toolbar">
        <div class="toolbar-left">
          <span class="table-title">成员管理</span>
          <span class="text-secondary">共 {{ total }} 位成员</span>
        </div>
        <div class="toolbar-right">
          <el-button :icon="Refresh" @click="loadList">刷新</el-button>
          <!-- v0.4.0：添加成员接口仅公司所有者可调用 -->
          <el-button
            v-if="userStore.isTenantOwner"
            type="primary"
            :icon="Plus"
            @click="openCreateDialog"
          >
            新建成员
          </el-button>
        </div>
      </div>

      <el-table :data="list" v-loading="loading" border stripe style="width: 100%">
        <el-table-column prop="display_name" label="姓名" width="120" />
        <el-table-column prop="username" label="登录名" width="120" />
        <el-table-column prop="email" label="邮箱" min-width="180" show-overflow-tooltip />
        <el-table-column label="角色" min-width="180">
          <template #default="{ row }">
            <template v-if="row.role_ids.length">
              <el-tag
                v-for="rid in row.role_ids"
                :key="rid"
                size="small"
                style="margin-right: 4px"
              >
                {{ roleOptions.find((r) => r.id === rid)?.name || rid.slice(0, 6) }}
              </el-tag>
            </template>
            <span v-else class="text-secondary">未分配</span>
          </template>
        </el-table-column>
        <el-table-column label="部门" width="130">
          <template #default="{ row }">
            {{ departmentOptions.find((d) => d.id === row.department_id)?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <!-- 拥有者不允许禁用，直接显示标签 -->
            <el-tag v-if="row.is_owner" type="warning" size="small">拥有者</el-tag>
            <el-switch
              v-else
              :model-value="row.is_active"
              size="small"
              @change="handleToggleActive(row, $event as boolean)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEditDialog(row)">编辑</el-button>
          </template>
        </el-table-column>
      </el-table>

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

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="登录名" prop="username">
          <el-input v-model="form.username" placeholder="登录账号（公司内唯一）" :disabled="!!editingId" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="联系邮箱" :disabled="!!editingId" />
        </el-form-item>
        <el-form-item label="姓名" prop="display_name">
          <el-input v-model="form.display_name" placeholder="显示名称" :disabled="!!editingId" />
        </el-form-item>
        <el-form-item v-if="!editingId" label="初始密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            placeholder="新账号必填 6~128 位"
          />
        </el-form-item>
        <!-- v0.4.0：修改 role_ids 额外要求公司所有者身份，非所有者只读展示 -->
        <el-form-item label="角色">
          <el-select
            v-model="form.role_ids"
            multiple
            :disabled="!!editingId && !userStore.isTenantOwner"
            placeholder="可多选"
            style="width: 100%"
          >
            <el-option
              v-for="r in roleOptions"
              :key="r.id"
              :label="r.name"
              :value="r.id"
            />
          </el-select>
          <div
            v-if="editingId && !userStore.isTenantOwner"
            class="text-secondary"
            style="margin-top: 4px"
          >
            仅公司所有者可调整成员角色
          </div>
        </el-form-item>
        <el-form-item label="部门">
          <!-- v0.6.3：部门是嵌套树，用 tree-select 才能选到子部门 -->
          <el-tree-select
            v-model="form.department_id"
            :data="departmentOptions"
            :props="{ label: 'name', value: 'id', children: 'children' }"
            node-key="id"
            check-strictly
            clearable
            placeholder="不选择则无部门"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item v-if="editingId" label="启用状态">
          <el-switch v-model="form.is_active" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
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
</style>
