<template>
  <div style="padding: 32px 40px; max-width: 1200px;">
    <h1 style="font-size: 22px; font-weight: 700; margin-bottom: 20px;">媒体文件</h1>

    <div style="display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; align-items: center;">
      <button v-for="t in mediaTypes" :key="t.value" class="btn" :class="{ active: mediaType === t.value }" @click="mediaType = t.value; fetchMedia()">
        {{ t.label }}
      </button>
      <div style="flex: 1;"></div>
      <div class="search-box" style="width: 280px;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input class="input" v-model="talker" placeholder="输入会话 ID 或昵称..." @keyup.enter="fetchMedia" />
      </div>
      <div style="display: flex; gap: 6px; align-items: center;">
        <input type="date" class="input" v-model="startDate" style="width: 150px;" />
        <span style="color: var(--text-muted);">~</span>
        <input type="date" class="input" v-model="endDate" style="width: 150px;" />
      </div>
      <button class="btn btn-primary" @click="fetchMedia">查询</button>
    </div>

    <div v-if="loading" class="loading" style="padding: 60px;"><div class="spinner"></div>加载中...</div>

    <div v-else-if="mediaItems.length > 0" class="media-grid">
      <div v-for="(item, i) in mediaItems" :key="i" class="media-card" @click="openMedia(item)">
        <div class="media-thumb" v-if="item.thumbType === 'image'">
          <img :src="item.thumbUrl" loading="lazy" @error="(e) => e.target.style.display='none'" />
        </div>
        <div class="media-thumb media-thumb-icon" v-else-if="item.thumbType === 'video'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 32px; height: 32px; color: var(--primary);">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
        </div>
        <div class="media-thumb media-thumb-icon" v-else-if="item.thumbType === 'voice'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 32px; height: 32px; color: var(--primary);">
            <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/>
            <path d="M19 10v2a7 7 0 01-14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
          </svg>
        </div>
        <div class="media-thumb media-thumb-icon" v-else>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 32px; height: 32px; color: var(--text-muted);">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
        </div>
        <div class="media-info">
          <div class="media-name">{{ item.senderName || item.sender }}</div>
          <div class="media-meta">{{ formatTime(item.time) }}</div>
        </div>
      </div>
    </div>

    <div v-else class="empty-state" style="padding: 80px;">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 56px; height: 56px;">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
        <circle cx="8.5" cy="8.5" r="1.5"/>
        <polyline points="21 15 16 10 5 21"/>
      </svg>
      <p style="margin-top: 8px;">输入会话信息和时间范围查询媒体文件</p>
    </div>

    <!-- Pagination -->
    <div class="pagination" v-if="mediaItems.length > 0" style="margin-top: 12px;">
      <button class="btn" :disabled="page <= 1" @click="page--; fetchMedia()">上一页</button>
      <span>第 {{ page }} 页 ({{ mediaItems.length }} 条)</span>
      <button class="btn" :disabled="mediaItems.length < pageSize" @click="page++; fetchMedia()">下一页</button>
    </div>

    <!-- Lightbox -->
    <div v-if="lightbox" class="lightbox" @click.self="lightbox = null">
      <div class="lightbox-content">
        <img v-if="lightbox.type === 'image'" :src="lightbox.url" />
        <video v-else-if="lightbox.type === 'video'" :src="lightbox.url" controls autoplay />
        <audio v-else-if="lightbox.type === 'voice'" :src="lightbox.url" controls autoplay />
        <button class="lightbox-close" @click="lightbox = null">&times;</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { getChatlog } from '../api'

const mediaTypes = [
  { label: '全部', value: 'all' },
  { label: '图片', value: 'image' },
  { label: '视频', value: 'video' },
  { label: '语音', value: 'voice' },
  { label: '文件', value: 'file' },
]

const mediaType = ref('all')
const talker = ref('')
const startDate = ref('')
const endDate = ref('')
const loading = ref(false)
const mediaItems = ref([])
const page = ref(1)
const pageSize = 60
const lightbox = ref(null)

