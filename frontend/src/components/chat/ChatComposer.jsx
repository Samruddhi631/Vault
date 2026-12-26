import { useRef } from 'react'
import { Icon } from './ChatIcons'
import './ChatComposer.css'

function ChatComposer({
  input,
  setInput,
  onSend,
  isLoading,
  isDisabled,
  attachment,
  setAttachment,
  composerInputRef,
}) {
  const fileInputRef = useRef(null)

  function handleInputChange(event) {
    setInput(event.target.value)
    event.target.style.height = 'auto'
    event.target.style.height = `${Math.min(event.target.scrollHeight, 140)}px`
  }

  function handleInputKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      onSend()
    }
  }

  return (
    <form className="chat-composer" onSubmit={onSend}>
      {attachment && (
        <div className="attachment-chip">
          <Icon name="attach" size={14} />
          <span>{attachment}</span>
          <button type="button" aria-label="Remove attachment" onClick={() => setAttachment(null)}>×</button>
        </div>
      )}
      <div className="composer-row">
        <textarea
          ref={composerInputRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleInputKeyDown}
          placeholder={isDisabled ? 'Sign in to start chatting...' : 'Ask Vault anything...'}
          aria-label="Message Vault"
          rows={1}
          disabled={isDisabled}
        />
        <input
          ref={fileInputRef}
          className="visually-hidden"
          type="file"
          onChange={(event) => setAttachment(event.target.files?.[0]?.name || null)}
          disabled={isDisabled}
        />
        <button
          className="composer-icon-button"
          type="button"
          aria-label="Attach a file"
          onClick={() => fileInputRef.current?.click()}
          disabled={isDisabled}
        >
          <Icon name="attach" size={17} />
        </button>
        <button className="send-button" type="submit" disabled={isDisabled || !input.trim() || isLoading} aria-label="Send message">
          <Icon name="send" size={20} />
        </button>
      </div>
    </form>
  )
}

export default ChatComposer
