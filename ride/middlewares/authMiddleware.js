const axios = require("axios");

module.exports.userAuth = async (req,res,next)=>{
    try{
        const token = req.cookies?.token || ( req.headers?.authorization?.startsWith("Bearer ") ?req.headers.authorization.split(" ")[1]:null);

        if(!token){
            return res.status(401).json({
                message: "Unauthorized: No token provided",
            });
        }
        const response = await axios.get(`${process.env.VITE_BASE_URL}/user/profile`,{
            headers:{
                Authorization:`Bearer ${token}`
            }
        });
        if(!response){
            return res.status(401).json({
                message: "Unauthorized: No token provided",
            });
        }

        req.user = response.data.user;
        next();
    }
    catch(error){
        res.clearCookie("token");
        return res.status(401).json({
        message: "Unauthorized: Invalid or expired token",
        });
    }
}


module.exports.captainAuth = async (req,res,next)=>{
    try{
        const token = req.cookies?.token || ( req.headers?.authorization?.startsWith("Bearer ") ?req.headers.authorization.split(" ")[1]:null);
        if(!token){
            return res.status(401).json({
                message: "Unauthorized: No token provided",
            });
        }
        const response = await axios.get(`${process.env.VITE_BASE_URL}/captain/profile`,{
            headers:{
                Authorization:`Bearer ${token}`
            }
        });

        if(!response){
            return res.status(401).json({
                message: "Unauthorized: No token provided",
            });
        }

        req.captain = response.data.captain;
        next();
    }
    catch(error){
        res.clearCookie("token");
        return res.status(401).json({
        message: "Unauthorized: Invalid or expired token",
        });
    }
}