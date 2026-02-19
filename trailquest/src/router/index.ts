import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';

const routes: Array<RouteRecordRaw> = [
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
    path: '/home',
    name: 'home',
    component: () => import ('../views/Home.vue')
  },
  {
    path: '/routes',
    name: 'routes',
    component: () => import ('../views/Routes.vue')
  },
  {
    path: '/CreateRoute/:id',
    name: 'CreateRoute',
    component: () => import ('../views/CreateEditRoute.vue')
  },
  {
    path: '/RouteDetails/:id', 
    name: 'RouteDetails',
    component: () => import ('../views/RouteDetail.vue')
  },
  {
    path: '/ActiveRoute',
    name: 'ActiveRoute',
    component: () => import ('../views/ActiveRoute.vue')
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/home' // Catch all route - redirects to home
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

export default router
