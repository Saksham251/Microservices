const express = require("express");
const app = require("./app");
const http = require("http");
const server = http.createServer(app);

server.listen(3001,()=>{
    console.log("User server is running on PORT: 3001");
});