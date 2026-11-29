<script setup lang="ts">
/**
 * ============================================================
 * 平台菜单管理页（仅平台管理员）
 * ------------------------------------------------------------
 * 对应接口：
 *   GET    /api/v1-web/platform/menus              完整菜单树
 *   GET    /api/v1-web/platform/permissions        权限标识字典
 *   POST   /api/v1-web/platform/menus              新增菜单/目录/按钮
 *   PUT    /api/v1-web/platform/menus/{id}         全量替换
 *   DELETE /api/v1-web/platform/menus/{id}         删除未使用菜单
 *
 * 规则（后端强制）：
 *   - 根节点必须是目录；目录下放目录/页面，页面下放按钮
 *   - 内置菜单(built_in)的 类型/归属/权限绑定 不可改，名称/路由/图标/排序可改
 *   - 内置菜单不可删除
 * ============================================================
 */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { platformApi } from '@/api'
import type {
  MenuTree,
  MenuInput,
  PermissionOut,
  MenuType,
  MenuAudience
} from '@/types'

const loading = ref(false)
const menuTree = ref<MenuTree[]>([])
const permissions = ref<PermissionOut[]>([])

/* -------------------- 弹窗 -------------------- */
const dialogVisible = ref(false)
const dialogTitle = ref('')
const editingId = ref<string>('')
const formRef = ref<FormInstance>()

