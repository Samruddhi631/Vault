import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import GoogleSignInButton from '../components/GoogleSignInButton'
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
  const { user, isLoading, register, loginWithGoogle } = useAuth()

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
      mode="register"
      title="Create your Vault"
      subtitle="Save your conversations and ideas in one place."
      storyTitle="Let's get you started!"
      storySubtitle="Create your space and start chatting with Vault."
      mobileTitle="Let's get you started!"
      mobileSubtitle="Create your space and start chatting with Vault."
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
              placeholder="Alex"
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
              placeholder="Mercer"
              autoComplete="family-name"
              required
            />
          </label>
        </div>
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
            placeholder="At least 8 characters"
            autoComplete="new-password"
            required
          />
        </label>
        <button
          className="button auth-submit"
          type="submit"
          disabled={submitting || isLoading}
        >
          {submitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>
      {error && <p className="auth-form-error" role="alert">{error}</p>}
      <GoogleSignInButton
        onCredential={handleGoogleCredential}
        disabled={submitting || isLoading}
      />
      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  )
}

export default Register
