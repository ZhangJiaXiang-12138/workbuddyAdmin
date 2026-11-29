<script setup lang="ts">
/**
 * ============================================================
 * 平台套餐管理页（仅平台管理员）
 * ------------------------------------------------------------
 * 套餐的 menu_ids 决定一家公司可用的菜单/按钮功能范围。
 * 对应接口：列表、详情、新建、全量替换、删除（/platform/packages）。
 * 注意：
 *   - price / validity_days 只展示，不计费、不自动到期
 *   - 默认套餐不可删除，已分配套餐不可删除（返回 409）
 *   - menu_ids 只保存「页面」和「按钮」节点，不保存目录节点
 *     后端 entitlement() 会自动补上级目录，目录不需要也不应该存进套餐
 *
 * 为什么用 check-strictly（严格模式）：
 *   el-tree 默认是"选父带子"，勾一个目录会把整棵子树递归勾上。
 *   套餐里存过目录 id 时，回显就会把这个目录下所有子菜单一起点亮，
 *   保存后又被写进 menu_ids，形成"越存越多"的放大循环。
 *   因此这里开启严格模式，并直接禁用目录节点的勾选框。
 * ============================================================
 */
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { platformApi } from '@/api'
import type { PackageOut, PackageInput, MenuTree, PageQuery } from '@/types'

const loading = ref(false)
const list = ref<PackageOut[]>([])
const total = ref(0)
const query = reactive<PageQuery & { name?: string }>({ page: 1, page_size: 20 })

/** 菜单树（勾选来源） */
const menuTree = ref<MenuTree[]>([])
const menuTreeRef = ref()

/**
 * 树节点配置。
 * disabled 返回 true 的节点不可勾选：
 *   - 目录：只用于分组展示，后端会自动补全，不需要存进套餐
 *   - 平台专属节点：套餐不能包含，勾了后端会返回 422「套餐不能包含平台专属菜单」
 */
const treeProps = {
  children: 'children',
  label: 'name',
  disabled: (data: MenuTree) => data.type === 'directory' || data.audience === 'platform'
}

/** 递归收集树里所有目录节点 id */
function collectDirectoryIds(nodes: MenuTree[], out = new Set<string>()): Set<string> {
  for (const node of nodes) {
    if (node.type === 'directory') out.add(node.id)
    if (node.children?.length) collectDirectoryIds(node.children, out)
  }
  return out
}

/** 目录 id 集合：保存时剔除，回显时也剔除（兼容历史数据里存过的目录 id） */
const directoryIds = computed(() => collectDirectoryIds(menuTree.value))

/** 表格里显示的"功能数"：只算页面和按钮，不算目录，避免和弹窗里的勾选结果对不上 */
function menuCount(row: PackageOut): number {
  return row.menu_ids.filter((id) => !directoryIds.value.has(id)).length
}

/* -------------------- 弹窗 -------------------- */
const dialogVisible = ref(false)
const dialogTitle = ref('')
const editingId = ref<string>('')
const formRef = ref<FormInstance>()

