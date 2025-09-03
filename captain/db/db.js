const mongoose = require("mongoose");

function connect() {
  mongoose
    .connect(process.env.MONGODB_URL, {
      dbName: "uberCaptainServiceDb",
    })
    .then(() => {
      console.log("Captain service connected to mongodb");
    })
    .catch((err) => {
      console.log(err);
    });
}

module.exports = { connect };
