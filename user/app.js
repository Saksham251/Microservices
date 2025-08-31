const express = require("express");
const cookieParser = require("cookie-parser");
const userRoutes = require("./routes/user.routes");
const dotenv = require("dotenv");
const {connect} = require("./db/db");

dotenv.config();
connect();

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({extended:true}));


app.use("/user",userRoutes);

module.exports = app;