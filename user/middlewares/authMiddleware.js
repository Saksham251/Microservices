const jwt = require("jsonwebtoken");
const userModel = require("../models/user.model");
const blackListTokenModel = require("../models/blackListTokenModels");

module.exports.authUser = async (req, res, next) => {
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
    const user = await userModel.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }
    req.user = user;
    next();
  } catch (error) {
    // optionally clear invalid cookie
    res.clearCookie("token");
    return res.status(401).json({
      message: "Unauthorized: Invalid or expired token",
    });
  }
};
