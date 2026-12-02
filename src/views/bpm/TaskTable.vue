<script setup lang="ts">
/**
 * 待办 / 已办任务共用组件
 * 接口：GET /tenant/bpm/tasks/todo、/tasks/done、POST /tasks/{id}/approve|reject|return|transfer
 */
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { useUserStore } from '@/stores/user'
import { makeIdempotencyKey } from '@/api/bpm'
import type { BpmTask, TaskCommand } from '@/types/bpm'

const props = defineProps<{ mode: 'todo' | 'done' }>()
const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const list = ref<BpmTask[]>([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 20, definition_id: '', keyword: '' })

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.definition_id) params.definition_id = query.definition_id
    const res = props.mode === 'todo' ? await bpmApi.tasksTodo(params) : await bpmApi.tasksDone(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}

async function act(task: BpmTask, action: 'approve' | 'reject' | 'return', defaultComment: string) {
  const { ElMessageBox } = await import('element-plus')
  try {
    const { value } = await ElMessageBox.prompt('请输入审批意见（选填）', action === 'approve' ? '同意' : action === 'reject' ? '拒绝' : '退回', {
      inputValue: defaultComment,
      inputType: 'textarea'
    })
    const detail = await bpmApi.taskDetail(task.id!)
    const data: TaskCommand = {
      expected_task_revision: task.revision || 1,
      expected_instance_revision: detail.summary?.revision || detail.revision || 1,
      comment: value || ''
    }
    const fn = action === 'approve' ? bpmApi.taskApprove : action === 'reject' ? bpmApi.taskReject : bpmApi.taskReturn
    await fn(task.id!, data, { 'Idempotency-Key': makeIdempotencyKey() })
    ElMessage.success('已提交')
    loadList()
  } catch { /* 取消或失败 */ }
}

async function transfer(task: BpmTask) {
  const { ElMessageBox } = await import('element-plus')
  try {
    const candidates = await bpmApi.transferCandidates(task.id!, { page: 1, page_size: 100 })
    const options = (candidates.items || []).map(o => ({ label: o.label || o.id || '', value: o.id || '' }))
    if (!options.length) { ElMessage.warning('没有可转交人员'); return }
    const { value } = await ElMessageBox.prompt('请输入目标成员 ID（可从下方列表选择）', '转交审批', {
      inputValue: options[0].value
    })
    const detail = await bpmApi.taskDetail(task.id!)
    await bpmApi.taskTransfer(task.id!, {
      expected_task_revision: task.revision || 1,
      expected_instance_revision: detail.summary?.revision || detail.revision || 1,
      comment: '',
      target_member_id: value
    }, { 'Idempotency-Key': makeIdempotencyKey() })
    ElMessage.success('已转交')
    loadList()
  } catch { /* 取消或失败 */ }
}

function openDetail(task: BpmTask) {
  router.push({ path: '/approval-todo', query: { instance_id: task.instance_id } })
}

const canApprove = () => userStore.hasPerm('bpm:task:approve')
const canReject = () => userStore.hasPerm('bpm:task:reject')
const canReturn = () => userStore.hasPerm('bpm:task:return')
const canTransfer = () => userStore.hasPerm('bpm:task:transfer')

onMounted(loadList)
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>{{ mode === 'todo' ? '待办任务' : '已办任务' }}</span>
          <el-button :icon="Refresh" @click="loadList">刷新</el-button>
        </div>
      </template>
      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column label="实例编号" width="130">
          <template #default="{ row }"><el-link type="primary" @click="openDetail(row)">{{ row.instance_id }}</el-link></template>
        </el-table-column>
        <el-table-column label="轮次" width="80"><template #default="{ row }">第 {{ row.round_no }} 轮</template></el-table-column>
        <el-table-column prop="status" label="状态" width="100" />
        <el-table-column prop="activated_at" label="到达时间" width="170" />
        <el-table-column prop="due_at" label="截止" width="170" />
        <el-table-column prop="completed_at" label="完成时间" width="170" />
        <el-table-column prop="comment" label="意见" min-width="140" show-overflow-tooltip />
        <el-table-column v-if="mode === 'todo'" label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canApprove()" link type="success" size="small" @click="act(row, 'approve', '同意')">同意</el-button>
            <el-button v-if="canReject()" link type="danger" size="small" @click="act(row, 'reject', '不同意')">拒绝</el-button>
            <el-button v-if="canReturn()" link size="small" @click="act(row, 'return', '请补充后重新提交')">退回</el-button>
            <el-button v-if="canTransfer()" link size="small" @click="transfer(row)">转交</el-button>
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
.pager { margin-top: 16px; justify-content: flex-end; }
</style>
