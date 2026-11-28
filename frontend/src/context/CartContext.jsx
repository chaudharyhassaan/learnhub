import { createContext, useContext } from 'react'
import { useAuth } from './AuthContext'
import { getCart } from '../services/courseV2Service'
import useHomeData from '../pages/public/useHomeData'

const CartContext = createContext(null)

// The cart page and badge share one request and refresh after changes.
function StudentCart({ children }) {
  const cart = useHomeData(getCart)
  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>
}

export function CartProvider({ children }) {
  const { user } = useAuth()
  return user?.role === 'student' ? <StudentCart key={user.id}>{children}</StudentCart>
    : <CartContext.Provider value={null}>{children}</CartContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useCart() {
  return useContext(CartContext)
}
