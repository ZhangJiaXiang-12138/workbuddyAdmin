<script setup lang="ts">
/**
 * ============================================================
 * 部门管理页
 * ------------------------------------------------------------
 * 对应接口：
 *   GET    /api/v1-web/tenant/departments           完整部门树（v0.6.3 起不分页）
 *   POST   /api/v1-web/tenant/departments           新建
 *   PUT    /api/v1-web/tenant/departments/{id}      全量更新
 *   DELETE /api/v1-web/tenant/departments/{id}      删除
 *
 * 层级展示：后端直接返回 children 嵌套树，前端不再建树；
 * el-table 用 row-key + tree-props 渲染成树形表格。
 * ============================================================
 */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { tenantApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type { DepartmentOut, DepartmentInput } from '@/types'

/** 部门写操作需要 tenant:department:update 权限 */
const userStore = useUserStore()

const loading = ref(false)
/** v0.6.3：后端直接返回嵌套树（DepartmentOut 自带 children），前端不再建树 */
const list = ref<DepartmentOut[]>([])
const total = ref(0)

const dialogVisible = ref(false)
const dialogTitle = ref('')
const editingId = ref<string>('')
const formRef = ref<FormInstance>()

const form = reactive({
  name: '',
  parent_id: '' as string | null
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入部门名称', trigger: 'blur' }]
}

async function loadList() {
  loading.value = true
  try {
    // v0.6.3：直接返回树数组，不再分页、不再有 items/total
    const res = await tenantApi.listDepartments()
    list.value = res
    total.value = res.length
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
}

function openCreateDialog(parentId: string | null = null) {
  editingId.value = ''
  dialogTitle.value = '新建部门'
  // 如果从某行点"新增子部门"，自动把该行设为父部门
  Object.assign(form, { name: '', parent_id: parentId })
  dialogVisible.value = true
}

function openEditDialog(row: DepartmentOut) {
  editingId.value = row.id
  dialogTitle.value = `编辑部门 - ${row.name}`
  Object.assign(form, { name: row.name, parent_id: row.parent_id })
  dialogVisible.value = true
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  const data: DepartmentInput = {
    name: form.name,
    parent_id: form.parent_id || null
  }

  try {
    if (editingId.value) {
      await tenantApi.replaceDepartment(editingId.value, data)
      ElMessage.success('修改成功')
    } else {
      await tenantApi.createDepartment(data)
      ElMessage.success('部门创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch {
    // 统一错误处理
  }
}

async function handleDelete(row: DepartmentOut) {
  try {
    await ElMessageBox.confirm(
      `确定要删除部门「${row.name}」吗？`,
      '警告',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    )
    await tenantApi.deleteDepartment(row.id)
    ElMessage.success('删除成功')
    loadList()
  } catch {
    // 取消就不处理
  }
}

onMounted(loadList)
</script>

<template>
  <div class="page-container">
    <div class="page-card">
      <div class="table-toolbar">
        <div class="toolbar-left">
          <span class="table-title">部门管理</span>
          <span class="text-secondary">共 {{ total }} 个部门</span>
        </div>
        <div class="toolbar-right">
          <el-button :icon="Refresh" @click="loadList">刷新</el-button>
          <el-button
            v-if="userStore.hasPerm('tenant:department:update')"
            type="primary"
            :icon="Plus"
            @click="openCreateDialog()"
          >
            新建部门
          </el-button>
        </div>
      </div>

      <!--
        树形表格：
        row-key="id"          每行唯一标识
        :tree-props           告诉表格用 children 字段判断子级、parent_id 判断父级
        default-expand-all    默认展开所有层级
      -->
      <el-table
        :data="list"
        v-loading="loading"
        row-key="id"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        border
        default-expand-all
        style="width: 100%"
      >
        <el-table-column prop="name" label="部门名称" min-width="240" />
        <el-table-column prop="id" label="部门 ID" min-width="180" show-overflow-tooltip />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <template v-if="userStore.hasPerm('tenant:department:update')">
              <el-button link type="primary" @click="openCreateDialog(row.id)">
                新增子部门
              </el-button>
              <el-button link type="primary" @click="openEditDialog(row)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
            </template>
            <span v-else class="text-secondary">只读</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="480px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="部门名称" prop="name">
          <el-input v-model="form.name" placeholder="如：技术部" />
        </el-form-item>
        <el-form-item label="上级部门">
          <!-- 注意：这里要过滤掉当前编辑的部门自己，避免选自己当父级造成死循环 -->
          <el-select v-model="form.parent_id" clearable placeholder="不选择则为顶级部门" style="width: 100%">
            <el-option
              v-for="d in list.filter((item) => item.id !== editingId)"
              :key="d.id"
              :label="d.name"
              :value="d.id"
            />
          </el-select>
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
