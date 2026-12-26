const express = require('express')
const { authUser } = require('../middlewares/auth.middleware')
const {
    createChat,
    getChatMessages,
    getChats
} = require('../controller/chat.controller')
const router = express.Router()

router.get('/', authUser, getChats)
router.get('/:chatId/messages', authUser, getChatMessages)
router.post('/', authUser, createChat)

module.exports = router