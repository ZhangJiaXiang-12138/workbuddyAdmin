<script setup lang="ts">
/** 我的流程（数据库 menu ID 47） */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { makeIdempotencyKey } from '@/api/bpm'
import { useUserStore } from '@/stores/user'
import type { BpmInstance } from '@/types/bpm'

const userStore = useUserStore()
const loading = ref(false)
const list = ref<BpmInstance[]>([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 20, status: '', keyword: '' })

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.status) params.status = query.status
    if (query.keyword) params.keyword = query.keyword
    const res = await bpmApi.myInstances(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}
async function withdraw(row: BpmInstance) {
  try {
    await ElMessageBox.confirm('确认撤回该申请？', '提示', { type: 'warning' })
    await bpmApi.instanceWithdraw(row.id!, { expected_revision: row.revision || 1 }, { 'Idempotency-Key': makeIdempotencyKey() })
    ElMessage.success('已撤回')
    loadList()
  } catch { /* 取消或失败 */ }
}
async function urge(row: BpmInstance) {
  try {
    await bpmApi.urge(row.id!, { expected_revision: row.revision || 1 }, { 'Idempotency-Key': makeIdempotencyKey() })
    ElMessage.success('已催办')
  } catch { /* 统一错误处理 */ }
}
async function resubmit(row: BpmInstance) {
  try {
    await ElMessageBox.confirm('确认重新提交？', '提示', { type: 'info' })
    await bpmApi.instanceResubmit(row.id!, { expected_revision: row.revision || 1 }, { 'Idempotency-Key': makeIdempotencyKey() })
    ElMessage.success('已重新提交')
    loadList()
  } catch { /* 取消或失败 */ }
}

onMounted(loadList)
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header"><span>我的流程</span><el-button :icon="Refresh" @click="loadList">刷新</el-button></div>
      </template>
      <el-form :inline="true" class="filter">
        <el-form-item label="状态"><el-input v-model="query.status" clearable placeholder="状态" style="width: 120px" /></el-form-item>
        <el-form-item label="关键词"><el-input v-model="query.keyword" clearable placeholder="标题" style="width: 160px" /></el-form-item>
        <el-form-item><el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button></el-form-item>
      </el-form>
      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column prop="instance_no" label="实例编号" width="140" />
        <el-table-column prop="title" label="标题" min-width="180" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column label="异常" width="80"><template #default="{ row }"><el-tag v-if="row.has_incident" type="danger" size="small">有</el-tag></template></el-table-column>
        <el-table-column prop="start_at" label="发起时间" width="170" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button v-if="userStore.hasPerm('bpm:instance:withdraw')" link size="small" @click="withdraw(row)">撤回</el-button>
            <el-button v-if="userStore.hasPerm('bpm:instance:urge')" link size="small" @click="urge(row)">催办</el-button>
            <el-button v-if="userStore.hasPerm('bpm:instance:resubmit')" link type="primary" size="small" @click="resubmit(row)">重新提交</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!list.length" description="暂无数据" />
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
