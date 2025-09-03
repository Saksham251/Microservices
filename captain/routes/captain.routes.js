const express = require("express");
const router = express.Router();
const captainController = require("../controllers/captain.controllers");
const authMiddleware = require("../middlewares/authMiddleware");

router.post("/register",captainController.register);
router.post("/login",captainController.login);
router.get("/logout",captainController.logout);
router.get("/profile",authMiddleware.authCaptain,captainController.profile);
router.patch("/toggle-availability",authMiddleware.authCaptain,captainController.toggleAvailability);
router.get("/new-ride",authMiddleware.authCaptain,captainController.waitForNewRide);
module.exports = router;