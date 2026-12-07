import { createRouter, createWebHistory } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import { useAuthorizationStore } from '@/stores/authorization';

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'Login',
            component: () => import('@/views/LoginView.vue'),
        },
        {
            // Student pages
            path: '/',
            beforeEnter: studentGuard,
            children: [
                {
                    path: 'homepage',
                    name: 'homepage',
                    component: () => import('@/views/HomepageView.vue'),
                },
                {
                    path: 'graense-minigame',
                    name: 'graense-minigame',
                    component: () => import('@/views/games/border/FindCountryView.vue'),
                },
                {
                    path: 'is',
                    name: 'is',
                    component: () => import('@/views/games/icecream/TemperatureView.vue'),
                },
                {
                    path: 'wardrobe',
                    name: 'wardrobe',
                    component: () => import('@/views/HomepageView.vue'),
                },
                {
                    path: 'achievement',
                    name: 'achievement',
                    component: () => import('@/views/HomepageView.vue'),
                },
            ],
        },
        {
            path: '/teacher',
            name: 'teacher-login',
            component: () => import('@/views/teacher/LoginView.vue'),
        },
        {
            // Teacher pages
            path: '/teacher',
            beforeEnter: teacherGuard,
            children: [
                {
                    path: 'home',
                    name: 'teacher-home',
                    component: () => import('@/views/teacher/HomeView.vue'),
                },
                {
                    path: 'menu/:classId',
                    name: 'teacher-menu',
                    component: () => import('@/views/teacher/MenuView.vue'),
                },
                {
                    path: 'class-data/:classId',
                    name: 'teacher-class-data',
                    component: () => import('@/views/teacher/ClassDataView.vue'),
                },
                {
                    path: 'student-data/:classId/:studentId',
                    name: 'teacher-student-data',
                    component: () => import('@/views/teacher/StudentDataView.vue'),
                },
                {
                    path: 'games',
                    children: [
                        {
                            path: 'editCountryView/:classId',
                            name: 'teacher-games-editCountryView',
                            component: () => import('@/views/teacher/games/EditCountryView.vue'),
                        },
                        {
                            path: 'editTemperatureView/:classId',
                            name: 'teacher-games-editTemperatureView',
                            component: () => import('@/views/teacher/games/EditTemperatureView.vue'),
                        },
                    ],
                },
            ],
        },
    ],
});

// Student pages need the student role, otherwise the user is sent to the student login
async function studentGuard(): Promise<true | RouteLocationRaw> {
    if (await useAuthorizationStore().hasRole('student')) {
        return true;
    }

    return { name: 'Login' };
}

// Teacher pages need the teacher role, otherwise the user is sent to the teacher login
async function teacherGuard(): Promise<true | RouteLocationRaw> {
    if (await useAuthorizationStore().hasRole('teacher')) {
        return true;
    }

    return { name: 'teacher-login' };
}

export default router;
