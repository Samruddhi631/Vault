const { registerUser, loginUser, loginWithGoogle, getCurrentUser, logoutUser } = require("../controller/auth.controller");
const { authUser } = require("../middlewares/auth.middleware");

const express = require('express');

const router = express.Router();

router.post('/register', registerUser)
router.post('/login',loginUser)
router.post('/google', loginWithGoogle)
router.get('/me', authUser, getCurrentUser)
router.post('/logout', logoutUser)

module.exports = router;