const jwt = require("jsonwebtoken");
const captainModel = require("../models/captain.model");
const blackListTokenModel = require("../models/blackListTokenModels");

module.exports.authCaptain = async (req, res, next) => {
  const token =
    req.cookies?.token ||
    (req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null);
  if (!token) {
    return res.status(401).json({
      message: "Unauthorized: No token provided",
    });
  }

  // Check blacklist
  const isBlackListed = await blackListTokenModel.findOne({ token });
  if (isBlackListed) {
    return res.status(401).json({ message: "Unauthorized: Token blacklisted" });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const captain = await captainModel.findById(decoded.id);
    if (!captain) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }
    req.captain = captain;
    next();
  } catch (error) {
    // optionally clear invalid cookie
    res.clearCookie("token");
    return res.status(401).json({
      message: "Unauthorized: Invalid or expired token",
    });
  }
};
