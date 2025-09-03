const express = require("express");
const app = require("./app");
const http = require("http");
const server = http.createServer(app);

server.listen(3002,()=>{
    console.log("Captain server is running on PORT: 3002");
});