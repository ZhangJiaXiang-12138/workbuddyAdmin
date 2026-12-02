<script setup lang="ts">
/** 抄送我的（数据库 menu ID 50） */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { useUserStore } from '@/stores/user'
import type { BpmCcReceipt } from '@/types/bpm'

const userStore = useUserStore()
const loading = ref(false)
const list = ref<BpmCcReceipt[]>([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 20, is_read: undefined as boolean | undefined })

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.is_read !== undefined) params.is_read = query.is_read
    const res = await bpmApi.ccReceiptsList(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}
async function markRead(row: BpmCcReceipt) {
  try {
    await bpmApi.ccReceiptsRead(row.id!)
    ElMessage.success('已标为已读')
    loadList()
  } catch { /* 统一错误处理 */ }
}

onMounted(loadList)
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header"><span>抄送我的</span><el-button :icon="Refresh" @click="loadList">刷新</el-button></div>
      </template>
      <el-form :inline="true" class="filter">
        <el-form-item label="已读">
          <el-select v-model="query.is_read" clearable placeholder="全部" style="width: 120px">
            <el-option label="未读" :value="false" /><el-option label="已读" :value="true" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button></el-form-item>
      </el-form>
      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column prop="instance_id" label="实例 ID" width="130" />
        <el-table-column label="轮次" width="90"><template #default="{ row }">第 {{ row.round_no }} 轮</template></el-table-column>
        <el-table-column label="状态" width="100"><template #default="{ row }"><el-tag :type="row.read_at ? 'info' : 'success'" size="small">{{ row.read_at ? '已读' : '未读' }}</el-tag></template></el-table-column>
        <el-table-column prop="created_at" label="抄送时间" width="170" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button v-if="!row.read_at && userStore.hasPerm('bpm:cc:read')" link type="primary" size="small" @click="markRead(row)">标已读</el-button>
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
