<script setup lang="ts">
/** 申请草稿（数据库 menu ID 46） */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { makeIdempotencyKey } from '@/api/bpm'
import { useUserStore } from '@/stores/user'
import type { BpmDraftSummary } from '@/types/bpm'

const userStore = useUserStore()
const loading = ref(false)
const list = ref<BpmDraftSummary[]>([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 20, keyword: '' })

const canDelete = () => userStore.hasPerm('bpm:draft:delete')
const canSubmit = () => userStore.hasPerm('bpm:draft:submit')

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.keyword) params.keyword = query.keyword
    const res = await bpmApi.drafts(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}

async function submit(row: BpmDraftSummary) {
  try {
    await ElMessageBox.confirm(`确认提交草稿「${row.title || row.id}」？`, '提示', { type: 'info' })
    await bpmApi.draftSubmit(row.id!, { expected_revision: row.revision || 1 }, { 'Idempotency-Key': makeIdempotencyKey() })
    ElMessage.success('已提交审批')
    loadList()
  } catch { /* 取消或失败 */ }
}

async function remove(row: BpmDraftSummary) {
  try {
    await ElMessageBox.confirm('确认删除该草稿？', '提示', { type: 'warning' })
    await bpmApi.draftDelete(row.id!, { expected_revision: row.revision || 1 })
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
        <div class="card-header"><span>申请草稿</span><el-button :icon="Refresh" @click="loadList">刷新</el-button></div>
      </template>
      <el-form :inline="true" class="filter">
        <el-form-item label="关键词"><el-input v-model="query.keyword" clearable placeholder="标题" style="width: 180px" /></el-form-item>
        <el-form-item><el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button></el-form-item>
      </el-form>
      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column prop="title" label="草稿标题" min-width="200" />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column prop="revision" label="版本" width="80" />
        <el-table-column prop="updated_at" label="更新时间" width="170" />
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canSubmit()" link type="primary" size="small" @click="submit(row)">提交</el-button>
            <el-button v-if="canDelete()" link type="danger" size="small" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!list.length" description="暂无草稿" />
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
