import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/useAuth'

function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { user, isLoading, login } = useAuth()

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

  return (
    <AuthLayout
      mode="login"
      title="Log in to Vault"
      subtitle="Enter your details to continue."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email address
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="you@example.com"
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
        {error && <p className="auth-form-error" role="alert">{error}</p>}
        <button
          className="button auth-submit"
          type="submit"
          disabled={submitting || isLoading}
        >
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>
      <p className="auth-switch">
        New to Vault? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  )
}

export default Login
