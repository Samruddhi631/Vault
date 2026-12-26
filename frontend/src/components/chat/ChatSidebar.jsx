import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../Logo'
import { useAuth } from '../../context/useAuth'
import { Icon } from './ChatIcons'
import './ChatSidebar.css'

function ChatSidebar({
  chatHistory,
  activeChatId,
  isSidebarOpen,
  isSidebarCollapsed,
  isHistoryLoading,
  onCreateNewChat,
  onOpenChat,
  onToggleCollapse,
  onClose,
}) {
  const [search, setSearch] = useState('')
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const searchInputRef = useRef(null)
  const { user, isLoading, logout } = useAuth()
  const navigate = useNavigate()
  const userName = [
    user?.fullName?.firstName,
    user?.fullName?.lastName,
  ].filter(Boolean).join(' ') || user?.email
  const filteredHistory = chatHistory.filter((chat) =>
    chat.title.toLowerCase().includes(search.toLowerCase()),
  )
  const userInitials = userName
    ?.split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()

  function focusSearch() {
    if (isSidebarCollapsed) {
      onToggleCollapse()
      requestAnimationFrame(() => searchInputRef.current?.focus())
      return
    }

    searchInputRef.current?.focus()
  }

  async function handleLogout() {
    setLogoutError('')
    setIsLoggingOut(true)
    try {
      await logout()
      onClose()
      navigate('/', { replace: true })
    } catch (requestError) {
      setLogoutError(requestError.response?.data?.message || requestError.message)
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <>
      {isSidebarOpen && (
        <button className="sidebar-backdrop" type="button" aria-label="Close chat history" onClick={onClose} />
      )}

      <aside className={`chat-sidebar${isSidebarOpen ? ' is-open' : ''}${isSidebarCollapsed ? ' is-collapsed' : ''}`}>
        <div className="sidebar-brand-row">
          <Logo />
          <button
            className="icon-button sidebar-hover-toggle"
            type="button"
            aria-label="Open sidebar"
            title="Open sidebar"
            onClick={onToggleCollapse}
          >
            <Icon name="panel" size={20} />
          </button>
          <div className="sidebar-tools">
            <button
              className="icon-button sidebar-collapse-button"
              type="button"
              aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!isSidebarCollapsed}
              onClick={onToggleCollapse}
            >
              <Icon name="panel" size={17} />
            </button>
            <button
              className="icon-button drawer-close-button"
              type="button"
              aria-label="Close chat history"
              onClick={onClose}
            >
              <Icon name="close" size={17} />
            </button>
          </div>
        </div>

        <button
          className="new-chat-button"
          type="button"
          onClick={onCreateNewChat}
          disabled={isLoading || !user}
          aria-label="New chat"
          title={!user ? 'Sign in to start a chat' : undefined}
        >
          <Icon name="plus" size={19} />
          <span>New chat</span>
        </button>

        <div className="sidebar-rail-actions">
          <button
            className="icon-button sidebar-rail-button"
            type="button"
            aria-label="Search conversations"
            title="Search conversations"
            onClick={focusSearch}
          >
            <Icon name="search" size={22} />
          </button>
        </div>

        <label className="history-search">
          <Icon name="search" size={18} />
          <input
            ref={searchInputRef}
            type="search"
            placeholder="Search conversations..."
            aria-label="Search conversations"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <nav className="history-list" aria-label="Chat history">
          {isHistoryLoading && (
            <p className="history-empty" role="status">Loading conversations...</p>
          )}
          {!isHistoryLoading && (
            <section className="history-group" aria-labelledby="history-recents">
              <p className="history-label" id="history-recents">Recents</p>
              {filteredHistory.length ? filteredHistory.map((chat) => (
                <button
                  className={`history-item${chat.id === activeChatId ? ' is-active' : ''}`}
                  type="button"
                  key={chat.id ?? chat.draftKey}
                  onClick={() => onOpenChat(chat.id)}
                  title={chat.title}
                >
                  <span>{chat.title}</span>
                </button>
              )) : (
                <p className="history-empty">
                  {chatHistory.length ? 'No conversations found' : 'No conversations yet'}
                </p>
              )}
            </section>
          )}
        </nav>

        <div className="sidebar-account">
          <span className="account-avatar" aria-hidden="true">
            {user ? userInitials : <Icon name="user" size={17} />}
          </span>
          {user ? (
            <div className="account-copy">
              <strong>{userName}</strong>
              <span>{user.email}</span>
            </div>
          ) : (
            <Link className="account-copy" to="/login" onClick={onClose}>
              <strong>{isLoading ? 'Checking account...' : 'Sign in'}</strong>
              <span>{isLoading ? 'Restoring session' : 'Sync your conversations'}</span>
            </Link>
          )}
          {user && (
            <button
              className="account-logout-button"
              type="button"
              aria-label="Log out"
              title={isLoggingOut ? 'Signing out...' : 'Log out'}
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              <Icon name="logout" size={17} />
            </button>
          )}
        </div>
        {logoutError && <p className="sidebar-account-error" role="alert">{logoutError}</p>}
      </aside>
    </>
  )
}

export default ChatSidebar
