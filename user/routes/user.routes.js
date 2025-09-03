const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controllers");
const authMiddleware = require("../middlewares/authMiddleware");

router.post("/register",userController.register);
router.post("/login",userController.login);
router.get("/logout",userController.logout);
router.get("/profile",authMiddleware.authUser,userController.profile);
router.get("/accepted-ride",authMiddleware.authUser,userController.acceptedRide);
module.exports = router;