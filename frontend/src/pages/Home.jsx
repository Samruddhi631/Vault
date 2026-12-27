import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { io } from 'socket.io-client'
import ChatComposer from '../components/chat/ChatComposer'
import ChatErrorPopup from '../components/chat/ChatErrorPopup'
import ChatHeader from '../components/chat/ChatHeader'
import ChatSidebar from '../components/chat/ChatSidebar'
import ChatWindow from '../components/chat/ChatWindow'
import {
  addMessage,
  clearChatHistory,
  createDraftChat,
  loadChatHistory,
  loadChatMessages,
  openChat as setActiveChat,
  saveChat,
} from '../redux/actions/chatActions'
import { useAuth } from '../context/useAuth'
import '../components/chat/ChatLayout.css'

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
const API_URL = (configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:3000' : ''))
  .replace(/\/+$/, '')
const SOCKET_URL = API_URL || window.location.origin
const CHAT_API_URL = `${API_URL}/api/chat`
const SOCKET_RESPONSE_TIMEOUT = 120000

function createMessage(role, content) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    role,
    content,
    timestamp: new Date().toISOString(),
  }
}

function waitForSocketConnection(socket) {
  if (socket.connected) return Promise.resolve()

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup()
      reject(new Error('Timed out while connecting to the chat server.'))
    }, 10000)

    function cleanup() {
      clearTimeout(timeout)
      socket.off('connect', handleConnect)
      socket.off('connect_error', handleError)
    }

    function handleConnect() {
      cleanup()
      resolve()
    }

    function handleError(connectionError) {
      cleanup()
      reject(connectionError)
    }

    socket.once('connect', handleConnect)
    socket.once('connect_error', handleError)
  })
}

function makeDraftChat() {
  const now = new Date().toISOString()
  return {
    id: null,
    draftKey: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title: 'New chat',
    messages: [],
    createdAt: now,
    updatedAt: now,
  }
}

