<script setup lang="ts">
/** 流程分类（数据库 menu ID 39，权限码 bpm:category:*） */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type { BpmCategory, CategoryCreate, CategoryUpdate } from '@/types/bpm'

const userStore = useUserStore()
const loading = ref(false)
const list = ref<BpmCategory[]>([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 20, keyword: '', is_active: undefined as boolean | undefined })

const dialogVisible = ref(false)
const editing = ref<BpmCategory | null>(null)
const formRef = ref<FormInstance>()
const form = reactive({ name: '', sort_order: 0, is_active: true })
const rules: FormRules = { name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }] }

const canCreate = () => userStore.hasPerm('bpm:category:create')
const canUpdate = () => userStore.hasPerm('bpm:category:update')
const canDelete = () => userStore.hasPerm('bpm:category:delete')

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.keyword) params.keyword = query.keyword
    if (query.is_active !== undefined) params.is_active = query.is_active
    const res = await bpmApi.categories(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}

function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', sort_order: 0, is_active: true })
  dialogVisible.value = true
}

function openEdit(row: BpmCategory) {
  editing.value = row
  Object.assign(form, { name: row.name || '', sort_order: row.sort_order || 0, is_active: row.is_active !== false })
  dialogVisible.value = true
}

async function submit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  try {
    if (editing.value) {
      const data: CategoryUpdate = {
        expected_revision: editing.value.revision || 1,
        name: form.name,
        sort_order: form.sort_order,
        is_active: form.is_active
      }
      await bpmApi.categoryUpdate(editing.value.id!, data)
      ElMessage.success('修改成功')
    } else {
      const data: CategoryCreate = { name: form.name, sort_order: form.sort_order, is_active: form.is_active }
      await bpmApi.categoryCreate(data)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch { /* 统一错误处理 */ }
}

async function toggleActive(row: BpmCategory) {
  try {
    const data: CategoryUpdate = {
      expected_revision: row.revision || 1,
      name: row.name || '',
      sort_order: row.sort_order || 0,
      is_active: !row.is_active
    }
    await bpmApi.categoryUpdate(row.id!, data)
    ElMessage.success('已更新')
    loadList()
  } catch { /* 统一错误处理 */ }
}

async function remove(row: BpmCategory) {
  try {
    await ElMessageBox.confirm(`确认删除分类「${row.name}」？被引用时无法删除。`, '提示', { type: 'warning' })
    await bpmApi.categoryDelete(row.id!, { expected_revision: row.revision || 1 })
    ElMessage.success('已删除')
    loadList()
  } catch { /* 取消或失败 */ }
}

onMounted(loadList)
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>流程分类</span>
          <div>
            <el-button :icon="Refresh" @click="loadList">刷新</el-button>
            <el-button v-if="canCreate()" type="primary" :icon="Plus" @click="openCreate">新增分类</el-button>
          </div>
        </div>
      </template>
      <el-form :inline="true" class="filter">
        <el-form-item label="关键词"><el-input v-model="query.keyword" clearable placeholder="分类名称" style="width: 180px" /></el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.is_active" clearable placeholder="全部" style="width: 120px">
            <el-option label="启用" :value="true" /><el-option label="停用" :value="false" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button></el-form-item>
      </el-form>
      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column prop="name" label="分类名称" min-width="180" />
        <el-table-column prop="sort_order" label="排序" width="90" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }"><el-tag :type="row.is_active ? 'success' : 'info'" size="small">{{ row.is_active ? '启用' : '停用' }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="revision" label="版本" width="80" />
        <el-table-column prop="created_at" label="创建时间" width="170" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canUpdate()" link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="canUpdate()" link size="small" @click="toggleActive(row)">{{ row.is_active ? '停用' : '启用' }}</el-button>
            <el-button v-if="canDelete()" link type="danger" size="small" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-model:current-page="query.page" v-model:page-size="query.page_size" :total="total"
        :page-sizes="[20, 50, 100]" layout="total, sizes, prev, pager, next" class="pager"
        @current-change="loadList" @size-change="() => { query.page = 1; loadList() }" />
    </el-card>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑分类' : '新增分类'" width="440px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="分类名称" prop="name"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="form.sort_order" :min="0" /></el-form-item>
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
