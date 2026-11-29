<script setup lang="ts">
/**
 * 平台审计日志页（仅平台管理员可见）
 * 对应接口：GET /api/v1-web/platform/audit-logs（分页）
 *
 * 审计日志是只读页面：展示"谁在什么时间做了什么操作"，
 * details 字段是后端自由结构，这里用 JSON 字符串原样展示。
 */
import { ref, reactive, onMounted } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { platformApi } from '@/api'
import type { AuditOut, PageQuery } from '@/types'

const loading = ref(false)
const list = ref<AuditOut[]>([])
const total = ref(0)
const query = reactive<PageQuery>({ page: 1, page_size: 20 })

/** 查看 details 的弹窗 */
const detailVisible = ref(false)
const currentDetail = ref('')

/** 拉取日志 */
async function loadList() {
  loading.value = true
  try {
    const res = await platformApi.listPlatformLogs(query)
    list.value = res.items
    total.value = res.total
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
}

function handlePageChange(page: number) {
  query.page = page
  loadList()
}

function handleSizeChange(size: number) {
  query.page = 1
  query.page_size = size
  loadList()
}

/** 打开 details 查看弹窗 */
function showDetail(row: AuditOut) {
  // JSON.stringify 把对象转成格式化字符串，方便阅读
  currentDetail.value = JSON.stringify(row.details, null, 2)
  detailVisible.value = true
}

onMounted(loadList)
</script>

<template>
  <div class="page-container">
    <div class="page-card">
      <div class="table-toolbar">
        <div class="toolbar-left">
          <span class="table-title">平台审计日志</span>
          <span class="text-secondary">共 {{ total }} 条记录</span>
        </div>
        <el-button :icon="Refresh" @click="loadList">刷新</el-button>
      </div>

      <el-table :data="list" v-loading="loading" border stripe style="width: 100%">
        <el-table-column label="操作时间" width="170">
          <template #default="{ row }">
            {{ row.created_at?.replace('T', ' ').slice(0, 19) }}
          </template>
        </el-table-column>
        <el-table-column prop="action" label="操作" min-width="140" />
        <el-table-column prop="actor_id" label="操作者 ID" min-width="160" show-overflow-tooltip />
        <el-table-column prop="target_id" label="目标 ID" min-width="160" show-overflow-tooltip />
        <el-table-column label="详情" width="100">
          <template #default="{ row }">
            <el-button link type="primary" @click="showDetail(row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-bar">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.page_size"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <!-- details 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="操作详情" width="500px">
      <pre class="detail-json">{{ currentDetail }}</pre>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.table-title {
  font-size: 16px;
  font-weight: 600;
}

.detail-json {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 16px;
  font-size: 13px;
  line-height: 1.6;
  max-height: 400px;
  overflow: auto;
  margin: 0;
}
</style>