function Home() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, isLoading: isAuthLoading, expireSession } = useAuth()
  const userId = user?._id
  const { chatHistory, activeChatId } = useSelector((state) => state.chat)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isMessagesLoading, setIsMessagesLoading] = useState(false)
  const [isHistoryLoading, setIsHistoryLoading] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [error, setError] = useState(null)
  const [attachment, setAttachment] = useState(null)
  const composerInputRef = useRef(null)
  const messagesEndRef = useRef(null)
  const isCreatingChatRef = useRef(false)
  const activeDraftKeyRef = useRef(null)
  const activeChatIdRef = useRef(activeChatId)
  const userIdRef = useRef(userId)
  const socketRef = useRef(null)
  const pendingChatIdsRef = useRef(new Set())
  const responseTimeoutsRef = useRef(new Map())
  const messageFetchIdRef = useRef(0)
  const messageFetchControllerRef = useRef(null)
  const existingChatIdsAtMount = useRef(
    chatHistory.filter((chat) => chat.id !== null).map((chat) => chat.id),
  )
  const activeChat = chatHistory.find((chat) => chat.id === activeChatId)
  const messages = activeChat ? activeChat.messages : []

  useLayoutEffect(() => {
    userIdRef.current = userId
  }, [userId])

  const handleAuthenticationFailure = useCallback((requestError) => {
    const isSocketAuthenticationError = /authentication error/i.test(
      requestError.message ?? '',
    )
    if (requestError.response?.status !== 401 && !isSocketAuthenticationError) return false

    expireSession()
    dispatch(clearChatHistory())
    navigate('/login', { replace: true })
    return true
  }, [dispatch, expireSession, navigate])

  useEffect(() => {
    activeChatIdRef.current = activeChatId
  }, [activeChatId])

  useEffect(() => {
    if (isAuthLoading || !userId) return undefined

    const pendingChatIds = pendingChatIdsRef.current
    const responseTimeouts = responseTimeoutsRef.current
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      // The backend does not configure Socket.IO CORS for HTTP polling.
      transports: ['websocket'],
    })
    socketRef.current = socket

    function updateLoadingState() {
      setIsLoading(
        isCreatingChatRef.current
        || pendingChatIds.has(activeChatIdRef.current),
      )
    }

    function clearPendingChat(chatId) {
      pendingChatIds.delete(chatId)
      const timeout = responseTimeouts.get(chatId)
      if (timeout) clearTimeout(timeout)
      responseTimeouts.delete(chatId)
      updateLoadingState()
    }

    function handleAiResponse(data) {
      if (typeof data?.chatID !== 'string' || typeof data.content !== 'string') return

      clearPendingChat(data.chatID)
      dispatch(addMessage({
        chatId: data.chatID,
        message: createMessage('assistant', data.content),
        updatedAt: new Date().toISOString(),
      }))
    }

    function handleChatError(data) {
      if (typeof data?.chatID === 'string') {
        clearPendingChat(data.chatID)
        if (activeChatIdRef.current !== data.chatID) return
      }

      setError({
        title: 'Unable to send message',
        message: typeof data?.message === 'string'
          ? data.message
          : 'Unable to send your message. Please try again.',
      })
    }

    function handleDisconnect() {
      if (pendingChatIds.size === 0) return

      const disconnectedChatIds = [...pendingChatIds]
      pendingChatIds.clear()
      disconnectedChatIds.forEach((chatId) => {
        const timeout = responseTimeouts.get(chatId)
        if (timeout) clearTimeout(timeout)
        responseTimeouts.delete(chatId)
      })
      updateLoadingState()

      if (disconnectedChatIds.includes(activeChatIdRef.current)) {
        setError({
          title: 'Connection lost',
          message: 'The connection to the chat server was lost before the response arrived. Please try again.',
        })
      }
    }

    socket.on('ai-response', handleAiResponse)
    socket.on('chat-error', handleChatError)
    socket.on('disconnect', handleDisconnect)

    return () => {
      socket.off('ai-response', handleAiResponse)
      socket.off('chat-error', handleChatError)
      socket.off('disconnect', handleDisconnect)
      responseTimeouts.forEach((timeout) => clearTimeout(timeout))
      responseTimeouts.clear()
      pendingChatIds.clear()
      socket.disconnect()
      if (socketRef.current === socket) socketRef.current = null
    }
  }, [dispatch, isAuthLoading, userId])

  useEffect(() => {
    if (isAuthLoading) return undefined

    if (!userId) {
      messageFetchIdRef.current += 1
      messageFetchControllerRef.current?.abort()
      messageFetchControllerRef.current = null
      activeChatIdRef.current = null
      activeDraftKeyRef.current = null
      isCreatingChatRef.current = false
      dispatch(clearChatHistory())
      return undefined
    }

    const controller = new AbortController()

    async function fetchChatHistory() {
      setIsHistoryLoading(true)

      try {
        const response = await axios.get(`${CHAT_API_URL}/`, {
          withCredentials: true,
          signal: controller.signal,
        })
        const backendChats = response.data?.chats

        if (!Array.isArray(backendChats)) {
          throw new Error('The chat history response was invalid.')
        }

        const chats = backendChats.map((chat) => {
          if (!chat?._id) {
            throw new Error('A chat in the history response did not include an ID.')
          }

          const lastActivity = chat.lastActivity || new Date().toISOString()
          return {
            id: chat._id,
            title: chat.title,
            lastActivity,
            user: chat.user,
            messages: [],
            createdAt: lastActivity,
            updatedAt: lastActivity,
          }
        })

        dispatch(loadChatHistory({
          chats,
          existingChatIds: existingChatIdsAtMount.current,
        }))
      } catch (requestError) {
        if (controller.signal.aborted) return
        if (handleAuthenticationFailure(requestError)) return

        const message = requestError.response?.data?.message
          || requestError.message
          || 'Unable to load chat history.'
        const status = requestError.response?.status
        setError({
          title: 'Unable to load chat history',
          message,
          requiresLogin: status === 401
            || status === 403
            || /unauthori[sz]ed|unauthenticated|authentication|log[ -]?in/i.test(message),
        })
      } finally {
        if (!controller.signal.aborted) setIsHistoryLoading(false)
      }
    }

    fetchChatHistory()
    return () => controller.abort()
  }, [dispatch, handleAuthenticationFailure, isAuthLoading, userId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeChatId, messages.length, isLoading, isMessagesLoading])

  function createNewChat() {
    if (isAuthLoading || !userId) {
      navigate('/login')
      return
    }

    messageFetchIdRef.current += 1
    messageFetchControllerRef.current?.abort()
    messageFetchControllerRef.current = null
    setIsMessagesLoading(false)

    const draftChat = makeDraftChat()
    activeDraftKeyRef.current = draftChat.draftKey
    activeChatIdRef.current = null
    dispatch(createDraftChat(draftChat))
    setInput('')
    if (!isCreatingChatRef.current) setIsLoading(false)
    setError(null)
    setAttachment(null)
    setIsSidebarOpen(false)
  }

  async function openChat(chatId) {
    if (isAuthLoading || !userId) {
      navigate('/login')
      return
    }

    const selectedChat = chatHistory.find((chat) => chat.id === chatId)
    activeDraftKeyRef.current = selectedChat?.id === null ? selectedChat.draftKey : null
    // Ignore any older response if the user switches chats before it finishes.
    const requestId = ++messageFetchIdRef.current
    messageFetchControllerRef.current?.abort()
    messageFetchControllerRef.current = null

    activeChatIdRef.current = chatId
    dispatch(setActiveChat(chatId))
    setIsLoading(
      isCreatingChatRef.current || pendingChatIdsRef.current.has(chatId),
    )
    setError(null)
    setIsSidebarOpen(false)

    if (!selectedChat || chatId === null) {
      setIsMessagesLoading(false)
      return
    }

    const controller = new AbortController()
    messageFetchControllerRef.current = controller
    setIsMessagesLoading(true)

    try {
      const response = await axios.get(
        `${CHAT_API_URL}/${encodeURIComponent(chatId)}/messages`,
        {
          withCredentials: true,
          signal: controller.signal,
        },
      )
      if (controller.signal.aborted || requestId !== messageFetchIdRef.current) return

      const backendMessages = response.data?.messages
      if (!Array.isArray(backendMessages)) {
        throw new Error('The conversation response was invalid.')
      }

      const messages = backendMessages
        .filter((message) => String(message.chat) === chatId)
        .map((message) => ({
          id: message._id,
          chatId: message.chat,
          content: message.content,
          role: message.role,
          timestamp: message.createdAt,
        }))
        .sort((first, second) => (
          new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime()
        ))

      dispatch(loadChatMessages({ chatId, messages }))
    } catch (requestError) {
      if (controller.signal.aborted || requestId !== messageFetchIdRef.current) return
      if (handleAuthenticationFailure(requestError)) return

      const message = requestError.response?.data?.message
        || requestError.message
        || 'Unable to load this conversation.'
      const status = requestError.response?.status
      setError({
        title: 'Unable to load conversation',
        message,
        requiresLogin: status === 401
          || status === 403
          || /unauthori[sz]ed|unauthenticated|authentication|log[ -]?in/i.test(message),
      })
    } finally {
      if (requestId === messageFetchIdRef.current) {
        messageFetchControllerRef.current = null
        setIsMessagesLoading(false)
      }
    }
  }

  async function sendSocketMessage(chatId, content) {
    const socket = socketRef.current
    if (!socket) throw new Error('The chat connection is not available.')
    if (pendingChatIdsRef.current.has(chatId)) {
      throw new Error('A response is already being generated for this conversation.')
    }

    pendingChatIdsRef.current.add(chatId)
    setIsLoading(activeChatIdRef.current === chatId || isCreatingChatRef.current)

    try {
      await waitForSocketConnection(socket)
      if (!socket.connected) {
        throw new Error('The chat connection closed before the message was sent.')
      }

      const timeout = setTimeout(() => {
        pendingChatIdsRef.current.delete(chatId)
        responseTimeoutsRef.current.delete(chatId)
        setIsLoading(
          isCreatingChatRef.current
          || pendingChatIdsRef.current.has(activeChatIdRef.current),
        )
        if (activeChatIdRef.current === chatId) {
          setError({
            title: 'No response received',
            message: 'The assistant did not respond in time. Please try sending your message again.',
          })
        }
      }, SOCKET_RESPONSE_TIMEOUT)
      responseTimeoutsRef.current.set(chatId, timeout)
      socket.emit('user-message', { chatID: chatId, message: content })
    } catch (requestError) {
      pendingChatIdsRef.current.delete(chatId)
      setIsLoading(
        isCreatingChatRef.current
        || pendingChatIdsRef.current.has(activeChatIdRef.current),
      )
      throw requestError
    }
  }

  function showSendError(requestError, chatId) {
    if (userIdRef.current !== userId) return
    if (handleAuthenticationFailure(requestError)) return
    if (activeChatIdRef.current !== chatId) return

    const message = requestError.response?.data?.message
      || requestError.message
      || 'Unable to send message. Please try again.'
    const status = requestError.response?.status
    setError({
      message,
      requiresLogin: status === 401
        || status === 403
        || /unauthori[sz]ed|unauthenticated|authentication|log[ -]?in/i.test(message),
    })
  }

  async function sendMessage(event) {
    event?.preventDefault()
    if (isAuthLoading || !userId) {
      navigate('/login')
      return
    }

    const content = input.trim()
    if (!content || isLoading || isMessagesLoading || isCreatingChatRef.current) return
    if (activeChatId !== null && pendingChatIdsRef.current.has(activeChatId)) return

    const messageContent = attachment ? `${content}\n\nAttached file: ${attachment}` : content
    const userMessage = createMessage('user', messageContent)
    const updatedAt = new Date().toISOString()

    if (activeChatId === null) {
      let draftChat = chatHistory.find((chat) => chat.id === null)
      if (!draftChat) {
        draftChat = makeDraftChat()
        dispatch(createDraftChat(draftChat))
      }

      const { draftKey } = draftChat
      activeDraftKeyRef.current = draftKey
      const title = content.length > 34 ? `${content.slice(0, 34).trim()}…` : content
      isCreatingChatRef.current = true
      setIsLoading(true)
      setError(null)

      try {
        const response = await axios.post(
          `${CHAT_API_URL}/`,
          { title },
          { withCredentials: true },
        )
        if (userIdRef.current !== userId) return

        const createdChat = response.data?.chat
        if (!createdChat?._id) {
          throw new Error('The chat response did not include a chat ID.')
        }

        const lastActivity = createdChat.lastActivity || updatedAt
        const savedChat = {
          id: createdChat._id,
          title: createdChat.title,
          lastActivity,
          user: createdChat.user,
          messages: [userMessage],
          createdAt: lastActivity,
          updatedAt: lastActivity,
        }
        const isDraftActive = activeDraftKeyRef.current === draftKey

        if (isDraftActive) activeChatIdRef.current = createdChat._id
        dispatch(saveChat({ draftKey, chat: savedChat }))
        if (isDraftActive) {
          activeDraftKeyRef.current = null
          setInput('')
          if (composerInputRef.current) composerInputRef.current.style.height = ''
          setAttachment(null)
          setError(null)
        }

        try {
          await sendSocketMessage(createdChat._id, messageContent)
        } catch (requestError) {
          showSendError(requestError, createdChat._id)
        }
      } catch (requestError) {
        if (activeDraftKeyRef.current === draftKey) {
          showSendError(requestError, null)
        }
      } finally {
        isCreatingChatRef.current = false
        setIsLoading(pendingChatIdsRef.current.has(activeChatIdRef.current))
      }

      return
    }

    dispatch(addMessage({ chatId: activeChatId, message: userMessage, updatedAt }))
    setInput('')
    if (composerInputRef.current) composerInputRef.current.style.height = ''
    setAttachment(null)
    setError(null)

    try {
      await sendSocketMessage(activeChatId, messageContent)
    } catch (requestError) {
      showSendError(requestError, activeChatId)
    }
  }

  return (
    <main className={`vault-app${isSidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      <ChatSidebar
        chatHistory={chatHistory}
        activeChatId={activeChatId}
        isSidebarOpen={isSidebarOpen}
        isSidebarCollapsed={isSidebarCollapsed}
        isHistoryLoading={isHistoryLoading}
        onCreateNewChat={createNewChat}
        onOpenChat={openChat}
        onToggleCollapse={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
        onClose={() => setIsSidebarOpen(false)}
      />

      <section className="chat-main">
        <ChatHeader onOpenSidebar={() => setIsSidebarOpen(true)} />
        <ChatWindow
          messages={messages}
          isLoading={isLoading}
          isMessagesLoading={isMessagesLoading}
          messagesEndRef={messagesEndRef}
        />
        <ChatComposer
          input={input}
          setInput={setInput}
          onSend={sendMessage}
          isLoading={isLoading || isMessagesLoading}
          isDisabled={isAuthLoading || !userId}
          attachment={attachment}
          setAttachment={setAttachment}
          composerInputRef={composerInputRef}
        />
      </section>
      {error && (
        <ChatErrorPopup
          error={error}
          onClose={() => setError(null)}
          onLogin={() => navigate('/login')}
        />
      )}
    </main>
  )
}

export default Home
