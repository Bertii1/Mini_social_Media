const express = require("express");
const mysql = require("mysql");
const jwt = require("jsonwebtoken");
const path = require("path");
const bcrypt = require('bcrypt');

const app = express();
app.use(express.json());

const env = process.env
// Read DB connection from env (set by docker-compose)
const dbConfig = {
  host: env.DB_HOST,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  port: 3306,
};

const con = await mysql.createConnection(dbConfig);

function connectWithRetry() {
  con.connect(function (err) {
    if (err) {
      console.error("MySQL connect error:", err.code, err.message);
      // Retry after a short delay to allow the DB to finish starting up
      setTimeout(connectWithRetry, 2000);
      return;
    }
    console.log("MySQL connected");
  });
}

setTimeout(connectWithRetry, 2000); //delay per aspettare che il DB si sia avviato

app.use("/App", express.static(path.join(__dirname, "App")));
app.use("/media", express.static(path.join(__dirname, "media")));

app.get("/", (req, res) => {
  res.status(200).redirect("./App/login/login.html")
});

app.get("/feed", (req, res) => {
  res.redirect("./App/Home/Home.html")
});

// Utility function to generate JWT tokens
function generateToken(username) {
  return jwt.sign({ username }, env.TOKEN_SECRET, { expiresIn: "24h" });
}

app.get("/signToken", (req, res) => {
  const username = req.header("username");

  if (!username) {
    return res.status(400).json({ error: "Username header is required" });
  }

  const token = generateToken(username);
  return res.json({ key: token });
})

// Utility function to hash passwords using bcrypt with promises
async function hashPassword(password, saltRounds) {
  return new Promise((resolve, reject) => {
    bcrypt.hash(password, saltRounds, (err, hash) => {
      if (err) reject(err);
      else resolve(hash);
    });
  });
}

app.post("/signUp", async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }

    // Hash the password securely
    const hashedPassword = await hashPassword(password, parseInt(env.SALT));

    // Use parameterized query to prevent SQL injection
    const query = "INSERT INTO db.USERS (id, username, password, PFP_URL) VALUES (0, ?, ?, '')";
    const [results] = await con.promise().query(query, [username, hashedPassword]);

    console.log("User created successfully:", results.insertId);
    res.status(200).json({ success: true, message: "User created successfully" });

  } catch (err) {
    console.error("SignUp error:", err);

    // Handle duplicate username error
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: "Username already exists" });
    }

    res.status(500).json({ error: "Failed to create user" });
  }
})

app.post("/login", (req, res) => {
  res.status(501).json({ error: "not_implemented" });
});


const PORT = 3000
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
