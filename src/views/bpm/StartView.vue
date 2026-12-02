<script setup lang="ts">
/**
 * 发起流程（数据库 menu ID 45）
 * 接口：GET /bpm/start-catalog、GET /start-catalog/{definition_id}、POST /bpm/drafts、POST /drafts/{id}/submit
 */
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { makeIdempotencyKey } from '@/api/bpm'
import { useUserStore } from '@/stores/user'
import type { BpmStartItem, BpmStartDetail, DraftCreate } from '@/types/bpm'

const userStore = useUserStore()
const loading = ref(false)
const list = ref<BpmStartItem[]>([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 20, keyword: '' })

const dialogVisible = ref(false)
const detail = ref<BpmStartDetail | null>(null)
const title = ref('')
const formData = reactive<Record<string, unknown>>({})

const canStart = () => userStore.hasPerm('bpm:application:start')

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.keyword) params.keyword = query.keyword
    const res = await bpmApi.catalog(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}

async function openStart(item: BpmStartItem) {
  const versionId = item.definition_version_id
  if (!versionId) { ElMessage.warning('该流程没有可用版本'); return }
  try {
    detail.value = await bpmApi.catalogDetail(item.id!)
    title.value = `${item.name || '流程'} - 发起申请`
    Object.keys(formData).forEach(k => delete formData[k])
    dialogVisible.value = true
  } catch { /* 统一错误处理 */ }
}

/** 按后端 form_schema 渲染字段。form_schema 结构由表单设计器生成的 JSON Schema 决定 */
const fields = computed(() => {
  const schema = detail.value?.form_schema as { fields?: { key: string; label: string; type: string; required?: boolean; options?: { id: string; label: string }[] }[] } | undefined
  return schema?.fields || []
})

function fieldPerm(key: string): string {
  return detail.value?.field_permissions?.[key] || 'EDIT'
}

async function submitDraft() {
  if (!detail.value) return
  try {
    const dvId = detail.value.definition_version_id || ''
    const data: DraftCreate = { definition_version_id: dvId, title: title.value, form_data: { ...formData } }
    const draft = await bpmApi.draftCreate(data, { 'Idempotency-Key': makeIdempotencyKey() })
    if (draft.id) {
      await bpmApi.draftSubmit(draft.id, { expected_revision: draft.revision || 1 }, { 'Idempotency-Key': makeIdempotencyKey() })
    }
    ElMessage.success('已提交审批')
    dialogVisible.value = false
  } catch { /* 统一错误处理 */ }
}

onMounted(loadList)
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header"><span>发起流程</span><el-button :icon="Refresh" @click="loadList">刷新</el-button></div>
      </template>
      <el-form :inline="true" class="filter">
        <el-form-item label="关键词"><el-input v-model="query.keyword" clearable placeholder="流程名称" style="width: 180px" /></el-form-item>
        <el-form-item><el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button></el-form-item>
      </el-form>
      <el-row :gutter="12">
        <el-col v-for="item in list" :key="item.id" :xs="24" :sm="12" :md="8" :lg="6">
          <el-card shadow="hover" class="flow-card" @click="openStart(item)">
            <div class="flow-name">{{ item.icon }} {{ item.name }}</div>
            <div class="flow-desc">{{ item.description || item.category_name || '暂无说明' }}</div>
          </el-card>
        </el-col>
      </el-row>
      <el-empty v-if="!list.length" description="暂无可发起的流程" />
      <el-pagination v-model:current-page="query.page" v-model:page-size="query.page_size" :total="total"
        :page-sizes="[20, 50, 100]" layout="total, sizes, prev, pager, next" class="pager"
        @current-change="loadList" @size-change="() => { query.page = 1; loadList() }" />
    </el-card>

    <el-dialog v-model="dialogVisible" :title="title" width="600px">
      <el-form label-width="110px">
        <el-form-item label="申请标题"><el-input v-model="title" /></el-form-item>
        <template v-for="f in fields" :key="f.key">
          <el-form-item v-if="fieldPerm(f.key) !== 'HIDDEN'" :label="f.label" :required="f.required">
            <el-input v-if="['text', 'textarea'].includes(f.type)" v-model="formData[f.key] as string"
              :type="f.type === 'textarea' ? 'textarea' : 'text'" :disabled="fieldPerm(f.key) === 'READ'" />
            <el-input-number v-else-if="f.type === 'integer' || f.type === 'decimal'" v-model="formData[f.key] as number"
              :disabled="fieldPerm(f.key) === 'READ'" />
            <el-select v-else-if="f.type === 'select'" v-model="formData[f.key] as string" :disabled="fieldPerm(f.key) === 'READ'">
              <el-option v-for="o in f.options || []" :key="o.id" :label="o.label" :value="o.id" />
            </el-select>
            <el-date-picker v-else-if="f.type === 'date' || f.type === 'datetime'" v-model="formData[f.key]"
              :type="f.type === 'date' ? 'date' : 'datetime'" :disabled="fieldPerm(f.key) === 'READ'" />
            <el-input v-else v-model="formData[f.key] as string" :disabled="fieldPerm(f.key) === 'READ'" />
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button v-if="canStart()" type="primary" @click="submitDraft">提交申请</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.filter { margin-bottom: 12px; }
.flow-card { cursor: pointer; margin-bottom: 12px; }
.flow-name { font-weight: 500; font-size: 14px; }
.flow-desc { color: #909399; font-size: 12px; margin-top: 6px; }
.pager { margin-top: 16px; justify-content: flex-end; }
</style>
