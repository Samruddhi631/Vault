const { Pinecone } = require('@pinecone-database/pinecone');

const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });


const cohortChatGptIndex = pc.index({ name: "chatgpt-index" });

async function createMemory({ vectors, messageId, metadata }) {
    return cohortChatGptIndex.documents.upsert({
        documents: [{
            _id: String(messageId),
            text_chunk: vectors,
            ...metadata
        }]
    });
}

async function queryMemory({ queryVector, limit = 5, metadata }) {
    const data = await cohortChatGptIndex.documents.search({
        scoreBy: [{
            type: 'dense_vector',
            fields: ['text_chunk'],
            values: queryVector
        }],
        topK: limit,
        ...(metadata ? { filter: metadata } : {}),
        includeFields: ['content', 'chat', 'user', 'role']
    });

    return data.matches;
}

module.exports = { createMemory, queryMemory }