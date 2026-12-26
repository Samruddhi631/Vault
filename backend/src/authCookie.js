const jwt = require('jsonwebtoken')

// Keep the browser cookie and signed token lifetimes aligned.
const SESSION_LIFETIME_SECONDS = 7 * 24 * 60 * 60
const authCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_LIFETIME_SECONDS * 1000
}

function createAuthToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: SESSION_LIFETIME_SECONDS
    })
}

function setAuthCookie(res, token) {
    res.cookie('token', token, authCookieOptions)
}

function clearAuthCookie(res) {
    const { maxAge, ...clearOptions } = authCookieOptions
    res.clearCookie('token', clearOptions)
}

module.exports = {
    createAuthToken,
    setAuthCookie,
    clearAuthCookie
}
