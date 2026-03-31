<template>
  <div style="padding: 32px 40px; max-width: 1000px;">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h1 style="font-size: 22px; font-weight: 700;">联系人</h1>
      <div style="display: flex; gap: 8px; align-items: center;">
        <button class="btn" :class="{ active: tab === 'contacts' }" @click="switchTab('contacts')">好友</button>
        <button class="btn" :class="{ active: tab === 'chatrooms' }" @click="switchTab('chatrooms')">群聊</button>
      </div>
    </div>

    <div style="display: flex; gap: 12px; margin-bottom: 16px;">
      <div class="search-box" style="flex: 1; max-width: 400px;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input class="input" v-model="searchKeyword" @keyup.enter="doSearch" :placeholder="tab === 'contacts' ? '搜索联系人...' : '搜索群聊...'" />
      </div>
      <button class="btn btn-primary" @click="doSearch">搜索</button>
    </div>

    <!-- Contacts -->
    <div class="card" style="padding: 0; overflow: hidden;" v-if="tab === 'contacts'">
      <table class="table">
        <thead>
          <tr>
            <th style="width: 50px;"></th>
            <th>昵称</th>
            <th>备注</th>
            <th>微信号</th>
            <th>微信 ID</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in contacts" :key="c.userName" @click="goToMessages(c.userName)" style="cursor: pointer;">
            <td><div class="avatar sm">{{ (c.remark || c.nickName || c.userName).charAt(0) }}</div></td>
            <td style="font-weight: 500;">{{ c.nickName }}</td>
            <td>{{ c.remark || '-' }}</td>
            <td style="color: var(--text-secondary);">{{ c.alias || '-' }}</td>
            <td><span class="code-badge">{{ c.userName }}</span></td>
          </tr>
        </tbody>
      </table>
      <div v-if="loading" class="loading" style="padding: 20px;"><div class="spinner"></div>加载中...</div>
      <div v-if="!loading && contacts.length === 0" class="empty-state">暂无联系人</div>
    </div>

    <!-- Chat Rooms -->
    <div class="card" style="padding: 0; overflow: hidden;" v-if="tab === 'chatrooms'">
      <table class="table">
        <thead>
          <tr>
            <th style="width: 50px;"></th>
            <th>群名称</th>
            <th>备注</th>
            <th>群主</th>
            <th>成员数</th>
            <th>群 ID</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in chatrooms" :key="r.name" @click="goToMessages(r.name)" style="cursor: pointer;">
            <td><div class="avatar sm" style="background: #FEF3C7; color: #D97706;">{{ (r.remark || r.nickName || r.name).charAt(0) }}</div></td>
            <td style="font-weight: 500;">{{ r.nickName || r.name }}</td>
            <td>{{ r.remark || '-' }}</td>
            <td style="color: var(--text-secondary);">{{ r.owner || '-' }}</td>
            <td>{{ r.users?.length || '-' }}</td>
            <td><span class="code-badge">{{ r.name }}</span></td>
          </tr>
        </tbody>
      </table>
      <div v-if="loading" class="loading" style="padding: 20px;"><div class="spinner"></div>加载中...</div>
      <div v-if="!loading && chatrooms.length === 0" class="empty-state">暂无群聊</div>
    </div>

    <!-- Pagination -->
    <div class="pagination" v-if="(tab === 'contacts' ? contacts : chatrooms).length > 0" style="margin-top: 12px;">
      <button class="btn" :disabled="page <= 1" @click="page--; fetchData()">上一页</button>
      <span>第 {{ page }} 页</span>
      <button class="btn" :disabled="(tab === 'contacts' ? contacts : chatrooms).length < pageSize" @click="page++; fetchData()">下一页</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getContacts, getChatRooms } from '../api'

const router = useRouter()

const tab = ref('contacts')
const searchKeyword = ref('')
const loading = ref(false)
const contacts = ref([])
const chatrooms = ref([])
const page = ref(1)
const pageSize = 50

function switchTab(t) {
  tab.value = t
  page.value = 1
  searchKeyword.value = ''
  fetchData()
}

function doSearch() {
  page.value = 1
  fetchData()
}

async function fetchData() {
  loading.value = true
  try {
    const offset = (page.value - 1) * pageSize
    if (tab.value === 'contacts') {
      const data = await getContacts({ keyword: searchKeyword.value, limit: pageSize, offset })
      contacts.value = data?.items || []
    } else {
      const data = await getChatRooms({ keyword: searchKeyword.value, limit: pageSize, offset })
      chatrooms.value = data?.items || []
    }
  } catch (e) {
    console.error('Failed to fetch:', e)
  } finally {
    loading.value = false
  }
}

function goToMessages(userName) {
  router.push({ path: '/messages', query: { talker: userName } })
}

onMounted(fetchData)
</script>
