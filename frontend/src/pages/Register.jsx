import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/useAuth'

function Register() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { user, isLoading, register } = useAuth()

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
      await register({
        fullName: {
          firstName: formData.firstName,
          lastName: formData.lastName,
        },
        email: formData.email,
        password: formData.password,
      })
      navigate('/')
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      mode="register"
      title="Create your account"
      subtitle="Start organizing your ideas today."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="name-fields">
          <label>
            First name
            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              placeholder="First name"
              autoComplete="given-name"
              required
            />
          </label>
          <label>
            Last name
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="Last name"
              autoComplete="family-name"
              required
            />
          </label>
        </div>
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
            placeholder="Create a password"
            autoComplete="new-password"
            required
          />
        </label>
        {error && <p className="auth-form-error" role="alert">{error}</p>}
        <button
          className="button auth-submit"
          type="submit"
          disabled={submitting || isLoading}
        >
          {submitting ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  )
}

export default Register
