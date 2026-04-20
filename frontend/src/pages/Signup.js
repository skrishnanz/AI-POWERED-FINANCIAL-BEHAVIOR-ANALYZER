import { useState } from "react";
import axios from "axios";

function Signup(){

const [name,setName] = useState("");
const [email,setEmail] = useState("");
const [password,setPassword] = useState("");

const handleSubmit = async (e) => {

e.preventDefault();

try{

await axios.post("http://localhost:5000/api/auth/signup",{
name,
email,
password
});

alert("User created successfully");

setName("");
setEmail("");
setPassword("");

}catch(error){

console.error(error);
alert("Failed to create user. Check backend server.");

}

}

return(
<div>

<h2>Create Account</h2>

<form onSubmit={handleSubmit}>

<input
placeholder="Name"
value={name}
onChange={(e)=>setName(e.target.value)}
/>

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

<button type="submit">Signup</button>

</form>

</div>
)

}

export default Signup;