import { lazy, Suspense } from 'react'
import { AssistantAvatar } from './ChatIcons'
import './ChatWindow.css'

const AssistantMarkdown = lazy(() => import('./AssistantMarkdown'))

function ChatMessage({ message }) {
  return (
    <article className={`chat-message ${message.role}`} key={message.id}>
      {message.role === 'assistant' && <span className="message-avatar"><AssistantAvatar /></span>}
      {message.role === 'assistant' ? (
        <Suspense fallback={(
          <div className="assistant-message-content" role="status">Formatting answer...</div>
        )}>
          <AssistantMarkdown content={message.content} />
        </Suspense>
      ) : <p>{message.content}</p>}
    </article>
  )
}

function EmptyChatState() {
  return (
    <section className="welcome-state" aria-label="Welcome to Vault">
      <AssistantAvatar />
      <p className="welcome-greeting">Welcome to Vault</p>
      <h1>What&apos;s on your mind today?</h1>
      <p className="welcome-description">I&apos;m here to help you figure things out.</p>
    </section>
  )
}

function TypingIndicator() {
  return (
    <div className="typing-indicator" role="status" aria-label="Vault is responding">
      <span /><span /><span />
    </div>
  )
}

function ChatWindow({ messages, isLoading, isMessagesLoading, messagesEndRef }) {
  return (
    <div className={`chat-body${messages.length ? ' has-messages' : ''}`}>
      {messages.length ? (
        <div className="messages-list" aria-live="polite">
          {messages.map((message) => <ChatMessage message={message} key={message.id} />)}
          {isLoading && <TypingIndicator />}
          {isMessagesLoading && (
            <p className="conversation-loading" role="status">Loading conversation...</p>
          )}
          <div ref={messagesEndRef} />
        </div>
      ) : isMessagesLoading ? (
        <p className="conversation-loading" role="status">Loading conversation...</p>
      ) : <EmptyChatState />}
    </div>
  )
}

export default ChatWindow
