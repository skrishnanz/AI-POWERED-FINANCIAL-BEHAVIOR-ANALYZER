import { useState } from "react";
import axios from "axios";

function Login(){

const [email,setEmail] = useState("");
const [password,setPassword] = useState("");

const handleLogin = async (e)=>{

e.preventDefault();

try{

const res = await axios.post("http://localhost:5000/api/auth/login",{
email,
password
});

/* STORE USER ID */

localStorage.setItem("userId",res.data.userId);

alert("Login successful");

}catch(err){

console.log(err);
alert("Login failed");

}

};

return(

<div>

<h2>Login</h2>

<form onSubmit={handleLogin}>

<input
placeholder="Email"
value={email}
onChange={(e)=>setEmail(e.target.value)}
/>

<input
type="password"
placeholder="Password"
value={password}
onChange={(e)=>setPassword(e.target.value)}
/>

<button type="submit">Login</button>

</form>

</div>

);

}

export default Login;