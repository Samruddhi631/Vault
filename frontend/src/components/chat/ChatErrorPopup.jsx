import './ChatErrorPopup.css'

function ChatErrorPopup({ error, onClose, onLogin }) {
  return (
    <div className="chat-error-backdrop" onClick={onClose}>
      <section
        className="chat-error-popup"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="chat-error-title"
        aria-describedby="chat-error-message"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="chat-error-title">
          {error.requiresLogin ? 'Sign in required' : error.title ?? 'Unable to send message'}
        </h2>
        <p id="chat-error-message">{error.message}</p>
        <div className="chat-error-actions">
          {error.requiresLogin && (
            <button className="chat-error-login" type="button" onClick={onLogin}>
              Log in
            </button>
          )}
          <button className="chat-error-close" type="button" onClick={onClose} autoFocus>
            Close
          </button>
        </div>
      </section>
    </div>
  )
}

export default ChatErrorPopup
