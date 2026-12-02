<script setup lang="ts">
/** 流程模板（数据库 menu ID 41，权限码 bpm:definition:*） */
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { tenantApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type { BpmCategory, BpmDefinition, DefinitionCreate, DefinitionUpdate, ManagerGrant } from '@/types/bpm'

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const list = ref<BpmDefinition[]>([])
const total = ref(0)
const categories = ref<BpmCategory[]>([])
const query = reactive({ page: 1, page_size: 20, keyword: '', is_active: undefined as boolean | undefined, category_id: '' })

const dialogVisible = ref(false)
const editing = ref<BpmDefinition | null>(null)
const formRef = ref<FormInstance>()
const form = reactive({ code: '', name: '', description: '', category_id: '', icon: '', is_active: true })
const rules: FormRules = {
  code: [{ required: true, message: '请输入模板编码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
  category_id: [{ required: true, message: '请选择流程分类', trigger: 'change' }]
}

/** 管理人抽屉 */
const managerVisible = ref(false)
const managerDef = ref<BpmDefinition | null>(null)
const managerList = ref<ManagerGrant[]>([])
const allMembers = ref<{ id: string; display_name: string; username: string }[]>([])
const newManager = reactive({ member_id: '', can_design: false, can_publish: false, can_operate: true })

const canCreate = () => userStore.hasPerm('bpm:definition:create')
const canUpdate = () => userStore.hasPerm('bpm:definition:update')
const canDelete = () => userStore.hasPerm('bpm:definition:delete')
const canManage = () => userStore.hasPerm('bpm:definition:manage')

async function loadCategories() {
  try {
    const res = await bpmApi.categories({ page: 1, page_size: 100, is_active: true })
    categories.value = res.items || []
  } catch { /* 忽略 */ }
}

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.keyword) params.keyword = query.keyword
    if (query.is_active !== undefined) params.is_active = query.is_active
    if (query.category_id) params.category_id = query.category_id
    const res = await bpmApi.definitionList(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}

function openCreate() {
  editing.value = null
  Object.assign(form, { code: '', name: '', description: '', category_id: categories.value[0]?.id || '', icon: '', is_active: true })
  dialogVisible.value = true
}

function openEdit(row: BpmDefinition) {
  editing.value = row
  Object.assign(form, {
    code: row.code || '', name: row.name || '', description: row.description || '',
    category_id: row.category_id || '', icon: row.icon || '', is_active: row.is_active !== false
  })
  dialogVisible.value = true
}

async function submit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  try {
    if (editing.value) {
      const data: DefinitionUpdate = {
        expected_revision: editing.value.revision || 1,
        name: form.name, description: form.description, category_id: form.category_id,
        icon: form.icon, is_active: form.is_active
      }
      await bpmApi.definitionUpdate(editing.value.id!, data)
      ElMessage.success('修改成功')
    } else {
      const data: DefinitionCreate = {
        code: form.code, name: form.name, description: form.description,
        category_id: form.category_id, icon: form.icon
      }
      await bpmApi.definitionCreate(data)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch { /* 统一错误处理 */ }
}

async function remove(row: BpmDefinition) {
  try {
    await ElMessageBox.confirm(`确认删除模板「${row.name}」？已发布的模板无法删除。`, '提示', { type: 'warning' })
    await bpmApi.definitionDelete(row.id!, { expected_revision: row.revision || 1 })
    ElMessage.success('已删除')
    loadList()
  } catch { /* 取消或失败 */ }
}

function manageVersions(row: BpmDefinition) {
  router.push({ path: '/bpm-versions', query: { definition_id: row.id! } })
}

function design(row: BpmDefinition) {
  router.push({ path: '/bpm-designer', query: { definition_id: row.id!, version_id: row.current_version_id || '' } })
}

async function openManagers(row: BpmDefinition) {
  managerDef.value = row
  managerVisible.value = true
  try {
    const [mgrs, members] = await Promise.all([
      bpmApi.managers(row.id!),
      tenantApi.listAllMembers()
    ])
    managerList.value = (mgrs || []).filter(m => !!m.member_id).map(m => ({
      member_id: m.member_id!, can_design: m.can_design, can_publish: m.can_publish, can_operate: m.can_operate
    }))
    allMembers.value = (members || []).map(m => ({ id: m.id, display_name: m.display_name, username: m.username }))
  } catch {
    managerList.value = []
    allMembers.value = []
  }
}

async function addManager() {
  if (!newManager.member_id) { ElMessage.warning('请选择成员'); return }
  const def = managerDef.value
  if (!def) return
  const members: ManagerGrant[] = [
    ...managerList.value.filter(m => m.member_id !== newManager.member_id),
    { member_id: newManager.member_id, can_design: newManager.can_design, can_publish: newManager.can_publish, can_operate: newManager.can_operate }
  ]
  try {
    await bpmApi.setManagers(def.id!, { expected_revision: def.revision || 1, members })
    ElMessage.success('已保存')
    const res = await bpmApi.managers(def.id!)
    managerList.value = (res || []).filter(m => !!m.member_id).map(m => ({
      member_id: m.member_id!, can_design: m.can_design, can_publish: m.can_publish, can_operate: m.can_operate
    }))
  } catch { /* 统一错误处理 */ }
}

async function removeManager(memberId: string) {
  const def = managerDef.value
  if (!def) return
  const members = managerList.value.filter(m => m.member_id !== memberId)
  try {
    await bpmApi.setManagers(def.id!, { expected_revision: def.revision || 1, members })
    ElMessage.success('已移除')
    managerList.value = members
  } catch { /* 统一错误处理 */ }
}

onMounted(() => { loadCategories(); loadList() })
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>流程模板</span>
          <div>
            <el-button :icon="Refresh" @click="loadList">刷新</el-button>
            <el-button v-if="canCreate()" type="primary" :icon="Plus" @click="openCreate">新增模板</el-button>
          </div>
        </div>
      </template>
      <el-form :inline="true" class="filter">
        <el-form-item label="关键词"><el-input v-model="query.keyword" clearable placeholder="编码或名称" style="width: 160px" /></el-form-item>
        <el-form-item label="分类">
          <el-select v-model="query.category_id" clearable placeholder="全部" style="width: 150px">
            <el-option v-for="c in categories" :key="c.id" :label="c.name || ''" :value="c.id || ''" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button></el-form-item>
      </el-form>
      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column prop="code" label="编码" width="120" />
        <el-table-column prop="name" label="模板名称" min-width="150" />
        <el-table-column prop="description" label="说明" min-width="150" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }"><el-tag :type="row.is_active ? 'success' : 'info'" size="small">{{ row.is_active ? '启用' : '停用' }}</el-tag></template>
        </el-table-column>
        <el-table-column label="操作" width="290" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canUpdate()" link type="primary" size="small" @click="design(row)">设计</el-button>
            <el-button link size="small" @click="manageVersions(row)">版本</el-button>
            <el-button v-if="canManage()" link size="small" @click="openManagers(row)">管理人</el-button>
            <el-button v-if="canUpdate()" link size="small" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="canDelete()" link type="danger" size="small" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-model:current-page="query.page" v-model:page-size="query.page_size" :total="total"
        :page-sizes="[20, 50, 100]" layout="total, sizes, prev, pager, next" class="pager"
        @current-change="loadList" @size-change="() => { query.page = 1; loadList() }" />
    </el-card>

    <el-dialog v-model="dialogVisible" :title="editing ? '编辑模板' : '新增模板'" width="480px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="模板编码" prop="code"><el-input v-model="form.code" :disabled="!!editing" /></el-form-item>
        <el-form-item label="模板名称" prop="name"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="流程分类" prop="category_id">
          <el-select v-model="form.category_id" style="width: 100%">
            <el-option v-for="c in categories" :key="c.id" :label="c.name || ''" :value="c.id || ''" />
          </el-select>
        </el-form-item>
        <el-form-item label="图标"><el-input v-model="form.icon" placeholder="选填，Element Plus 图标名" /></el-form-item>
        <el-form-item label="说明"><el-input v-model="form.description" type="textarea" :rows="2" /></el-form-item>
        <el-form-item label="启用"><el-switch v-model="form.is_active" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submit">确定</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="managerVisible" title="流程管理人" size="500px">
      <el-alert type="info" :closable="false" show-icon
        text="管理人可设计、发布或运维该流程，权限受套餐与角色共同限制。" style="margin-bottom: 16px" />
      <el-table :data="managerList" size="small">
        <el-table-column label="成员">
          <template #default="{ row }">
            {{ allMembers.find(m => m.id === row.member_id)?.display_name || row.member_id }}
          </template>
        </el-table-column>
        <el-table-column label="设计" width="60"><template #default="{ row }"><el-tag v-if="row.can_design" type="success" size="small">是</el-tag></template></el-table-column>
        <el-table-column label="发布" width="60"><template #default="{ row }"><el-tag v-if="row.can_publish" type="success" size="small">是</el-tag></template></el-table-column>
        <el-table-column label="运维" width="60"><template #default="{ row }"><el-tag v-if="row.can_operate" type="success" size="small">是</el-tag></template></el-table-column>
        <el-table-column width="70"><template #default="{ row }"><el-button link type="danger" size="small" @click="removeManager(row.member_id)">移除</el-button></template></el-table-column>
      </el-table>
      <el-divider />
      <div class="manager-add">
        <el-select v-model="newManager.member_id" filterable placeholder="选择成员" style="width: 200px">
          <el-option v-for="m in allMembers" :key="m.id" :label="m.display_name || m.username" :value="m.id" />
        </el-select>
        <el-checkbox v-model="newManager.can_design">设计</el-checkbox>
        <el-checkbox v-model="newManager.can_publish">发布</el-checkbox>
        <el-checkbox v-model="newManager.can_operate">运维</el-checkbox>
        <el-button type="primary" size="small" @click="addManager">添加</el-button>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.filter { margin-bottom: 12px; }
.pager { margin-top: 16px; justify-content: flex-end; }
.manager-add { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
</style>
