<script setup lang="ts">
/**
 * ============================================================
 * 角色管理页（对齐后端 v0.4.0）
 * ------------------------------------------------------------
 * 角色写操作仅公司所有者可用（普通员工即使有权限码也不行）。
 * 授权分两部分，提交时都传给后端（后端合并生效）：
 *   1. menu_ids   —— 菜单/按钮树勾选（来自 /tenant/role-menu-options）
 *   2. permissions —— 权限点勾选（来自 /tenant/permissions）
 * 注意：PUT 全量替换，两项都不传会清空授权。
 * ============================================================
 */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { tenantApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type { RoleOut, RoleInput, PermissionOut, MenuTree, PageQuery } from '@/types'

const userStore = useUserStore()

/* -------------------- 列表状态 -------------------- */
const loading = ref(false)
const list = ref<RoleOut[]>([])
const total = ref(0)
const query = reactive<PageQuery>({ page: 1, page_size: 20 })

/* -------------------- 授权选项 -------------------- */
/** 权限点字典（checkbox 勾选来源） */
const permissions = ref<PermissionOut[]>([])
/** 可授权菜单树（来自 role-menu-options，仅套餐范围内） */
const menuOptions = ref<MenuTree[]>([])
/** el-tree 配置 */
const treeProps = { children: 'children', label: 'name' }
/** 菜单树实例，用来取半选/全选节点 */
const menuTreeRef = ref()

/* -------------------- 弹窗状态 -------------------- */
const dialogVisible = ref(false)
const dialogTitle = ref('')
const editingId = ref<string>('')
const formRef = ref<FormInstance>()

const form = reactive({
  name: '',
  description: '',
  permissions: [] as string[],
  menu_ids: [] as string[]
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }]
}

/* -------------------- 数据加载 -------------------- */

async function loadList() {
  loading.value = true
  try {
    const res = await tenantApi.listRoles(query)
    list.value = res.items
    total.value = res.total
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
}

/** 并行加载权限字典与可授权菜单树 */
async function loadOptions() {
  try {
    const [perms, menus] = await Promise.all([
      tenantApi.listPermissions(),
      tenantApi.listRoleMenuOptions()
    ])
    permissions.value = perms
    menuOptions.value = menus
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

/* -------------------- 新增 / 编辑 / 删除 -------------------- */

function openCreateDialog() {
  editingId.value = ''
  dialogTitle.value = '新建角色'
  Object.assign(form, { name: '', description: '', permissions: [], menu_ids: [] })
  dialogVisible.value = true
}

function openEditDialog(row: RoleOut) {
  editingId.value = row.id
  dialogTitle.value = `编辑角色 - ${row.name}`
  Object.assign(form, {
    name: row.name,
    description: row.description,
    permissions: [...row.permissions],
    menu_ids: [...row.menu_ids]
  })
  dialogVisible.value = true
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  // 菜单树：提交勾选节点 + 半选父节点（父目录要显式勾选才能生效）
  const checkedKeys = menuTreeRef.value?.getCheckedKeys() || []
  const halfCheckedKeys = menuTreeRef.value?.getHalfCheckedKeys() || []
  const menuIds = [...checkedKeys, ...halfCheckedKeys]

  const data: RoleInput = {
    name: form.name,
    description: form.description,
    permissions: form.permissions,
    menu_ids: menuIds
  }

  try {
    if (editingId.value) {
      await tenantApi.replaceRole(editingId.value, data)
      ElMessage.success('修改成功')
    } else {
      await tenantApi.createRole(data)
      ElMessage.success('角色创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch {
    // 统一错误处理
  }
}

async function handleDelete(row: RoleOut) {
  try {
    await ElMessageBox.confirm(
      `确定要删除角色「${row.name}」吗？拥有该角色的成员将失去对应权限。`,
      '警告',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    )
    await tenantApi.deleteRole(row.id)
    ElMessage.success('删除成功')
    loadList()
  } catch {
    // 取消就不处理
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
          <span class="table-title">角色权限</span>
          <span class="text-secondary">共 {{ total }} 个角色</span>
        </div>
        <div class="toolbar-right">
          <el-button :icon="Refresh" @click="loadList">刷新</el-button>
          <el-button
            v-if="userStore.isTenantOwner"
            type="primary"
            :icon="Plus"
            @click="openCreateDialog"
          >
            新建角色
          </el-button>
        </div>
      </div>

      <el-table :data="list" v-loading="loading" border stripe style="width: 100%">
        <el-table-column prop="name" label="角色名称" width="150" />
        <el-table-column prop="description" label="描述" min-width="160" show-overflow-tooltip />
        <el-table-column label="菜单" width="90">
          <template #default="{ row }">
            <el-tag size="small" type="success">{{ row.menu_ids.length }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="权限数量" width="100">
          <template #default="{ row }">
            <el-tag size="small" type="info">{{ row.permissions.length }} 项</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <template v-if="userStore.isTenantOwner">
              <el-button link type="primary" @click="openEditDialog(row)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
            </template>
            <span v-else class="text-secondary">仅所有者可管理</span>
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
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="640px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="角色名称" prop="name">
          <el-input v-model="form.name" placeholder="如：运营专员" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" placeholder="角色职责说明" />
        </el-form-item>

        <el-form-item label="菜单授权">
          <div class="tree-box">
            <el-tree
              ref="menuTreeRef"
              :data="menuOptions"
              :props="treeProps"
              node-key="id"
              show-checkbox
              default-expand-all
              :default-checked-keys="form.menu_ids"
            />
          </div>
          <div class="text-secondary" style="margin-top: 4px">
            勾选该角色可访问的菜单与按钮（父目录会自动带上）
          </div>
        </el-form-item>

        <el-form-item label="权限点">
          <el-checkbox-group v-model="form.permissions" class="permission-group">
            <el-checkbox
              v-for="p in permissions"
              :key="p.code"
              :value="p.code"
              border
              size="small"
            >
              {{ p.name }}
            </el-checkbox>
          </el-checkbox-group>
          <div class="text-secondary" style="margin-top: 8px">
            已选 {{ form.permissions.length }} 项权限
          </div>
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
.toolbar-right { display: flex; align-items: center; gap: 12px; }
.table-title { font-size: 16px; font-weight: 600; }
.permission-group { display: flex; flex-wrap: wrap; gap: 8px; }
.permission-group :deep(.el-checkbox) { margin-right: 0; min-width: 140px; }
.tree-box {
  width: 100%;
  max-height: 220px;
  overflow-y: auto;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 8px;
}
</style>
