import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
    {
        path: '/',
        name: 'splash',
        component: () => import('../views/SplashView.vue'),
        meta: { transition: 'scale' }
       },
       {
        path: '/onboarding',
        name: 'onboarding',
        component: () => import('../views/OnboardingView.vue'),
        meta: { transition: 'fade' }
       },
       {
        path: '/home',
        name: 'home',
        component: () => import('../views/HomeView.vue'),
        meta: { transition: 'slide' }
       },
       {
        path: '/login',
        name: 'login',
        component: () => import('../views/LoginView.vue'),
        meta: { transition: 'slide' }
       },
       
       {
        path: '/report',
        name: 'report',
        component: () => import('../views/ReportView.vue'),
        meta: { transition: 'slide' }
       },
       {
        path: '/profile',
        name: 'profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { transition: 'slide' }
       },
       {
        path: '/attendance',
        name: 'attendance',
        component: () => import('../views/AttendanceView.vue'),
        meta: { transition: 'slide' }
       },
       {
        path: '/leave',
        name: 'leave',
        component: () => import('../views/LeaveView.vue'),
        meta: { transition: 'slide' }
       },
       {
        path: '/leave/create',
        name: 'leave-create',
        component: () => import('../views/LeaveCreateView.vue'),
        meta: { transition: 'slide' }
       }
       
    ]
})

export default router