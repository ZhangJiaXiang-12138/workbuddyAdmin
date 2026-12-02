<script setup lang="ts">
/** 流程实例（数据库 menu ID 43） */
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
const query = reactive({ page: 1, page_size: 20, status: '', keyword: '', has_incident: undefined as boolean | undefined })

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.status) params.status = query.status
    if (query.keyword) params.keyword = query.keyword
    if (query.has_incident !== undefined) params.has_incident = query.has_incident
    const res = await bpmApi.instances(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}
async function terminate(row: BpmInstance) {
  try {
    const { value } = await ElMessageBox.prompt('请输入终止原因', '终止实例', { inputPattern: /\S+/, inputErrorMessage: '原因不能为空' })
    await bpmApi.instanceTerminate(row.id!, { expected_revision: row.revision || 1, reason: value }, { 'Idempotency-Key': makeIdempotencyKey() })
    ElMessage.success('已终止')
    loadList()
  } catch { /* 取消或失败 */ }
}

onMounted(loadList)
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header"><span>流程实例</span><el-button :icon="Refresh" @click="loadList">刷新</el-button></div>
      </template>
      <el-form :inline="true" class="filter">
        <el-form-item label="状态"><el-input v-model="query.status" clearable placeholder="状态" style="width: 110px" /></el-form-item>
        <el-form-item label="关键词"><el-input v-model="query.keyword" clearable placeholder="编号/标题" style="width: 150px" /></el-form-item>
        <el-form-item><el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button></el-form-item>
      </el-form>
      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column prop="instance_no" label="实例编号" width="140" />
        <el-table-column prop="title" label="标题" min-width="180" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column label="轮次" width="80"><template #default="{ row }">{{ row.current_round }}</template></el-table-column>
        <el-table-column label="异常" width="80"><template #default="{ row }"><el-tag v-if="row.has_incident" type="danger" size="small">有</el-tag></template></el-table-column>
        <el-table-column prop="start_at" label="发起时间" width="170" />
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-button v-if="userStore.hasPerm('bpm:instance:terminate')" link type="danger" size="small" @click="terminate(row)">终止</el-button>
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
