import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'

// Hash-ruting (#/jobber) virker på GitHub Pages uten egen 404-håndtering.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: 'Hjem' } },
    { path: '/jobber', name: 'jobs', component: () => import('./views/JobsView.vue'), meta: { title: 'Jobber' } },
    { path: '/ny', name: 'new-job', component: () => import('./views/NewJobView.vue'), meta: { title: 'Ny jobb' } },
    { path: '/kunder', name: 'customers', component: () => import('./views/CustomersView.vue'), meta: { title: 'Kunder' } },
    { path: '/paaminnelser', name: 'reminders', component: () => import('./views/RemindersView.vue'), meta: { title: 'Påminnelser' } },
    { path: '/info', name: 'info', component: () => import('./views/InfoView.vue'), meta: { title: 'Om appen' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
