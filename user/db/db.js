const mongoose = require("mongoose");

function connect() {
  mongoose
    .connect(process.env.MONGODB_URL, {
      dbName: "uberUserServiceDb",
    })
    .then(() => {
      console.log("User service connected to mongodb");
    })
    .catch((err) => {
      console.log(err);
    });
}

module.exports = { connect };
