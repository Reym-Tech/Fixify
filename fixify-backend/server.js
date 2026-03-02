const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("./models/User");

dotenv.config();
connectDB();

const app = express();
app.use(cors());
app.use(express.json());

// attach routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/files", require("./routes/fileRoutes"));
app.use("/api/handymen", require("./routes/handymanRoutes"));
app.use("/api/bookings", require("./routes/bookingRoutes"));

app.get("/", (req, res) => {
  res.send("Fixify API Running...");
});

const PORT = process.env.PORT || 5000;

// create HTTP server and attach socket.io for realtime notifications
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_ORIGIN || "*",
    methods: ["GET", "POST"],
  },
});

// make io available in request handlers
app.set("io", io);

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("register", async (data) => {
    try {
      const token = data && data.token ? data.token : null;
      if (!token) return;
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded || decoded.role !== "handyman") return;
      // fetch user to get job
      const user = await User.findById(decoded.id).select("job");
      if (user && user.job) {
        const room = `job-${user.job}`;
        socket.join(room);
        console.log(`Socket ${socket.id} joined room ${room}`);
      }
    } catch (err) {
      console.log("Socket register error:", err.message || err);
    }
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
