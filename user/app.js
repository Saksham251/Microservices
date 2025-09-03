const express = require("express");
const cookieParser = require("cookie-parser");
const userRoutes = require("./routes/user.routes");
const dotenv = require("dotenv");
const {connect} = require("./db/db");
const rabbitMq = require("./services/rabbitmq");

dotenv.config();
connect();

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({extended:true}));
(async () => {
  try {
    await rabbitMq.connect();
    console.log("✅ RabbitMQ initialized");
  } catch (err) {
    console.error("❌ RabbitMQ init failed:", err.message);
  }
})();

app.use("/",userRoutes);

module.exports = app;