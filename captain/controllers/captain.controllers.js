const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const captainModel = require("../models/captain.model");
const blackListTokenModel = require("../models/blackListTokenModels");
const {subscribeToQueue, publishToQueue} = require("../services/rabbitmq");
const pendingRequests = [];

module.exports.register = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }
  try {
    const captain = await captainModel.findOne({ email });
    if (captain) {
      return res
        .status(400)
        .json({ message: "Captain already exists with this email id." });
    }
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    const newCaptain = await captainModel.create({
      name,
      email,
      password: hashedPassword,
    });
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined");
    }

    const { password: _, ...captainWithoutPassword } = newCaptain.toObject();
    const token = jwt.sign({ id: newCaptain._id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });
    // res.setHeader("Authorization", `Bearer ${token}`);
    res.cookie("token", token);
    return res.status(201).json({
      captain: captainWithoutPassword,
      token,
    });
  } catch (error) {
    console.error("Register error:", error.message);
    return res.status(500).json({
      message: "Error in registering the captain",
      error: error.message,
    });
  }
};

module.exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }
  try {
    const captain = await captainModel.findOne({ email });
    if (!captain) {
      return res
        .status(404)
        .json({ message: "Captain does not exists with this email id." });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined");
    }
    const isMatch = await bcrypt.compare(password, captain.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const { password: _, ...captainWithoutPassword } = captain.toObject();
    const token = jwt.sign({ id: captain._id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });
    // res.setHeader("Authorization", `Bearer ${token}`);
    res.cookie("token", token);
    return res.status(200).json({
      captain: captainWithoutPassword,
      token,
    });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({
      message: "Error while signing the captain",
      error: error.message,
    });
  }
};

module.exports.logout = async (req, res) => {
  try {
    const tokenFromCookie = req.cookies?.token;
    const authHeader = req.headers["Authorization"];
    const tokenFromHeaders =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;
    const token = tokenFromCookie || tokenFromHeaders;
    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }
    await blackListTokenModel.create({ token });
    res.clearCookie("token");
    return res.send("Captain loggedout successfully");
  } catch (error) {
    console.error("Logout error:", error.message);
    return res.status(500).json({
      message: "Error in logout the captain",
      error: error.message,
    });
  }
};

module.exports.profile = async (req, res) => {
  try {
    const { password:_, ...captainWithoutPassword } = req.captain.toObject();
    return res.status(200).json({ captain: captainWithoutPassword });
  } 
  catch (error) {
    console.error("Profile Error:", error.message);
    return res.status(500).json({
      message: "Error in profile of the captain",
      error: error.message,
    });
  }
};

module.exports.toggleAvailability = async (req,res)=>{
  try{
    const captain = await captainModel.findById(req.captain._id);
    if (!captain) {
      return res.status(404).json({ message: "Captain not found" });
    }
    captain.isAvailable = !captain.isAvailable;
    await captain.save();
    const { password:_, ...captainWithoutPassword } = captain.toObject();
    return res.status(200).json({
      captain:captainWithoutPassword
    });
  }
  catch(error){
    return res.status(500).json({
      message: "Error in toggle availability of the captain",
      error: error.message,
    });
  }
};

module.exports.waitForNewRide = async (req,res)=>{
   // Set timeout for long polling (e.g., 30 seconds)
    req.setTimeout(30000, () => {
      res.status(204).send(); // No Content
    });
    // Add the response object to the pendingRequests array
    pendingRequests.push(res);
}
subscribeToQueue("new-ride", (data) => {
  console.log("📥 Received new ride:", data);

  // Send the new ride data to all pending requests
  pendingRequests.forEach(res => {
    res.json(data);
  });
  // Clear the pending requests
  pendingRequests.length = 0;
});
