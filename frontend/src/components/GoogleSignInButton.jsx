import { useEffect, useRef, useState } from 'react'

let googleScriptPromise
let initializedGoogleClientId
let activeCredentialHandler

function loadGoogleIdentityScript() {
  if (window.google?.accounts?.id) return Promise.resolve()

  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = resolve
      script.onerror = () => {
        googleScriptPromise = null
        reject(new Error('Google sign-in could not be loaded. Check your connection and try again.'))
      }
      document.head.appendChild(script)
    })
  }

  return googleScriptPromise
}

function GoogleSignInButton({ onCredential, disabled }) {
  const buttonRef = useRef(null)
  const onCredentialRef = useRef(onCredential)
  const disabledRef = useRef(disabled)
  const [loadError, setLoadError] = useState('')
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()
  const error = !clientId
    ? 'Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID in frontend/.env.'
    : loadError

  useEffect(() => {
    onCredentialRef.current = onCredential
    disabledRef.current = disabled
  }, [disabled, onCredential])

  useEffect(() => {
    if (!clientId) return undefined

    const buttonElement = buttonRef.current
    let isMounted = true
    loadGoogleIdentityScript()
      .then(() => {
        if (!isMounted || !buttonElement) return
        if (!window.google?.accounts?.id) {
          throw new Error('Google sign-in could not be initialized. Please try again later.')
        }

        const handleCredential = (response) => {
          if (response.credential && !disabledRef.current) {
            onCredentialRef.current(response.credential)
          }
        }
        activeCredentialHandler = handleCredential

        if (initializedGoogleClientId !== clientId) {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (response) => activeCredentialHandler?.(response),
          })
          initializedGoogleClientId = clientId
        }

        window.google.accounts.id.renderButton(buttonElement, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          width: Math.floor(buttonElement.getBoundingClientRect().width),
        })
      })
      .catch((error) => {
        if (isMounted) setLoadError(error.message)
      })

    return () => {
      isMounted = false
      if (activeCredentialHandler) activeCredentialHandler = null
      buttonElement?.replaceChildren()
    }
  }, [clientId])

  return (
    <>
      <div className="auth-divider" aria-hidden="true">or</div>
      <div
        className="google-auth-button"
        aria-label="Continue with Google"
        aria-disabled={disabled}
        ref={buttonRef}
      />
      {error && <p className="auth-form-error" role="alert">{error}</p>}
    </>
  )
}

export default GoogleSignInButton
