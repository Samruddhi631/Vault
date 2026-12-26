import { Link } from 'react-router-dom'
import './Logo.css'

function Logo() {
  return (
    <Link className="brand" to="/" aria-label="Go to home">
      <img className="brand-mark" src="/vault-logo.png" alt="" />
      <span>Vault</span>
    </Link>
  )
}

export default Logo