// Type constants
const TYPE_IMAGE = 3
const TYPE_VOICE = 34
const TYPE_VIDEO = 43
const TYPE_SHARE = 49
const SUBTYPE_FILE = 6

function getMediaTypeFilter(type) {
  switch (type) {
    case 'image': return (m) => m.type === TYPE_IMAGE
    case 'video': return (m) => m.type === TYPE_VIDEO
    case 'voice': return (m) => m.type === TYPE_VOICE
    case 'file': return (m) => m.type === TYPE_SHARE && m.subType === SUBTYPE_FILE
    default: return (m) => [TYPE_IMAGE, TYPE_VOICE, TYPE_VIDEO].includes(m.type) || (m.type === TYPE_SHARE && m.subType === SUBTYPE_FILE)
  }
}

async function fetchMedia() {
  if (!talker.value || !startDate.value || !endDate.value) return
  loading.value = true
  try {
    const time = `${startDate.value}~${endDate.value}`
    const data = await getChatlog({
      time,
      talker: talker.value,
      limit: 500,
    })
    const all = Array.isArray(data) ? data : []
    const filter = getMediaTypeFilter(mediaType.value)
    const filtered = all.filter(filter).map(m => {
      const contents = m.contents || {}
      let thumbType = 'file'
      let thumbUrl = ''
      let openUrl = ''
      let openType = 'file'

      if (m.type === TYPE_IMAGE) {
        thumbType = 'image'
        const keys = [contents.md5, contents.path, contents.thumbpath].filter(Boolean)
        thumbUrl = keys.length ? `/image/${keys.join(',')}` : ''
        openUrl = thumbUrl
        openType = 'image'
      } else if (m.type === TYPE_VIDEO) {
        thumbType = 'video'
        const keys = [contents.md5, contents.rawmd5, contents.path].filter(Boolean)
        openUrl = keys.length ? `/video/${keys.join(',')}` : ''
        openType = 'video'
      } else if (m.type === TYPE_VOICE) {
        thumbType = 'voice'
        openUrl = contents.voice ? `/voice/${contents.voice}` : ''
        openType = 'voice'
      } else if (m.type === TYPE_SHARE && m.subType === SUBTYPE_FILE) {
        thumbType = 'file'
        openUrl = contents.md5 ? `/file/${contents.md5}` : ''
      }

      return { ...m, thumbType, thumbUrl, openUrl, openType }
    })

    const offset = (page.value - 1) * pageSize
    mediaItems.value = filtered.slice(offset, offset + pageSize)
  } catch (e) {
    console.error('Failed to fetch media:', e)
    mediaItems.value = []
  } finally {
    loading.value = false
  }
}

function openMedia(item) {
  if (item.openType === 'file') {
    if (item.openUrl) window.open(item.openUrl, '_blank')
    return
  }
  if (item.openUrl) {
    lightbox.value = { type: item.openType, url: item.openUrl }
  }
}

function formatTime(t) {
  if (!t) return ''
  return new Date(t).toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
  })
}
</script>

<style scoped>
.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px;
}

.media-card {
  background: var(--bg-white);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  cursor: pointer;
  transition: box-shadow 0.15s, transform 0.15s;
}

.media-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}

.media-thumb {
  width: 100%;
  aspect-ratio: 1;
  overflow: hidden;
  background: var(--bg);
}

.media-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.media-thumb-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.media-info {
  padding: 8px 10px;
}

.media-name {
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.media-meta {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 2px;
}

/* Lightbox */
.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.lightbox-content {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
}

.lightbox-content img,
.lightbox-content video {
  max-width: 90vw;
  max-height: 85vh;
  border-radius: 8px;
}

.lightbox-close {
  position: absolute;
  top: -40px;
  right: 0;
  background: none;
  border: none;
  color: white;
  font-size: 32px;
  cursor: pointer;
  line-height: 1;
}
</style>
