import { createBrowserRouter } from 'react-router-dom'
import AppLayout from './AppLayout.jsx'

import Home from '../pages/Home.jsx'
import About from '../pages/About.jsx'
import Projects from '../pages/Projects.jsx'
import ProjectDetails from '../pages/ProjectDetails.jsx'
import Research from '../pages/Research.jsx'
import Journey from '../pages/Journey.jsx'
import Journal from '../pages/Journal.jsx'
import Contact from '../pages/Contact.jsx'
import NotFound from '../pages/NotFound.jsx'
import AcademicEvents from '../pages/AcademicEvents.jsx'
import AcademicEventDetails from '../pages/AcademicEventDetails.jsx'

import AdminLogin from '../admin/AdminLogin.jsx'
import AdminGuard from '../admin/AdminGuard.jsx'
import AdminLayout from '../admin/AdminLayout.jsx'
import AdminDashboard from '../admin/AdminDashboard.jsx'
import AdminGoals from '../admin/AdminGoals.jsx'
import AdminGoalDetails from '../admin/AdminGoalDetails.jsx'
import AdminTaskDetails from '../admin/AdminTaskDetails.jsx'
import AdminAcademicEvents from '../admin/AdminAcademicEvents.jsx'
import AdminProjects from '../admin/AdminProjects.jsx'
import AdminProjectDetails from '../admin/AdminProjectDetails.jsx'
import AdminJournal from '../admin/AdminJournal.jsx'

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'about', element: <About /> },
      { path: 'projects', element: <Projects /> },
      { path: 'projects/:slug', element: <ProjectDetails /> },
      { path: 'events', element: <AcademicEvents /> },
      { path: 'events/:slug', element: <AcademicEventDetails /> },
      { path: 'research', element: <Research /> },
      { path: 'journey', element: <Journey /> },
      { path: 'journal', element: <Journal /> },
      { path: 'contact', element: <Contact /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/admin/login',
    element: <AdminLogin />,
  },
  {
    path: '/admin',
    element: <AdminGuard />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminDashboard /> },
          { path: 'goals', element: <AdminGoals /> },
          { path: 'goals/:goalId', element: <AdminGoalDetails /> },
          { path: 'goals/:goalId/tasks/:taskId', element: <AdminTaskDetails /> },
          { path: 'tasks/:taskId', element: <AdminTaskDetails /> },
          { path: 'events', element: <AdminAcademicEvents /> },
          { path: 'projects', element: <AdminProjects /> },
          { path: 'projects/:projectId', element: <AdminProjectDetails /> },
          { path: 'journal', element: <AdminJournal /> },
          { path: 'journey', element: <Journey /> },
        ],
      },
    ],
  },
])

export default router
