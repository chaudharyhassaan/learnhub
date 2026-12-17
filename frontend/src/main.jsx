import 'bootstrap/dist/css/bootstrap.min.css'
import '@fontsource/poppins/400.css'
import '@fontsource/poppins/600.css'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import './styles/tokens.css'
import './styles/theme.css'
import { createRoot } from 'react-dom/client'
import { lazy, Suspense } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ToastProvider } from './context/ToastContext'
import './styles/shared.css'
import './pages/dashboard/tools.css'
import './styles/v2.css'
import AppRoutes from './routes/AppRoutes'
import './styles/interactions.css'

const InteractionEffects = lazy(() => import('./components/common/InteractionEffects'))

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Suspense fallback={null}><InteractionEffects /></Suspense>
    <AuthProvider>
      <ToastProvider><CartProvider><AppRoutes /></CartProvider></ToastProvider>
    </AuthProvider>
  </BrowserRouter>,
)
