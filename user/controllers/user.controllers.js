const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const {subscribeToQueue} = require("../services/rabbitmq");

const EventEmitter = require('events');
const rideEventEmitter = new EventEmitter();

const userModel = require("../models/user.model");
const blackListTokenModel = require("../models/blackListTokenModels");

module.exports.register = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }
  try {
    const user = await userModel.findOne({ email });
    if (user) {
      return res
        .status(400)
        .json({ message: "User already exists with this email id." });
    }
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    const newUser = await userModel.create({
      name,
      email,
      password: hashedPassword,
    });
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined");
    }

    const { password: _, ...userWithoutPassword } = newUser.toObject();
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });
    // res.setHeader("Authorization", `Bearer ${token}`);
    res.cookie("token", token);
    return res.status(201).json({
      user: userWithoutPassword,
      token,
    });
  } catch (error) {
    console.error("Register error:", error.message);
    return res.status(500).json({
      message: "Error in registering the user",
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
    const user = await userModel.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ message: "User does not exists with this email id." });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined");
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const { password: _, ...userWithoutPassword } = user.toObject();
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });
    // res.setHeader("Authorization", `Bearer ${token}`);
    res.cookie("token", token);
    return res.status(200).json({
      user: userWithoutPassword,
      token,
    });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({
      message: "Error while signing the user",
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
    return res.send("User loggedout successfully");
  } catch (error) {
    console.error("Logout error:", error.message);
    return res.status(500).json({
      message: "Error in logout the user",
      error: error.message,
    });
  }
};

module.exports.profile = async (req, res) => {
  try {
    const { password:_, ...userWithoutPassword } = req.user.toObject();
    return res.status(200).json({ user: userWithoutPassword });
  } 
  catch (error) {
    console.error("Profile Error:", error.message);
    return res.status(500).json({
      message: "Error in profile of the user",
      error: error.message,
    });
  }
};

module.exports.acceptedRide = async (req,res)=>{
  // Long polling: wait for 'ride-accepted' event
  rideEventEmitter.once('ride-accepted', (data) => {
    res.send(data);
  });

  // Set timeout for long polling (e.g., 30 seconds)
  req.setTimeout(30000, () => {
    if (!res.headersSent) {
      res.status(204).send(); // No Content
    }
  });
};

subscribeToQueue("ride-accepted",async (msg)=>{
  rideEventEmitter.emit('ride-accepted',msg);
});