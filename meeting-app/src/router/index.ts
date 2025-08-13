import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/join' },
  { path: '/join', component: () => import('../views/Join.vue') },
  { path: '/room/:roomId', component: () => import('../views/Room.vue') },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router