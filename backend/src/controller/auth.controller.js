const userModel = require('../models/user.model');
const bcrypt = require('bcryptjs')
const { createAuthToken, setAuthCookie, clearAuthCookie } = require('../authCookie')
const { OAuth2Client } = require('google-auth-library')

const googleClient = new OAuth2Client()

async function registerUser(req, res) {
    const { email, fullName: { firstName, lastName }, password } = req.body

    const isUserAlreadyExist = await userModel.findOne({ email })
    if (isUserAlreadyExist) {
        res.status(400).json({ meessage: "user already exist" })
    }
    const hashPassword = await bcrypt.hash(password,10);
    const user = await userModel.create({
        fullName: { firstName, lastName },
        email,
        password:hashPassword
    })

    const token = createAuthToken(user._id);
    setAuthCookie(res, token)
    res.status(201).json({
        message:"User Registered Succesfully",
        user:{
            email:user.email,
            _id:user._id,
            fullName:user.fullName
        }
    })
}
async function loginUser(req,res){
    const {email,password} =req.body
    const user= await userModel.findOne({email})
    if(!user){
       return res.status(400).json({message: "user invalid eamial or pasword"})
    }

    if (!user.password) {
        return res.status(400).json({ message: "This account uses Google sign-in. Continue with Google." })
    }

    const isPasswordValid = await bcrypt.compare(password,user.password);
    if(!isPasswordValid){
        return res.status(400).json({message:"Password is incorrect"})
    }

    const token = createAuthToken(user._id)
    setAuthCookie(res, token)

    res.status(200).json({
        message: "User Logged In Succesfully ",
        user:{
            email:user.email,
            _id:user._id,
            fullName:user.fullName
        }
    })
}

async function loginWithGoogle(req, res) {
    const { credential } = req.body || {}
    if (typeof credential !== 'string' || !credential) {
        return res.status(400).json({ message: "A Google credential is required" })
    }

    const clientId = process.env.GOOGLE_CLIENT_ID
    if (!clientId) {
        return res.status(500).json({ message: "Google sign-in is not configured on the server" })
    }

    let payload
    try {
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: clientId
        })
        payload = ticket.getPayload()
    } catch {
        return res.status(401).json({ message: "Google credential is invalid or expired" })
    }

    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
        return res.status(401).json({ message: "A verified Google account is required" })
    }

    const email = payload.email.toLowerCase()
    let user = await userModel.findOne({ googleId: payload.sub })
    if (!user) {
        user = await userModel.findOne({ email })
        if (user?.googleId && user.googleId !== payload.sub) {
            return res.status(409).json({ message: "This email is linked to a different Google account" })
        }

        if (!user) {
            const nameParts = (payload.name || '').trim().split(/\s+/).filter(Boolean)
            const firstName = payload.given_name || nameParts[0] || email.split('@')[0]
            const lastName = payload.family_name || nameParts.slice(1).join(' ') || 'User'
            user = await userModel.create({
                email,
                fullName: { firstName, lastName },
                googleId: payload.sub
            })
        } else {
            user.googleId = payload.sub
            await user.save()
        }
    }

    const token = createAuthToken(user._id)
    setAuthCookie(res, token)
    return res.status(200).json({
        message: "User logged in with Google successfully",
        user: {
            email: user.email,
            _id: user._id,
            fullName: user.fullName
        }
    })
}

function getCurrentUser(req, res) {
    const { _id, email, fullName } = req.user;
    res.set("Cache-Control", "no-store");
    res.status(200).json({
        user: { _id, email, fullName }
    });
}

function logoutUser(req, res) {
    clearAuthCookie(res)
    res.status(200).json({ message: "User logged out successfully" });
}

module.exports={
    registerUser,
    loginUser,
    loginWithGoogle,
    getCurrentUser,
    logoutUser
}