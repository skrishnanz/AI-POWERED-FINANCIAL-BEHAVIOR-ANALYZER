const router = require("express").Router();
const User = require("../models/User");

/* REGISTER */

router.post("/register", async(req,res)=>{

try{

const user = new User(req.body);

await user.save();

res.json({message:"User registered successfully"});

}catch(err){

console.log(err);
res.status(500).json({error:"Registration failed"});

}

});

/* LOGIN */

router.post("/login", async(req,res)=>{

try{

const user = await User.findOne({
email:req.body.email,
password:req.body.password
});

if(!user){
return res.status(401).json({message:"Invalid credentials"});
}

res.json({
message:"Login successful",
userId:user._id
});

}catch(err){

console.log(err);
res.status(500).json({error:"Login failed"});

}

});

module.exports = router;