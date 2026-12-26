const { Server } = require("socket.io");
const cookie = require('cookie');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose')
const userModel = require('../models/user.model')
const chatModel = require('../models/chat.model')
const aiService = require('../services/ai.service')
const messageModel = require('../models/message.model')
const { generateVector } = require('../services/embedding.service')
const { createMemory, queryMemory } = require('../services/vector.service');

function initSocketServer(httpServer) {

    // Create the Socket.IO server.
    const io = new Server(httpServer, {});

    // Check the user token before connecting using socket.io middleware.
    io.use(async (socket, next) => {
        const cookies = cookie.parseCookie(socket.handshake.headers?.cookie || " ");
        if (!cookies.token) {
            return next(new Error("Authentication error: No token Provided"))
        }
        try {
            const decoded = jwt.verify(cookies.token, process.env.JWT_SECRET)
            const user = await userModel.findById(decoded.id);
            if (!user) {
                return next(new Error("Authentication error: Invalid token"))
            }
            socket.user = user;
            return next();
        } catch {
            next(new Error("Authentication error: Invalid token"))
        }
    })

    // Handle connected users.
    io.on('connection', (socket) => {

        // Handle messages sent by the user.
        socket.on("user-message", async (data) => {
            const chatID = typeof data?.chatID === 'string' ? data.chatID : null
            if (
                !mongoose.isValidObjectId(chatID)
                || typeof data?.message !== 'string'
                || !data.message.trim()
            ) {
                socket.emit("chat-error", {
                    chatID,
                    message: "This message or conversation is invalid."
                })
                return
            }

            const chat = await chatModel.findOne({
                _id: chatID,
                user: socket.user._id
            }).select('_id').lean()
            if (!chat) {
                socket.emit("chat-error", {
                    chatID,
                    message: "This conversation is unavailable."
                })
                return
            }

            const [userMessage, userVector] = await Promise.all([

                // Save the user message in MongoDB.
                messageModel.create({
                    user: socket.user._id,
                    chat: chatID,
                    content: data.message,
                    role: "user"
                }),

                // Create a vector for the user message.
                generateVector(data.message),

            ])

            // Store the message in pinecone.
            await createMemory({
                    vectors: userVector,
                    messageId: userMessage._id,
                    metadata: {
                        chat: String(chatID),
                        user: String(socket.user._id),
                        content: userMessage.content,
                        role: 'user'
                    }
                })

            const [memory, chatHistory] = await Promise.all([
                // Find related past messages from pinecone.
                queryMemory({
                    queryVector: userVector,
                    limit: 3,
                    metadata: {
                        user: { $eq: String(socket.user._id) }
                    }
                }),

                // Get recent chat history.
                messageModel.find({
                    chat: chatID,
                    user: socket.user._id
                }).sort({ createdAt: -1 }).limit(3).lean().then(messages => messages.reverse())
            ])

            // Prepare long-term memory from pinecone.
            const ltm = [{
                role: "system",
                content: `these are some previous messages from the chat
                use them to generate response :
                ${memory.map(item => item.content).join("\n")}`
            }]

            // Prepare short-term from mongoDB.
            const stm = chatHistory.map(item => ({
                role: item.role,
                content: item.content
            }));

            // Ask the AI for a response.
            const response = await aiService.getGroqChatCompletion([...ltm, ...stm]);

             // Send the AI response to the user.
            socket.emit("ai-response", {
                content: response.choices[0].message.content,
                chatID
            });

            const [responseMessage, responseVector] = await Promise.all([
                // Save the AI response in MongoDB.
                messageModel.create({
                    user: socket.user._id,
                    chat: chatID,
                    content: response.choices[0].message.content,
                    role: "assistant"
                }),
                // Create a vector for the AI response.
                generateVector(response.choices[0].message.content)

            ])

            // Store the AI response in pinecone.
            await createMemory({
                vectors: responseVector,
                messageId: responseMessage._id,
                metadata: {
                    chat: String(chatID),
                    user: String(socket.user._id),
                    content: responseMessage.content,
                    role: "assistant"
                }
            })

           
        })

    })

}

module.exports = initSocketServer;