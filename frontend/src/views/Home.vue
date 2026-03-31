<template>
  <div style="padding: 32px 40px; max-width: 1000px;">
    <h1 style="font-size: 28px; font-weight: 700; margin-bottom: 4px;">Chatlog</h1>
    <p style="color: var(--text-secondary); margin-bottom: 24px;">聊天记录查询与管理工具</p>

    <div class="stats-grid">
      <div class="stat-item">
        <div class="stat-label">服务状态</div>
        <div class="stat-value green" v-if="healthy">运行中</div>
        <div class="stat-value" style="color: #ef4444; font-size: 16px;" v-else>离线</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">API 地址</div>
        <div class="stat-value mono">{{ apiAddr }}</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">会话数量</div>
        <div class="stat-value">{{ sessionCount }}</div>
      </div>
      <div class="stat-item">
        <div class="stat-label">联系人</div>
        <div class="stat-value">{{ contactCount }}</div>
      </div>
    </div>

    <div class="card" style="margin-top: 24px;">
      <h2 style="font-size: 18px; font-weight: 700; margin-bottom: 20px;">API 接口文档</h2>

      <div v-for="api in apis" :key="api.path" style="margin-bottom: 32px;">
        <h3 style="font-size: 15px; font-weight: 600; color: var(--primary); margin-bottom: 10px;">{{ api.title }}</h3>
        <div class="api-block" style="margin-bottom: 14px;">GET {{ api.path }}</div>
        <table class="table" v-if="api.params.length">
          <thead>
            <tr>
              <th style="width: 120px;">参数</th>
              <th style="width: 80px;">类型</th>
              <th style="width: 60px;">必填</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in api.params" :key="p.name">
              <td><span class="code-badge">{{ p.name }}</span></td>
              <td>{{ p.type }}</td>
              <td>{{ p.required ? '是' : '-' }}</td>
              <td>{{ p.desc }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getHealth, getSessions, getContacts } from '../api'

const healthy = ref(false)
const apiAddr = ref(location.origin)
const sessionCount = ref('-')
const contactCount = ref('-')

onMounted(async () => {
  try {
    await getHealth()
    healthy.value = true
  } catch { healthy.value = false }

  try {
    const sessions = await getSessions({ limit: 0 })
    sessionCount.value = sessions?.items?.length ?? '-'
  } catch {}

  try {
    const contacts = await getContacts({ limit: 0 })
    contactCount.value = contacts?.items?.length ? `${contacts.items.length}+` : '-'
  } catch {}
})

const apis = [
  {
    title: '查询聊天记录',
    path: '/api/v1/chatlog',
    params: [
      { name: 'time', type: 'string', required: true, desc: '时间，如 2026-03-20 或 2026-03-01~2026-03-31' },
      { name: 'talker', type: 'string', required: true, desc: '会话 ID、昵称或备注' },
      { name: 'sender', type: 'string', required: false, desc: '发送者筛选' },
      { name: 'keyword', type: 'string', required: false, desc: '关键词搜索' },
      { name: 'format', type: 'string', required: false, desc: 'json / csv / text' },
      { name: 'limit', type: 'int', required: false, desc: '数量限制' },
      { name: 'offset', type: 'int', required: false, desc: '偏移量' },
    ]
  },
  {
    title: '查询会话列表',
    path: '/api/v1/session',
    params: [
      { name: 'keyword', type: 'string', required: false, desc: '关键词搜索' },
      { name: 'format', type: 'string', required: false, desc: 'json / csv / text' },
      { name: 'limit', type: 'int', required: false, desc: '数量限制' },
      { name: 'offset', type: 'int', required: false, desc: '偏移量' },
    ]
  },
  {
    title: '查询联系人',
    path: '/api/v1/contact',
    params: [
      { name: 'keyword', type: 'string', required: false, desc: '关键词搜索' },
      { name: 'format', type: 'string', required: false, desc: 'json / csv / text' },
      { name: 'limit', type: 'int', required: false, desc: '数量限制' },
      { name: 'offset', type: 'int', required: false, desc: '偏移量' },
    ]
  },
  {
    title: '查询群聊',
    path: '/api/v1/chatroom',
    params: [
      { name: 'keyword', type: 'string', required: false, desc: '关键词搜索' },
      { name: 'format', type: 'string', required: false, desc: 'json / csv / text' },
      { name: 'limit', type: 'int', required: false, desc: '数量限制' },
      { name: 'offset', type: 'int', required: false, desc: '偏移量' },
    ]
  },
]
</script>
