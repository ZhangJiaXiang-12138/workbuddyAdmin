<script setup lang="ts">
/** 流程表单（数据库 menu ID 40，权限码 bpm:form:*） */
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type { BpmForm, FormCreate, FormUpdate } from '@/types/bpm'

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const list = ref<BpmForm[]>([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 20, keyword: '', is_active: undefined as boolean | undefined })

const dialogVisible = ref(false)
const editing = ref<BpmForm | null>(null)
const formRef = ref<FormInstance>()
const form = reactive({ code: '', name: '', description: '', is_active: true })
const rules: FormRules = {
  code: [{ required: true, message: '请输入表单编码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入表单名称', trigger: 'blur' }]
}

const canCreate = () => userStore.hasPerm('bpm:form:create')
const canUpdate = () => userStore.hasPerm('bpm:form:update')
const canDelete = () => userStore.hasPerm('bpm:form:delete')

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.keyword) params.keyword = query.keyword
    if (query.is_active !== undefined) params.is_active = query.is_active
    const res = await bpmApi.formList(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}

function openCreate() {
  editing.value = null
  Object.assign(form, { code: '', name: '', description: '', is_active: true })
  dialogVisible.value = true
}

function openEdit(row: BpmForm) {
  editing.value = row
  Object.assign(form, { code: row.code || '', name: row.name || '', description: row.description || '', is_active: row.is_active !== false })
  dialogVisible.value = true
}

async function submit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  try {
    if (editing.value) {
      const data: FormUpdate = {
        expected_revision: editing.value.revision || 1,
        name: form.name,
        description: form.description,
        is_active: form.is_active
      }
      await bpmApi.formUpdate(editing.value.id!, data)
      ElMessage.success('修改成功')
    } else {
      const data: FormCreate = { code: form.code, name: form.name, description: form.description }
      await bpmApi.formCreate(data)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch { /* 统一错误处理 */ }
}

async function remove(row: BpmForm) {
  try {
    await ElMessageBox.confirm(`确认删除表单「${row.name}」？已发布或被引用的表单无法删除。`, '提示', { type: 'warning' })
    await bpmApi.formDelete(row.id!, { expected_revision: row.revision || 1 })
    ElMessage.success('已删除')
    loadList()
  } catch { /* 取消或失败 */ }
}

/** 进入版本管理，由 VersionView 通过 formId 参数区分表单/模板 */
function manageVersions(row: BpmForm) {
  router.push({ path: '/bpm-versions', query: { form_id: row.id! } })
}

onMounted(loadList)
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>流程表单</span>
          <div>
            <el-button :icon="Refresh" @click="loadList">刷新</el-button>
            <el-button v-if="canCreate()" type="primary" :icon="Plus" @click="openCreate">新增表单</el-button>
          </div>
        </div>
      </template>
      <el-form :inline="true" class="filter">
        <el-form-item label="关键词"><el-input v-model="query.keyword" clearable placeholder="编码或名称" style="width: 180px" /></el-form-item>
        <el-form-item><el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button></el-form-item>
      </el-form>
      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column prop="code" label="编码" width="130" />
        <el-table-column prop="name" label="表单名称" min-width="160" />
        <el-table-column prop="description" label="说明" min-width="160" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }"><el-tag :type="row.is_active ? 'success' : 'info'" size="small">{{ row.is_active ? '启用' : '停用' }}</el-tag></template>
        </el-table-column>
        <el-table-column label="当前版本" width="110">
          <template #default="{ row }">{{ row.current_version_id || '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="210" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="manageVersions(row)">版本</el-button>
            <el-button v-if="canUpdate()" link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="canDelete()" link type="danger" size="small" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-model:current-page="query.page" v-model:page-size="query.page_size" :total="total"
        :page-sizes="[20, 50, 100]" layout="total, sizes, prev, pager, next" class="pager"
        @current-change="loadList" @size-change="() => { query.page = 1; loadList() }" />
    </el-card>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑表单' : '新增表单'" width="480px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="表单编码" prop="code"><el-input v-model="form.code" :disabled="!!editing" /></el-form-item>
        <el-form-item label="表单名称" prop="name"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="说明"><el-input v-model="form.description" type="textarea" :rows="2" /></el-form-item>
        <el-form-item label="启用"><el-switch v-model="form.is_active" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.filter { margin-bottom: 12px; }
.pager { margin-top: 16px; justify-content: flex-end; }
</style>
