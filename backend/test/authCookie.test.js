const assert = require('node:assert/strict')
const test = require('node:test')
const jwt = require('jsonwebtoken')
const {
    clearAuthCookie,
    createAuthToken,
    setAuthCookie
} = require('../src/authCookie')

test('auth token expires after seven days', () => {
    const previousSecret = process.env.JWT_SECRET
    process.env.JWT_SECRET = 'unit-test-key'

    try {
        const token = createAuthToken('test-user-id')
        const payload = jwt.verify(token, process.env.JWT_SECRET)

        assert.equal(payload.id, 'test-user-id')
        assert.equal(payload.exp - payload.iat, 7 * 24 * 60 * 60)
    } finally {
        if (previousSecret === undefined) {
            delete process.env.JWT_SECRET
        } else {
            process.env.JWT_SECRET = previousSecret
        }
    }
})

test('auth cookie is HttpOnly and uses the session security settings', () => {
    let cookie
    const response = {
        cookie(...args) {
            cookie = args
        }
    }

    setAuthCookie(response, 'test-token')

    assert.equal(cookie[0], 'token')
    assert.equal(cookie[1], 'test-token')
    assert.equal(cookie[2].httpOnly, true)
    assert.equal(cookie[2].secure, process.env.NODE_ENV === 'production')
    assert.equal(cookie[2].sameSite, 'lax')
    assert.equal(cookie[2].maxAge, 7 * 24 * 60 * 60 * 1000)
})

test('logout clears the auth cookie with matching attributes', () => {
    let clearedCookie
    const response = {
        clearCookie(...args) {
            clearedCookie = args
        }
    }

    clearAuthCookie(response)

    assert.equal(clearedCookie[0], 'token')
    assert.equal(clearedCookie[1].httpOnly, true)
    assert.equal(clearedCookie[1].secure, process.env.NODE_ENV === 'production')
    assert.equal(clearedCookie[1].sameSite, 'lax')
    assert.equal(clearedCookie[1].path, '/')
    assert.equal(Object.hasOwn(clearedCookie[1], 'maxAge'), false)
})
