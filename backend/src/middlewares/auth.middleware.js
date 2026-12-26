const userModel = require("../models/user.model");
const jwt = require('jsonwebtoken');
const { clearAuthCookie } = require('../authCookie')

async function authUser(req,res,next){
    const token = req.cookies?.token;

    if(!token){
       return res.status(401).json({message:"unauthorized user"})
    }
    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
        clearAuthCookie(res)
        return res.status(401).json({message:"Unauthorized"})
    }

    const user = await userModel.findById(decoded.id)
    if (!user) {
        clearAuthCookie(res)
        return res.status(401).json({message:"Unauthorized"})
    }

    req.user=user
    next()
}

module.exports = { authUser}