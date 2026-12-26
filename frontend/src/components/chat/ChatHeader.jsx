import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../Logo'
import { useAuth } from '../../context/useAuth'
import { Icon } from './ChatIcons'
import './ChatHeader.css'

function ChatHeader({ onOpenSidebar }) {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const { user, isLoading } = useAuth()

  return (
    <header className="chat-header">
      <button className="icon-button mobile-menu-button" type="button" aria-label="Open chat history" onClick={onOpenSidebar}>
        <Icon name="menu" size={20} />
      </button>
      <div className="header-brand-mobile"><Logo /></div>
      <div className="workspace-labels">
        <span className="workspace-pill">Personal Vault · 2.4</span>
        <span className="workspace-pill active-pill">Preview active chat</span>
      </div>
      <div className="header-actions">
        {!isLoading && !user && (
          <>
            <Link className="header-auth-link" to="/login">Sign in</Link>
            <Link className="header-register-link" to="/register">Register</Link>
          </>
        )}
      </div>
      {!isLoading && !user && (
        <button
          className="icon-button mobile-profile-button"
          type="button"
          aria-label="Show account actions"
          aria-expanded={isProfileMenuOpen}
          onClick={() => setIsProfileMenuOpen((open) => !open)}
        >
          <Icon name="user" size={18} />
        </button>
      )}
      {isProfileMenuOpen && !user && (
        <div className="profile-menu">
          {isLoading ? <span className="profile-menu-status">Checking account...</span> : (
            <>
              <Link to="/login" onClick={() => setIsProfileMenuOpen(false)}>Sign in</Link>
              <Link to="/register" onClick={() => setIsProfileMenuOpen(false)}>Register</Link>
            </>
          )}
        </div>
      )}
    </header>
  )
}

export default ChatHeader
