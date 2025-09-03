const express = require("express");
const dotenv = require("dotenv");
const cookieParser = require("cookie-parser");
const rideRoutes = require("./routes/ride.routes");
const { connect } = require("./db/db");
const rabbitMq = require("./services/rabbitmq");

dotenv.config(); // must be first
const app = express();

// Middlewares
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// DB Connect
connect();

// RabbitMQ init
(async () => {
  try {
    await rabbitMq.connect();
    console.log("✅ RabbitMQ initialized");
  } catch (err) {
    console.error("❌ RabbitMQ init failed:", err);
  }
})();

// Routes
app.use("/", rideRoutes);

module.exports = app;
