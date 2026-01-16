import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';

const routes: Array<RouteRecordRaw> = [
  {
    path: '',
    redirect: '/folder/Inbox'
  },
  {
    path: '/folder/:id',
    name: 'folder',
    component: () => import ('../views/FolderPage.vue'),
    props: true, // Pass route params as component props
    meta: {
      requiresAuth: false // Example of route metadata
    }
  },
  {
    path: '/map',
    name: 'map',
    component: () => import ('../views/MapPage.vue')
  },
  {
    path: '/login',
    name: 'login',
    component: () => import ('../views/LoginPage.vue')
  },
  {
    path: '/about',
    name: 'about',
    component: () => import ('../views/AboutPage.vue')
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/folder/Inbox' // Catch all route - redirects to inbox
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

export default router
