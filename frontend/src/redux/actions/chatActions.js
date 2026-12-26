import { createAction } from '@reduxjs/toolkit'

export const createDraftChat = createAction('chat/createDraftChat')
export const saveChat = createAction('chat/saveChat')
export const openChat = createAction('chat/openChat')
export const addMessage = createAction('chat/addMessage')
export const loadChatHistory = createAction('chat/loadChatHistory')
export const loadChatMessages = createAction('chat/loadChatMessages')
export const clearChatHistory = createAction('chat/clearChatHistory')
