import { useEffect, useRef, useState } from 'react'

// Focus after the feedback is rendered and pending controls are enabled again.
export default function useAuthForm(fieldOrder) {
  const formRef = useRef(null)
  const [errors, setErrors] = useState({})
  const [focusRequest, setFocusRequest] = useState(null)

  useEffect(() => {
    if (focusRequest) {
      const selector = focusRequest.field ? `[name="${focusRequest.field}"]` : '.lh-auth-message'
      formRef.current?.querySelector(selector)?.focus()
    }
  }, [focusRequest])

  function showErrors(nextErrors, showMessage = false) {
    setErrors(nextErrors)
    const field = fieldOrder.find(name => nextErrors[name])
    if (field || showMessage) setFocusRequest({ field })
  }

  return { formRef, errors, setErrors, showErrors }
}
