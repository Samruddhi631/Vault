const userModel = require('../models/user.model');
const bcrypt = require('bcryptjs')
const { createAuthToken, setAuthCookie, clearAuthCookie } = require('../authCookie')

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
    getCurrentUser,
    logoutUser
}