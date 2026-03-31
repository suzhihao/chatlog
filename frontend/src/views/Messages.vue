<template>
  <div style="display: flex; height: 100vh;">
    <!-- Session List -->
    <div class="session-panel">
      <div style="padding: 12px;">
        <div class="search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input class="input" v-model="sessionSearch" @input="onSessionSearch" placeholder="搜索会话..." />
        </div>
      </div>
      <div class="session-list">
        <div
          v-for="s in filteredSessions"
          :key="s.userName"
          class="session-item"
          :class="{ active: selectedSession?.userName === s.userName }"
          @click="selectSession(s)"
        >
          <div class="avatar">{{ (s.nickName || s.userName).charAt(0) }}</div>
          <div class="session-info">
            <div class="session-top">
              <span class="session-name">{{ s.nickName || s.userName }}</span>
              <span class="session-time">{{ formatSessionTime(s.nTime) }}</span>
            </div>
            <div class="session-preview">{{ s.content }}</div>
          </div>
        </div>
        <div v-if="sessionsLoading" class="loading"><div class="spinner"></div>加载中...</div>
        <div v-if="!sessionsLoading && filteredSessions.length === 0" class="empty-state" style="padding: 30px;">
          暂无会话
        </div>
      </div>
    </div>

    <!-- Message Detail -->
    <div class="message-panel" v-if="selectedSession">
      <div class="message-header">
        <h2 style="font-size: 18px; font-weight: 700;">{{ selectedSession.nickName || selectedSession.userName }}</h2>
        <div style="display: flex; gap: 8px;">
          <button class="btn" :class="{ active: displayMode === 'markdown' }" @click="displayMode = 'markdown'">Markdown</button>
          <button class="btn" :class="{ active: displayMode === 'raw' }" @click="displayMode = 'raw'">原始</button>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-bar">
        <div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center;">
          <button v-for="q in quickRanges" :key="q.label" class="btn" :class="{ active: activeRange === q.label }" @click="setQuickRange(q)">
            {{ q.label }}
          </button>
          <span style="color: var(--text-muted); font-size: 13px; margin-left: 4px;">开始</span>
          <input type="date" class="input" v-model="startDate" style="width: 150px;" />
          <span style="color: var(--text-muted); font-size: 13px;">结束</span>
          <input type="date" class="input" v-model="endDate" style="width: 150px;" />
        </div>
        <div style="display: flex; gap: 8px; align-items: center; margin-top: 8px;">
          <input class="input" v-model="keyword" placeholder="关键词" style="width: 140px;" />
          <input class="input" v-model="sender" placeholder="发送者" style="width: 140px;" />
          <button class="btn btn-primary" @click="fetchMessages(true)">查询</button>
        </div>
      </div>

      <!-- Messages -->
      <div class="message-list" ref="messageListRef">
        <div v-if="messagesLoading" class="loading"><div class="spinner"></div>加载中...</div>
        <template v-else-if="messages.length > 0">
          <template v-for="(msg, i) in messages" :key="msg.seq">
            <div v-if="showDateDivider(i)" class="date-divider">{{ formatDate(msg.time) }}</div>
            <div class="message-item">
              <div>
                <span class="message-sender">{{ msg.senderName || msg.sender }}</span>
                <span class="message-time">{{ formatFullTime(msg.time) }}</span>
              </div>
              <div class="message-content" v-if="displayMode === 'markdown'" v-html="renderContent(msg)"></div>
              <div class="message-content" v-else>
                <pre style="white-space: pre-wrap; font-family: inherit; margin: 0;">{{ msg.content }}</pre>
                <pre v-if="msg.contents" style="white-space: pre-wrap; font-size: 12px; color: var(--text-muted); margin-top: 4px;">{{ JSON.stringify(msg.contents, null, 2) }}</pre>
              </div>
            </div>
          </template>
        </template>
        <div v-else class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
          </svg>
          选择时间范围后查询消息
        </div>
      </div>

      <!-- Pagination -->
      <div class="pagination" v-if="messages.length > 0">
        <button class="btn" :disabled="currentPage <= 1" @click="changePage(-1)">&#9664; 更新</button>
        <span>{{ currentPage }}/{{ totalPages }} 页 (共 {{ totalCount }} 条)</span>
        <button class="btn" :disabled="currentPage >= totalPages" @click="changePage(1)">更早 &#9654;</button>
      </div>
    </div>

    <div v-else class="message-panel" style="display: flex; align-items: center; justify-content: center;">
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 64px; height: 64px;">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
        </svg>
        <p style="margin-top: 8px;">选择一个会话查看消息</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getSessions, getChatlog } from '../api'
