import Logo from './Logo'

function AuthLayout({ title, subtitle, mode, children }) {
  return (
    <main className="auth-page">
      <div className="auth-brand">
        <Logo />
      </div>
      <section className="auth-card">
        <div className="auth-heading">
          <span className="eyebrow">
            {mode === 'login' ? 'Welcome back' : 'Create an account'}
          </span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        {children}
      </section>
    </main>
  )
}

export default AuthLayout
