import 'bootstrap/dist/css/bootstrap.min.css'
import '@fontsource/poppins/400.css'
import '@fontsource/poppins/600.css'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import './styles/tokens.css'
import './styles/theme.css'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ToastProvider } from './context/ToastContext'
import './styles/shared.css'
import './pages/dashboard/tools.css'
import './styles/v2.css'
import AppRoutes from './routes/AppRoutes'
import InteractionEffects from './components/common/InteractionEffects'
import AppPreloader from './components/common/AppPreloader'
import './styles/interactions.css'
import './styles/surfaces.css'
import './styles/colorMode.css'
import { restoreTheme } from './utils/theme'

restoreTheme()
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <InteractionEffects />
    <AppPreloader><AuthProvider>
      <ToastProvider><CartProvider><AppRoutes /></CartProvider></ToastProvider>
    </AuthProvider></AppPreloader>
  </BrowserRouter>,
)
