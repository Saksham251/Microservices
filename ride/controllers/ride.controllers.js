const rideModel = require("../models/ride.model");
const {subscribeToQueue,publishToQueue} = require("../services/rabbitmq");

module.exports.createRide = async (req,res)=>{
    const {pickup,destination} = req.body;
    const newRide = await rideModel.create({
        user:req.user._id,
        pickup,
        destination
    });
    await newRide.save();
    publishToQueue("new-ride",JSON.stringify(newRide));
    return res.send(newRide);
};

module.exports.acceptRide = async (req,res)=>{
    const {rideId} = req.query;
    const ride = await rideModel.findById(rideId);
    if(!ride){
        return res.status(404).json({
            message:"Ride not found."
        });
    }
    ride.status="accepted";
    await ride.save();
    publishToQueue("ride-accepted",JSON.stringify(ride));
    return res.send(ride);
}