import { marked } from 'marked'

const route = useRoute()
const PAGE_SIZE = 30

// Sessions
const sessions = ref([])
const sessionsLoading = ref(true)
const sessionSearch = ref('')
const selectedSession = ref(null)

const filteredSessions = computed(() => {
  const q = sessionSearch.value.toLowerCase()
  if (!q) return sessions.value
  return sessions.value.filter(s =>
    (s.nickName || '').toLowerCase().includes(q) ||
    (s.userName || '').toLowerCase().includes(q) ||
    (s.content || '').toLowerCase().includes(q)
  )
})

onMounted(async () => {
  try {
    const data = await getSessions()
    sessions.value = data?.items || []
    // Auto-select session from query param (from contacts page)
    const talkerQuery = route.query.talker
    if (talkerQuery) {
      const match = sessions.value.find(s => s.userName === talkerQuery)
      if (match) {
        selectSession(match)
      } else {
        // Create a virtual session for direct query
        selectSession({ userName: talkerQuery, nickName: talkerQuery, content: '' })
      }
    }
  } catch (e) {
    console.error('Failed to load sessions:', e)
  } finally {
    sessionsLoading.value = false
  }
})

function onSessionSearch() {}

function selectSession(s) {
  selectedSession.value = s
  activeRange.value = '近3天'
  const now = new Date()
  endDate.value = fmtDate(now)
  const d = new Date(now)
  d.setDate(d.getDate() - 3)
  startDate.value = fmtDate(d)
  fetchMessages(true)
}

// Filters
const quickRanges = [
  { label: '近1天', days: 1 },
  { label: '近3天', days: 3 },
  { label: '近1周', days: 7 },
  { label: '近1月', days: 30 },
  { label: '近1年', days: 365 },
  { label: '全部', days: 0 },
]
const activeRange = ref('近3天')
const startDate = ref('')
const endDate = ref('')
const keyword = ref('')
const sender = ref('')

function fmtDate(d) {
  return d.toISOString().slice(0, 10)
}

function setQuickRange(q) {
  activeRange.value = q.label
  const now = new Date()
  endDate.value = fmtDate(now)
  if (q.days === 0) {
    startDate.value = '2000-01-01'
  } else {
    const d = new Date(now)
    d.setDate(d.getDate() - q.days)
    startDate.value = fmtDate(d)
  }
  fetchMessages(true)
}

// Messages
const messages = ref([])
const messagesLoading = ref(false)
const currentPage = ref(1)
const totalCount = ref(0)
const displayMode = ref('markdown')
const messageListRef = ref(null)

const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / PAGE_SIZE)))

async function fetchMessages(reset = false) {
  if (!selectedSession.value || !startDate.value || !endDate.value) return
  if (reset) currentPage.value = 1
  messagesLoading.value = true
  try {
    const time = `${startDate.value}~${endDate.value}`
    const offset = (currentPage.value - 1) * PAGE_SIZE

    // First get total count
    const allData = await getChatlog({
      time,
      talker: selectedSession.value.userName,
      sender: sender.value,
      keyword: keyword.value,
      limit: 0,
    })
    totalCount.value = Array.isArray(allData) ? allData.length : 0

    // Then get current page
    const data = await getChatlog({
      time,
      talker: selectedSession.value.userName,
      sender: sender.value,
      keyword: keyword.value,
      limit: PAGE_SIZE,
      offset,
    })
    messages.value = Array.isArray(data) ? data : []
    if (messageListRef.value) messageListRef.value.scrollTop = 0
  } catch (e) {
    console.error('Failed to load messages:', e)
    messages.value = []
  } finally {
    messagesLoading.value = false
  }
}

function changePage(delta) {
  currentPage.value += delta
  fetchMessages()
}

