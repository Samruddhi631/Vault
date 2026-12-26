import { createReducer } from '@reduxjs/toolkit'
import {
  addMessage,
  clearChatHistory,
  createDraftChat,
  loadChatHistory,
  loadChatMessages,
  openChat,
  saveChat,
} from '../actions/chatActions'

const initialState = {
  chatHistory: [],
  activeChatId: null,
}

function getLastActivity(chat) {
  const timestamp = new Date(chat.lastActivity ?? chat.updatedAt ?? chat.createdAt).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

const chatReducer = createReducer(initialState, (builder) => {
  builder
    .addCase(loadChatHistory, (state, action) => {
      const { chats, existingChatIds } = action.payload
      const currentChats = new Map(
        state.chatHistory
          .filter((chat) => chat.id !== null)
          .map((chat) => [chat.id, chat]),
      )
      const fetchedChatsById = new Map()
      chats.forEach((chat) => {
        const currentChat = currentChats.get(chat.id)
        fetchedChatsById.set(chat.id, {
          ...currentChat,
          ...chat,
          messages: currentChat?.messages ?? chat.messages ?? [],
        })
      })
      const receivedIds = new Set(fetchedChatsById.keys())
      const chatsAtRequestStart = new Set(existingChatIds)
      // Keep locally created chats that arrived while this history request was in flight.
      const localChatsById = new Map(
        state.chatHistory
          .filter((chat) => (
            chat.id !== null
            && !chatsAtRequestStart.has(chat.id)
            && !receivedIds.has(chat.id)
          ))
          .map((chat) => [chat.id, chat]),
      )
      const drafts = state.chatHistory.filter((chat) => chat.id === null)
      const savedChats = [...fetchedChatsById.values(), ...localChatsById.values()]
        .sort((first, second) => getLastActivity(second) - getLastActivity(first))

      state.chatHistory = [...drafts, ...savedChats]
      if (!state.chatHistory.some((chat) => chat.id === state.activeChatId)) {
        state.activeChatId = null
      }
    })
    .addCase(createDraftChat, (state, action) => {
      state.chatHistory = state.chatHistory.filter((chat) => chat.id !== null)
      state.chatHistory.unshift(action.payload)
      state.activeChatId = null
    })
    .addCase(loadChatMessages, (state, action) => {
      const { chatId, messages } = action.payload
      const chat = state.chatHistory.find((item) => item.id === chatId)
      if (!chat) return

      const loadedCounts = new Map()
      messages.forEach((message) => {
        const key = `${message.role}\u0000${message.content}`
        loadedCounts.set(key, (loadedCounts.get(key) ?? 0) + 1)
      })

      const localCounts = new Map()
      const unpersistedMessages = chat.messages.filter((message) => {
        const key = `${message.role}\u0000${message.content}`
        const count = (localCounts.get(key) ?? 0) + 1
        localCounts.set(key, count)
        return count > (loadedCounts.get(key) ?? 0)
      })

      chat.messages = [...messages, ...unpersistedMessages].sort((first, second) => (
        new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime()
      ))
    })
    .addCase(saveChat, (state, action) => {
      const { chat, draftKey } = action.payload
      const draftIndex = state.chatHistory.findIndex(
        (item) => item.id === null && item.draftKey === draftKey,
      )
      const existingIndex = state.chatHistory.findIndex((item) => item.id === chat.id)

      if (draftIndex === -1) {
        if (existingIndex === -1) {
          state.chatHistory.unshift(chat)
        } else {
          const existingChat = state.chatHistory[existingIndex]
          state.chatHistory[existingIndex] = {
            ...existingChat,
            ...chat,
            messages: chat.messages?.length ? chat.messages : existingChat.messages ?? [],
          }
        }
        return
      }

      if (existingIndex === -1 || existingIndex === draftIndex) {
        state.chatHistory[draftIndex] = chat
      } else {
        const existingChat = state.chatHistory[existingIndex]
        state.chatHistory[existingIndex] = {
          ...existingChat,
          ...chat,
          messages: chat.messages?.length ? chat.messages : existingChat.messages ?? [],
        }
        state.chatHistory.splice(draftIndex, 1)
      }
      if (state.activeChatId === null && draftIndex !== -1) {
        state.activeChatId = chat.id
      }
    })
    .addCase(openChat, (state, action) => {
      if (state.chatHistory.some((chat) => chat.id === action.payload)) {
        state.activeChatId = action.payload
      }
    })
    .addCase(addMessage, (state, action) => {
      const { chatId, message, title, updatedAt } = action.payload
      const chat = state.chatHistory.find((item) => item.id === chatId)
      if (!chat) return

      if (chat.messages.length === 0 && title) chat.title = title
      chat.messages.push(message)
      chat.updatedAt = updatedAt
      chat.lastActivity = updatedAt
    })
    .addCase(clearChatHistory, () => initialState)
})

export default chatReducer
