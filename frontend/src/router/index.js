import { createRouter, createWebHashHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Messages from '../views/Messages.vue'
import Contacts from '../views/Contacts.vue'
import Media from '../views/Media.vue'

const routes = [
  { path: '/', redirect: '/home' },
  { path: '/home', name: 'Home', component: Home },
  { path: '/messages', name: 'Messages', component: Messages },
  { path: '/contacts', name: 'Contacts', component: Contacts },
  { path: '/media', name: 'Media', component: Media },
]

export default createRouter({
  history: createWebHashHistory(),
  routes,
})
