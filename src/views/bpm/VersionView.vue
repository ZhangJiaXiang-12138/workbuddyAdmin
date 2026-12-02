<script setup lang="ts">
/**
 * 流程版本（表单版本 + 流程模板版本）
 * 数据库 menu ID 42。通过路由 query 区分：form_id / definition_id
 */
import { ref, reactive, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Plus } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type { BpmFormVersionSummary, BpmDefinitionVersionSummary, BpmValidation, VersionCreate, Revision, Retire } from '@/types/bpm'

type Row = (BpmFormVersionSummary | BpmDefinitionVersionSummary) & { kind?: 'form' | 'definition' }

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const kind = computed<'form' | 'definition'>(() => route.query.definition_id ? 'definition' : 'form')
const ownerId = computed(() => String(route.query.definition_id || route.query.form_id || ''))

const loading = ref(false)
const list = ref<Row[]>([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 20, status: '' })
const title = computed(() => kind.value === 'form' ? '表单版本' : '流程版本')

const canUpdate = () => userStore.hasPerm('bpm:definition:update') || userStore.hasPerm('bpm:form:update')
const canDelete = () => userStore.hasPerm('bpm:definition:delete') || userStore.hasPerm('bpm:form:delete')
const canPublish = () => userStore.hasPerm('bpm:definition:publish') || userStore.hasPerm('bpm:form:publish')

async function loadList() {
  if (!ownerId.value) return
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.status) params.status = query.status
    const res = kind.value === 'form'
      ? await bpmApi.formVersions(ownerId.value, params)
      : await bpmApi.definitionVersions(ownerId.value, params)
    list.value = ((res.items || []) as Row[]).map(r => ({ ...r, kind: kind.value }))
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}

async function createVersion() {
  if (!ownerId.value) return
  try {
    const data: VersionCreate = { source_version_id: null }
    if (kind.value === 'form') await bpmApi.formNewVersion(ownerId.value, data)
    else await bpmApi.definitionNewVersion(ownerId.value, data)
    ElMessage.success('草稿版本已创建')
    loadList()
  } catch { /* 统一错误处理 */ }
}

function validate(v: BpmValidation) {
  if (v.valid) ElMessage.success('校验通过')
  else ElMessage.warning(`校验未通过：${(v.errors || []).map(e => e.message).join('；')}`)
}

async function doValidate(row: Row) {
  try {
    const res = kind.value === 'form'
      ? await bpmApi.formVersionValidate(row.id!)
      : await bpmApi.definitionVersionValidate(row.id!)
    validate(res)
  } catch { /* 统一错误处理 */ }
}

async function doPublish(row: Row) {
  if (kind.value === 'definition') {
    // 流程模板发布需同时校验模板 revision，先取详情
    try {
      const def = await bpmApi.definitionDetail(ownerId.value)
      const data = { expected_revision: row.revision || 1, expected_definition_revision: def.revision || 1 }
      await bpmApi.definitionVersionPublish(row.id!, data)
      ElMessage.success('已发布')
      loadList()
    } catch { /* 统一错误处理 */ }
  } else {
    try {
      await bpmApi.formVersionPublish(row.id!, { expected_revision: row.revision || 1 } as Revision)
      ElMessage.success('已发布')
      loadList()
    } catch { /* 统一错误处理 */ }
  }
}

async function doRetire(row: Row) {
  try {
    const reason = await ElMessageBox.prompt('请输入停用原因', '停用版本', {
      inputPattern: /\S+/, inputErrorMessage: '原因不能为空'
    }).then(r => r.value).catch(() => '')
    if (!reason) return
    const data: Retire = { expected_revision: row.revision || 1, reason }
    if (kind.value === 'form') await bpmApi.formVersionRetire(row.id!, data)
    else await bpmApi.definitionVersionRetire(row.id!, data)
    ElMessage.success('已停用')
    loadList()
  } catch { /* 取消或失败 */ }
}

async function doDelete(row: Row) {
  try {
    await ElMessageBox.confirm(`确认删除版本 ${row.version_no}？被引用时无法删除。`, '提示', { type: 'warning' })
    if (kind.value === 'form') await bpmApi.formVersionDelete(row.id!, { expected_revision: row.revision || 1 })
    else await bpmApi.definitionVersionDelete(row.id!, { expected_revision: row.revision || 1 })
    ElMessage.success('已删除')
    loadList()
  } catch { /* 取消或失败 */ }
}

function doDesign(row: Row) {
  router.push({ path: '/bpm-designer', query: { [kind.value === 'form' ? 'form_id' : 'definition_id']: ownerId.value, version_id: row.id! } })
}

watch(() => route.query, () => { query.page = 1; loadList() })
onMounted(loadList)
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>{{ title }}（{{ ownerId || '未指定' }}）</span>
          <div>
            <el-button :icon="Refresh" @click="loadList">刷新</el-button>
            <el-button v-if="canUpdate() && ownerId" type="primary" :icon="Plus" @click="createVersion">新建草稿</el-button>
          </div>
        </div>
      </template>
      <el-alert v-if="!ownerId" type="warning" :closable="false" show-icon
        text="请从「流程表单」或「流程模板」页面点击「版本」进入。" />
      <el-form :inline="true" class="filter">
        <el-form-item label="状态">
          <el-select v-model="query.status" clearable placeholder="全部" style="width: 140px">
            <el-option label="草稿" value="draft" /><el-option label="已发布" value="published" /><el-option label="已停用" value="retired" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button></el-form-item>
      </el-form>
      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column label="版本" width="90"><template #default="{ row }">v{{ row.version_no }}</template></el-table-column>
        <el-table-column prop="status" label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 'published' ? 'success' : row.status === 'retired' ? 'info' : 'warning'" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="revision" label="版本锁" width="90" />
        <el-table-column prop="published_by" label="发布人" width="120" />
        <el-table-column prop="published_at" label="发布时间" width="170" />
        <el-table-column prop="created_at" label="创建时间" width="170" />
        <el-table-column label="操作" width="290" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canUpdate()" link type="primary" size="small" @click="doDesign(row)">设计</el-button>
            <el-button link size="small" @click="doValidate(row)">校验</el-button>
            <el-button v-if="canPublish()" link type="success" size="small" @click="doPublish(row)">发布</el-button>
            <el-button v-if="canPublish()" link size="small" @click="doRetire(row)">停用</el-button>
            <el-button v-if="canDelete()" link type="danger" size="small" @click="doDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination v-model:current-page="query.page" v-model:page-size="query.page_size" :total="total"
        :page-sizes="[20, 50, 100]" layout="total, sizes, prev, pager, next" class="pager"
        @current-change="loadList" @size-change="() => { query.page = 1; loadList() }" />
    </el-card>
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.filter { margin-bottom: 12px; }
.pager { margin-top: 16px; justify-content: flex-end; }
</style>
