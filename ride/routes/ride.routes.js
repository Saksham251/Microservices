const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const rideController = require("../controllers/ride.controllers");

router.post("/create-ride",authMiddleware.userAuth,rideController.createRide);
router.put("/accept-ride",authMiddleware.captainAuth,rideController.acceptRide);

module.exports = router;