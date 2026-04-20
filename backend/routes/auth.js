const router = require("express").Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");

/* SIGNUP */

router.post("/signup", async (req, res) => {

  try {

    const { name, email, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword
    });

    await user.save();

    res.json({ message: "Account created" });

  } catch (err) {

    console.log(err);
    res.status(500).json({ error: "Signup failed" });

  }

});

/* LOGIN */

router.post("/login", async (req, res) => {

  try {

    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.json({ message: "User not found" });
    }

    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      return res.json({ message: "Incorrect password" });
    }

    res.json({
      message: "Login success",
      userId: user._id,
      name: user.name,
      email: user.email
    });

  } catch (err) {

    console.log(err);
    res.status(500).json({ error: "Login failed" });

  }

});

/* GET USER INFO */
router.get("/user/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to get user" });
  }
});

/* UPDATE USER PROFILE */
router.put("/user/:id", async (req, res) => {
  try {
    const { name, email } = req.body;
    const update = {};
    if (name) update.name = name;
    if (email) update.email = email;
    await User.findByIdAndUpdate(req.params.id, update);
    res.json({ message: "Profile updated" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

module.exports = router;