// Rendering
function formatSessionTime(t) {
  if (!t) return ''
  const d = new Date(t)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
}

function formatDate(t) {
  return new Date(t).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

function formatFullTime(t) {
  return new Date(t).toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  })
}

function showDateDivider(index) {
  if (index === 0) return true
  const cur = new Date(messages.value[index].time).toDateString()
  const prev = new Date(messages.value[index - 1].time).toDateString()
  return cur !== prev
}

function renderContent(msg) {
  const type = msg.type
  const contents = msg.contents || {}
  const host = location.host

  switch (type) {
    case 3: { // image
      const keys = [contents.md5, contents.path, contents.thumbpath].filter(Boolean)
      if (keys.length) return `<img src="/image/${keys.join(',')}" loading="lazy" />`
      return '<span style="color: var(--text-muted);">[图片]</span>'
    }
    case 34: { // voice
      const key = contents.voice
      if (key) return `<audio controls src="/voice/${key}" preload="none"></audio>`
      return '<span style="color: var(--text-muted);">[语音]</span>'
    }
    case 43: { // video
      const keys = [contents.md5, contents.rawmd5, contents.path].filter(Boolean)
      if (keys.length) return `<video controls src="/video/${keys.join(',')}" style="max-width:300px;border-radius:8px;" preload="none"></video>`
      return '<span style="color: var(--text-muted);">[视频]</span>'
    }
    case 47: { // animation
      const url = contents.cdnurl
      if (url) return `<img src="${escapeHtml(url)}" style="max-width:120px;" />`
      return '<span style="color: var(--text-muted);">[动画表情]</span>'
    }
    case 49: { // share
      const sub = msg.subType
      if (sub === 6) {
        // file
        const title = contents.title || '文件'
        const md5 = contents.md5
        if (md5) return `<a href="/file/${escapeHtml(md5)}" target="_blank">📄 ${escapeHtml(title)}</a>`
        return `<span>📄 ${escapeHtml(title)}</span>`
      }
      if (sub === 4 || sub === 5) {
        // link
        const title = contents.title || '链接'
        const url = contents.url
        if (url) return `<a href="${escapeHtml(url)}" target="_blank">🔗 ${escapeHtml(title)}</a>`
        return `<span>🔗 ${escapeHtml(title)}</span>`
      }
      if (sub === 33 || sub === 36) {
        return `<span style="color: var(--text-muted);">[小程序] ${escapeHtml(contents.title || '')}</span>`
      }
      if (sub === 57) {
        // quote - render with markdown
        return renderMarkdown(msg.content || '[引用]')
      }
      // default share
      return renderMarkdown(msg.content || '[分享]')
    }
    case 10000: // system
      return `<span style="color: var(--text-muted); font-size: 12px;">${escapeHtml(msg.content)}</span>`
    case 1: // text
    default:
      return renderMarkdown(msg.content || '')
  }
}

function renderMarkdown(text) {
  if (!text) return ''
  // Convert image markdown to HTML with proxy URL
  const processed = text.replace(
    /!\[([^\]]*)\]\(http:\/\/[^/]+\/(image|video|voice|file)\/([^)]+)\)/g,
    (_, alt, type, key) => `![${alt}](/${type}/${key})`
  )
  return marked.parse(processed, { breaks: true })
}

function escapeHtml(str) {
  if (!str) return ''
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
</script>

<style scoped>
.session-panel {
  width: 340px;
  min-width: 340px;
  border-right: 1px solid var(--border);
  background: var(--bg-white);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.session-list {
  flex: 1;
  overflow-y: auto;
}

.session-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  cursor: pointer;
  transition: background 0.1s;
  border-bottom: 1px solid var(--border-light);
}

.session-item:hover {
  background: var(--bg);
}

.session-item.active {
  background: var(--primary-light);
}

.session-info {
  flex: 1;
  min-width: 0;
}

.session-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.session-name {
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 180px;
}

.session-time {
  font-size: 12px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.session-preview {
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
}

.message-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-white);
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border);
}

.filter-bar {
  padding: 12px 20px;
  border-bottom: 1px solid var(--border);
  background: var(--bg);
}

.message-list {
  flex: 1;
  overflow-y: auto;
  padding: 0 20px;
}
</style>
