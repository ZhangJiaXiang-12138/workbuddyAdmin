<script setup lang="ts">
/**
 * 文件管理页（数据库 menu ID 84，audience=shared）
 * 对应接口：
 *   GET    /api/v1-web/files               分页查询文件
 *   POST   /api/v1-web/files/upload        上传文件（multipart/form-data）
 *   GET    /api/v1-web/files/uploaders     上传人选项
 *   DELETE /api/v1-web/files/{file_id}     删除文件
 */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, UploadFilled } from '@element-plus/icons-vue'
import { filesApi } from '@/api'
import { useUserStore } from '@/stores/user'
import { PLATFORM_TENANT_ID } from '@/api/request'
import type { FileOut, UploaderOut } from '@/types/bpm'

const userStore = useUserStore()

const loading = ref(false)
const list = ref<FileOut[]>([])
const total = ref(0)
const uploaders = ref<UploaderOut[]>([])
const query = reactive({ page: 1, page_size: 20, user_id: '', purpose: '' })

const uploadVisible = ref(false)
const uploading = ref(false)
const uploadForm = reactive({ purpose: 'general' as 'general' | 'tenant_logo', file: null as File | null })

const canUpload = () => userStore.isPlatformAdmin || userStore.hasPerm('files:file:upload')
const canDelete = () => userStore.isPlatformAdmin || userStore.hasPerm('files:file:delete')

function fmtSize(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

async function loadList() {
  loading.value = true
  try {
    const params: Record<string, unknown> = { page: query.page, page_size: query.page_size }
    if (query.user_id) params.user_id = query.user_id
    if (query.purpose) params.purpose = query.purpose
    const res = await filesApi.files(params)
    list.value = res.items || []
    total.value = res.total || 0
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
}

async function loadUploaders() {
  try {
    const res = await filesApi.uploaders({ page: 1, page_size: 100 })
    uploaders.value = res.items || []
  } catch {
    // 忽略
  }
}

function openUpload() {
  uploadForm.file = null
  uploadForm.purpose = 'general'
  uploadVisible.value = true
}

async function handleUpload() {
  if (!uploadForm.file) {
    ElMessage.warning('请选择文件')
    return
  }
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', uploadForm.file)
    fd.append('purpose', uploadForm.purpose)
    // 平台账号可指定归属公司；公司账号由后端自动绑定
    if (userStore.isPlatformAdmin && userStore.tenantId !== PLATFORM_TENANT_ID) {
      fd.append('tenant_id', userStore.tenantId)
    }
    await filesApi.upload(fd)
    ElMessage.success('上传成功')
    uploadVisible.value = false
    query.page = 1
    loadList()
  } catch {
    // 统一错误处理
  } finally {
    uploading.value = false
  }
}

async function handleDelete(row: FileOut) {
  try {
    await ElMessageBox.confirm(`确认删除文件「${row.original_name}」？`, '提示', { type: 'warning' })
    await filesApi.deleteFile(row.id)
    ElMessage.success('已删除')
    loadList()
  } catch {
    // 取消或失败
  }
}

onMounted(() => {
  loadList()
  loadUploaders()
})
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>文件管理</span>
          <div>
            <el-button :icon="Refresh" @click="loadList">刷新</el-button>
            <el-button v-if="canUpload()" type="primary" :icon="UploadFilled" @click="openUpload">上传文件</el-button>
          </div>
        </div>
      </template>

      <el-form :inline="true" class="filter">
        <el-form-item label="上传人">
          <el-select v-model="query.user_id" clearable filterable placeholder="全部" style="width: 180px">
            <el-option v-for="u in uploaders" :key="u.user_id" :label="u.display_name || u.username" :value="u.user_id" />
          </el-select>
        </el-form-item>
        <el-form-item label="用途">
          <el-select v-model="query.purpose" clearable placeholder="全部" style="width: 150px">
            <el-option label="普通文件" value="general" />
            <el-option label="公司 Logo" value="tenant_logo" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="() => { query.page = 1; loadList() }">查询</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="list" v-loading="loading" stripe size="small">
        <el-table-column prop="original_name" label="文件名" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <el-link :href="row.url" target="_blank" type="primary">{{ row.original_name }}</el-link>
          </template>
        </el-table-column>
        <el-table-column prop="content_type" label="类型" width="150" show-overflow-tooltip />
        <el-table-column label="大小" width="100">
          <template #default="{ row }">{{ fmtSize(row.size) }}</template>
        </el-table-column>
        <el-table-column prop="user_name" label="上传人" width="130" />
        <el-table-column prop="tenant_name" label="所属公司" width="130" />
        <el-table-column label="用途" width="110">
          <template #default="{ row }">
            <el-tag :type="row.purpose === 'tenant_logo' ? 'warning' : 'info'" size="small">
              {{ row.purpose === 'tenant_logo' ? '公司 Logo' : '普通文件' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="上传时间" width="170" />
        <el-table-column label="操作" width="90" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canDelete()" link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.page_size"
        :total="total"
        :page-sizes="[20, 50, 100]"
        layout="total, sizes, prev, pager, next"
        class="pager"
        @current-change="loadList"
        @size-change="() => { query.page = 1; loadList() }"
      />
    </el-card>

    <el-dialog v-model="uploadVisible" title="上传文件" width="440px">
      <el-form label-width="80px">
        <el-form-item label="文件">
          <input type="file" @change="(e: Event) => { uploadForm.file = (e.target as HTMLInputElement).files?.[0] || null }" />
        </el-form-item>
        <el-form-item label="用途">
          <el-select v-model="uploadForm.purpose" style="width: 100%">
            <el-option label="普通文件" value="general" />
            <el-option label="公司 Logo" value="tenant_logo" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="uploadVisible = false">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="handleUpload">确定</el-button>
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
