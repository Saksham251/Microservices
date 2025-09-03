const mongoose = require("mongoose");

function connect(){
    mongoose.connect(process.env.MONGODB_URL,
    {dbName: "uberRideServiceDb"})
    .then(()=>{
        console.log("Ride server connected to MongoDB");
    })
    .catch((error)=>{
        console.log(error);
    });
}

module.exports = {connect};
