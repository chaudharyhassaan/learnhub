import { useState } from 'react'
import ConfirmModal from './ConfirmModal'

// Keep the session active unless the user explicitly confirms from either navigation.
export default function LogoutButton({ className, onLogout, children }) {
  const [show, setShow] = useState(false)
  const close = () => setShow(false)

  return <>
    <button type="button" className={className} onClick={() => setShow(true)}>{children}</button>
    <ConfirmModal show={show} title="Are you sure you want to log out?"
      message="You’ll need to log in again to open your dashboard."
      confirmLabel="Log out" dangerous onCancel={close} onConfirm={() => {
        close()
        onLogout()
      }} />
  </>
}
