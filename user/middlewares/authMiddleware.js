const jwt = require("jsonwebtoken");
const userModel = require("../models/user.model");
module.exports.authUser = async (req,res,next)=>{
    const token = req.cookies.token || req.headers.authorization.split(' ')[1];
    if(!token){
        return res.status(401).json({
            message:"Unauthorized: No token provided"
        });
    }
    try{
        const decoded = jwt.verify(token,process.env.JWT_SECRET);
        const user = await userModel.findById(decoded.id);
        if(!user){
            return res.status(401).json({
            message:"Unauthorized"
        });
        }
        req.user = decoded;
        next();
    }
    catch(error){
        // optionally clear invalid cookie
        res.clearCookie('token');
        return res.status(401).json({
            message: "Unauthorized: Invalid or expired token"
        });
    }
}