const form = reactive({
  name: '',
  type: 'menu' as MenuType,
  audience: 'shared' as MenuAudience,
  parent_id: '' as string | null,
  route_path: '',
  component_path: '',
  icon: '',
  permission_code: '' as string | null,
  sort_order: 0,
  is_active: true
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  audience: [{ required: true, message: '请选择归属', trigger: 'change' }]
}

/** 当前编辑的节点是否内置（内置节点限制修改字段） */
const editingBuiltIn = ref(false)

/** 类型中文 */
function typeLabel(type: MenuType) {
  return { directory: '目录', menu: '页面', button: '按钮' }[type] || type
}
function audienceLabel(a: MenuAudience) {
  return { platform: '平台', tenant: '租户', shared: '共用' }[a] || a
}

/* -------------------- 数据加载 -------------------- */

async function loadTree() {
  loading.value = true
  try {
    menuTree.value = await platformApi.listMenuTree()
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
}

async function loadPermissions() {
  try {
    permissions.value = await platformApi.listPlatformPermissions()
  } catch {
    // 统一错误处理
  }
}

/* -------------------- 新增 / 编辑 / 删除 -------------------- */

function openCreateDialog(parent: MenuTree | null = null) {
  editingId.value = ''
  editingBuiltIn.value = false
  dialogTitle.value = '新增菜单'
  Object.assign(form, {
    name: '',
    type: parent ? 'menu' : 'directory',
    audience: parent?.audience || 'shared',
    parent_id: parent?.id || null,
    route_path: '',
    component_path: '',
    icon: '',
    permission_code: null,
    sort_order: 0,
    is_active: true
  })
  dialogVisible.value = true
}

function openEditDialog(row: MenuTree) {
  editingId.value = row.id
  editingBuiltIn.value = row.built_in
  dialogTitle.value = `编辑菜单 - ${row.name}`
  Object.assign(form, {
    name: row.name,
    type: row.type,
    audience: row.audience,
    parent_id: row.parent_id,
    route_path: row.route_path || '',
    component_path: row.component_path || '',
    icon: row.icon || '',
    permission_code: row.permission_code || null,
    sort_order: row.sort_order,
    is_active: row.is_active
  })
  dialogVisible.value = true
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  // 后端不接受未定义字段；按 MenuInput 契约构造
  const data: MenuInput = {
    name: form.name,
    type: form.type,
    audience: form.audience,
    parent_id: form.parent_id || null,
    route_path: form.route_path,
    component_path: form.component_path,
    icon: form.icon,
    permission_code: form.permission_code || null,
    sort_order: form.sort_order,
    is_active: form.is_active
  }

  try {
    if (editingId.value) {
      await platformApi.replaceMenu(editingId.value, data)
      ElMessage.success('修改成功')
    } else {
      await platformApi.createMenu(data)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadTree()
  } catch {
    // 统一错误处理
  }
}

async function handleDelete(row: MenuTree) {
  try {
    await ElMessageBox.confirm(
      `确定删除菜单「${row.name}」吗？被角色或套餐引用时无法删除。`,
      '警告',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    )
    await platformApi.deleteMenu(row.id)
    ElMessage.success('删除成功')
    loadTree()
  } catch {
    // 取消就不处理
  }
}

onMounted(() => {
  loadTree()
  loadPermissions()
})
</script>

<template>
  <div class="page-container">
    <div class="page-card">
      <div class="table-toolbar">
        <div class="toolbar-left">
          <span class="table-title">菜单管理</span>
          <span class="text-secondary">平台功能入口与权限点定义</span>
        </div>
        <div class="toolbar-right">
          <el-button :icon="Refresh" @click="loadTree">刷新</el-button>
          <el-button type="primary" :icon="Plus" @click="openCreateDialog()">新增根目录</el-button>
        </div>
      </div>

      <el-table
        :data="menuTree"
        v-loading="loading"
        row-key="id"
        :tree-props="{ children: 'children' }"
        border
        default-expand-all
        style="width: 100%"
      >
        <el-table-column prop="name" label="名称" min-width="200" />
        <el-table-column label="类型" width="90">
          <template #default="{ row }">
            <el-tag size="small" :type="row.type === 'button' ? 'warning' : row.type === 'directory' ? 'info' : 'success'">
              {{ typeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="归属" width="80">
          <template #default="{ row }">{{ audienceLabel(row.audience) }}</template>
        </el-table-column>
        <el-table-column prop="route_path" label="路由" min-width="160" show-overflow-tooltip />
        <el-table-column prop="permission_code" label="权限标识" min-width="180" show-overflow-tooltip />
        <el-table-column label="标记" width="130">
          <template #default="{ row }">
            <el-tag v-if="row.built_in" size="small" type="info">内置</el-tag>
            <el-tag v-if="row.base_access" size="small" type="success" style="margin-left: 4px">基础</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.type !== 'button'" link type="primary" @click="openCreateDialog(row)">
              新增子项
            </el-button>
            <el-button link type="primary" @click="openEditDialog(row)">编辑</el-button>
            <el-button v-if="!row.built_in" link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="菜单显示名称" />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="form.type" :disabled="editingBuiltIn" style="width: 100%">
            <el-option label="目录" value="directory" />
            <el-option label="页面" value="menu" />
            <el-option label="按钮" value="button" />
          </el-select>
        </el-form-item>
        <el-form-item label="归属" prop="audience">
          <el-select v-model="form.audience" :disabled="editingBuiltIn" style="width: 100%">
            <el-option label="平台专属" value="platform" />
            <el-option label="租户专属" value="tenant" />
            <el-option label="两端共用" value="shared" />
          </el-select>
        </el-form-item>
        <el-form-item label="路由路径">
          <el-input v-model="form.route_path" placeholder="如 /tenant/member（按钮留空）" />
        </el-form-item>
        <el-form-item label="组件路径">
          <el-input v-model="form.component_path" placeholder="如 tenant/member/index（按钮留空）" />
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="form.icon" placeholder="Element Plus 图标名，如 Menu" />
        </el-form-item>
        <el-form-item label="权限标识">
          <el-select
            v-model="form.permission_code"
            clearable
            filterable
            :disabled="editingBuiltIn"
            placeholder="选择后端已有权限（目录可留空）"
            style="width: 100%"
          >
            <el-option
              v-for="p in permissions"
              :key="p.code"
              :label="`${p.name} (${p.code})`"
              :value="p.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort_order" :min="0" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="form.is_active" />
        </el-form-item>
        <el-alert
          v-if="editingBuiltIn"
          title="内置菜单：类型、归属、权限绑定不可修改，且不可删除"
          type="info"
          :closable="false"
        />
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 12px; }
.table-title { font-size: 16px; font-weight: 600; }
</style>
