const assert = require('node:assert/strict')
const test = require('node:test')
const jwt = require('jsonwebtoken')
const { OAuth2Client } = require('google-auth-library')
const userModel = require('../src/models/user.model')
const { loginWithGoogle } = require('../src/controller/auth.controller')

function createResponse() {
    return {
        statusCode: null,
        body: null,
        cookieArgs: null,
        status(statusCode) {
            this.statusCode = statusCode
            return this
        },
        json(body) {
            this.body = body
            return this
        },
        cookie(...args) {
            this.cookieArgs = args
        }
    }
}

test('Google login rejects credentials without a verified email', async () => {
    const previousClientId = process.env.GOOGLE_CLIENT_ID
    const originalVerifyIdToken = OAuth2Client.prototype.verifyIdToken
    const originalFindOne = userModel.findOne
    process.env.GOOGLE_CLIENT_ID = 'test-client-id'
    OAuth2Client.prototype.verifyIdToken = async () => ({
        getPayload: () => ({
            sub: 'google-user-id',
            email: 'person@example.com',
            email_verified: false
        })
    })
    userModel.findOne = async () => {
        throw new Error('Unverified Google users must not reach account lookup')
    }

    try {
        const response = createResponse()
        await loginWithGoogle({ body: { credential: 'test-credential' } }, response)

        assert.equal(response.statusCode, 401)
        assert.equal(response.body.message, 'A verified Google account is required')
        assert.equal(response.cookieArgs, null)
    } finally {
        OAuth2Client.prototype.verifyIdToken = originalVerifyIdToken
        userModel.findOne = originalFindOne
        if (previousClientId === undefined) {
            delete process.env.GOOGLE_CLIENT_ID
        } else {
            process.env.GOOGLE_CLIENT_ID = previousClientId
        }
    }
})

test('Google login creates a verified account and sets the Vault session cookie', async () => {
    const previousClientId = process.env.GOOGLE_CLIENT_ID
    const previousJwtSecret = process.env.JWT_SECRET
    const originalVerifyIdToken = OAuth2Client.prototype.verifyIdToken
    const originalFindOne = userModel.findOne
    const originalCreate = userModel.create
    process.env.GOOGLE_CLIENT_ID = 'test-client-id'
    process.env.JWT_SECRET = 'test-jwt-secret'
    OAuth2Client.prototype.verifyIdToken = async ({ audience }) => {
        assert.equal(audience, 'test-client-id')
        return {
            getPayload: () => ({
                sub: 'google-user-id',
                email: 'person@example.com',
                email_verified: true,
                given_name: 'Test',
                family_name: 'Person'
            })
        }
    }
    userModel.findOne = async () => null
    userModel.create = async (user) => ({ ...user, _id: 'vault-user-id' })

    try {
        const response = createResponse()
        await loginWithGoogle({ body: { credential: 'test-credential' } }, response)

        assert.equal(response.statusCode, 200)
        assert.equal(response.body.user._id, 'vault-user-id')
        assert.equal(response.body.user.email, 'person@example.com')
        assert.equal(response.cookieArgs[0], 'token')
        assert.equal(response.cookieArgs[2].httpOnly, true)
        assert.equal(jwt.verify(response.cookieArgs[1], process.env.JWT_SECRET).id, 'vault-user-id')
    } finally {
        OAuth2Client.prototype.verifyIdToken = originalVerifyIdToken
        userModel.findOne = originalFindOne
        userModel.create = originalCreate
        if (previousClientId === undefined) {
            delete process.env.GOOGLE_CLIENT_ID
        } else {
            process.env.GOOGLE_CLIENT_ID = previousClientId
        }
        if (previousJwtSecret === undefined) {
            delete process.env.JWT_SECRET
        } else {
            process.env.JWT_SECRET = previousJwtSecret
        }
    }
})
