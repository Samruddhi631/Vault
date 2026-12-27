import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import GoogleSignInButton from '../components/GoogleSignInButton'
import { useAuth } from '../context/useAuth'

function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { user, isLoading, login, loginWithGoogle } = useAuth()

  useEffect(() => {
    if (!isLoading && user) navigate('/', { replace: true })
  }, [isLoading, navigate, user])

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((currentFormData) => ({
      ...currentFormData,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login({ email: formData.email, password: formData.password })
      navigate('/')
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleGoogleCredential(credential) {
    setError('')
    setSubmitting(true)
    try {
      await loginWithGoogle(credential)
      navigate('/')
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      mode="login"
      title="Welcome Back"
      subtitle="Sign in to pick up where you and Vault left off."
      storyTitle="Your little corner of intelligence."
      storySubtitle="Keep your ideas, questions, and late-night sparks safe in one calm place."
      mobileTitle="Welcome Back"
      mobileSubtitle="Your little corner of intelligence."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="alex@vault.space"
            autoComplete="email"
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />
        </label>
        <button
          className="button auth-submit"
          type="submit"
          disabled={submitting || isLoading}
        >
          {submitting ? 'Signing in...' : 'Sign in to Vault'}
        </button>
      </form>
      {error && <p className="auth-form-error" role="alert">{error}</p>}
      <GoogleSignInButton
        onCredential={handleGoogleCredential}
        disabled={submitting || isLoading}
      />
      <p className="auth-switch">
        New to Vault? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  )
}

export default Login
