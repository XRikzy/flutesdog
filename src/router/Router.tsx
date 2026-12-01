import { createBrowserRouter, Link, Navigate, RouterProvider } from 'react-router-dom'
import { Button, Text } from '@mantine/core'
import { LibraryPage } from '../components/LibraryPage'
import { LandingPage } from '../components'
import { Screenshots, Clips, Dashboard, Home } from '../pages'
import { ClipDetail } from '../pages/Clips/ClipDetail'
import { CollectionsPage } from '../pages/Collections/CollectionsPage'
import { RequireAdmin } from './RequireAdmin'

const router = createBrowserRouter([
  {
    element: <Home />,
    children: [
      {
        path: '/',
        element: <LandingPage />
      },
      {
        path: '/clips',
        element: <Clips />
      },
      {
        path: '/clips/:clipId',
        element: <ClipDetail />
      },
      {
        path: '/screenshots',
        element: <Screenshots />
      },
      {
        path: '/colecciones/:collectionId?',
        element: <CollectionsPage />
      },
      {
        path: '/login',
        element: <Navigate to="/?cuenta=1" replace />
      },
      {
        element: <RequireAdmin />,
        children: [{ path: '/dashboard', element: <Dashboard /> }],
      },
      {
        path: '*',
        element: <LibraryPage title="Página no encontrada" actions={<Button component={Link} to="/">Volver al inicio</Button>}>
          <Text>El enlace puede haber cambiado. Puedes seguir explorando los <Link to="/clips">clips de la biblioteca</Link>.</Text>
        </LibraryPage>,
      },
    ]
  }
])
export function AppRouter() {
  return <RouterProvider router={router} />
}
