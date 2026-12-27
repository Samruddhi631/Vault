import Logo from './Logo'

function AuthLayout({
  title,
  subtitle,
  storyTitle,
  storySubtitle,
  mobileTitle,
  mobileSubtitle,
  mode,
  children,
}) {
  return (
    <main className={`auth-page auth-page--${mode}`}>
      <aside className="auth-story">
        <div className="auth-brand">
          <Logo />
        </div>
        <div className="auth-story-content">
          <img className="auth-orb" src="/assistant-orb.png" alt="" />
          <h2>{storyTitle}</h2>
          <p>{storySubtitle}</p>
        </div>
        <p className="auth-story-footer">
          {mode === 'login'
            ? 'VAULT Personal AI · End-to-end private workspace'
            : 'VAULT Personal AI · Free personal workspace'}
        </p>
      </aside>
      <section className="auth-content">
        <header className="auth-mobile-header">
          <Logo />
          <span>{mode === 'login' ? 'Sign in' : 'Register'}</span>
        </header>
        <div className="auth-mobile-intro">
          <img className="auth-orb" src="/assistant-orb.png" alt="" />
          <h2>{mobileTitle}</h2>
          <p>{mobileSubtitle}</p>
        </div>
        <section className="auth-card">
          <div className="auth-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </section>
      </section>
    </main>
  )
}

export default AuthLayout