const form = reactive({
  name: '',
  description: '',
  price: 0 as number,
  validity_days: null as number | null,
  menu_ids: [] as string[],
  is_active: true
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入套餐名称', trigger: 'blur' }]
}

async function loadList() {
  loading.value = true
  try {
    const res = await platformApi.listPackages(query)
    list.value = res.items
    total.value = res.total
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
}

/** 加载完整菜单树（含平台专属，但套餐不能选平台专属——后端会拒绝） */
async function loadMenus() {
  try {
    menuTree.value = await platformApi.listMenuTree()
  } catch {
    // 统一错误处理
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

function openCreateDialog() {
  editingId.value = ''
  dialogTitle.value = '新建套餐'
  Object.assign(form, {
    name: '', description: '', price: 0, validity_days: null, menu_ids: [], is_active: true
  })
  dialogVisible.value = true
}

async function openEditDialog(row: PackageOut) {
  editingId.value = row.id
  dialogTitle.value = `编辑套餐 - ${row.name}`
  Object.assign(form, {
    name: row.name,
    description: row.description || '',
    price: Number(row.price) || 0,
    validity_days: row.validity_days,
    // 历史数据可能存了目录 id，回显前先剔除，避免严格模式下勾出"空目录"
    menu_ids: row.menu_ids.filter((id) => !directoryIds.value.has(id)),
    is_active: row.is_active
  })
  dialogVisible.value = true
}

/**
 * 弹窗打开动画结束后设置勾选。
 * 用 setCheckedKeys 而不是 default-checked-keys：
 * default-checked-keys 只在树初始化时生效一次，复用弹窗时容易失效。
 */
function applyCheckedKeys() {
  // 再过滤一次目录：防止打开弹窗时菜单树还没加载完，导致目录 id 被程序化勾上
  const dirIds = directoryIds.value
  const keys = form.menu_ids.filter((id) => !dirIds.has(id))
  menuTreeRef.value?.setCheckedKeys(keys, false)
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  // 严格模式下只有被点选的节点是 checked，半选父节点没有意义，不再收集
  const checked: string[] = menuTreeRef.value?.getCheckedKeys() || []
  const dirIds = directoryIds.value

  const data: PackageInput = {
    name: form.name,
    description: form.description,
    price: form.price,
    validity_days: form.validity_days,
    // 只提交页面和按钮；目录由后端 ancestors() 自动补齐
    menu_ids: checked.filter((id) => !dirIds.has(id)),
    is_active: form.is_active
  }

  try {
    if (editingId.value) {
      await platformApi.replacePackage(editingId.value, data)
      ElMessage.success('修改成功')
    } else {
      await platformApi.createPackage(data)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch {
    // 统一错误处理
  }
}

async function handleDelete(row: PackageOut) {
  try {
    await ElMessageBox.confirm(
      `确定删除套餐「${row.name}」吗？默认套餐或已分配套餐无法删除。`,
      '警告',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    )
    await platformApi.deletePackage(row.id)
    ElMessage.success('删除成功')
    loadList()
  } catch {
    // 取消就不处理
  }
}

onMounted(() => {
  loadList()
  loadMenus()
})
</script>

<template>
  <div class="page-container">
    <div class="page-card">
      <div class="table-toolbar">
        <div class="toolbar-left">
          <span class="table-title">租户套餐</span>
          <span class="text-secondary">共 {{ total }} 个套餐</span>
        </div>
        <div class="toolbar-right">
          <el-button :icon="Refresh" @click="loadList">刷新</el-button>
          <el-button type="primary" :icon="Plus" @click="openCreateDialog">新建套餐</el-button>
        </div>
      </div>

      <el-table :data="list" v-loading="loading" border stripe style="width: 100%">
        <el-table-column prop="name" label="套餐名称" min-width="150" />
        <el-table-column prop="description" label="说明" min-width="180" show-overflow-tooltip />
        <el-table-column label="价格" width="100">
          <template #default="{ row }">¥{{ row.price }}</template>
        </el-table-column>
        <el-table-column label="有效期" width="110">
          <template #default="{ row }">
            {{ row.validity_days === null ? '永久' : `${row.validity_days} 天` }}
          </template>
        </el-table-column>
        <el-table-column label="功能数" width="90">
          <template #default="{ row }">
            <el-tag size="small" type="success">{{ menuCount(row) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
              {{ row.is_active ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="标记" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.is_default" size="small" type="warning">默认</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEditDialog(row)">编辑</el-button>
            <el-button v-if="!row.is_default" link type="danger" @click="handleDelete(row)">删除</el-button>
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

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="640px"
      destroy-on-close
      @opened="applyCheckedKeys"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="套餐名称" prop="name">
          <el-input v-model="form.name" placeholder="如：标准版" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" placeholder="套餐说明" />
        </el-form-item>
        <el-form-item label="价格（元）">
          <el-input-number v-model="form.price" :min="0" :precision="2" />
          <span class="text-secondary" style="margin-left: 8px; font-size: 12px">仅展示，不计费</span>
        </el-form-item>
        <el-form-item label="有效天数">
          <el-input-number v-model="form.validity_days" :min="1" placeholder="留空为永久" />
          <span class="text-secondary" style="margin-left: 8px; font-size: 12px">仅展示，不自动到期</span>
        </el-form-item>
        <el-form-item label="包含功能">
          <div class="tree-box">
            <el-tree
              ref="menuTreeRef"
              :data="menuTree"
              :props="treeProps"
              node-key="id"
              show-checkbox
              check-strictly
              default-expand-all
            />
          </div>
          <div class="text-secondary" style="margin-top: 4px">
            勾选该套餐包含的页面与按钮。目录只用于分组、不能勾选，上级目录会由系统自动补全；平台专属功能不可选。
          </div>
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="form.is_active" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 12px; }
.table-title { font-size: 16px; font-weight: 600; }
.tree-box {
  width: 100%;
  max-height: 240px;
  overflow-y: auto;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 8px;
}
</style>
