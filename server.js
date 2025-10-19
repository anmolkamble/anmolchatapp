// server.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Serve files from this folder
app.use(express.static(__dirname));

// When someone opens "/", send login page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// When someone opens "/chat.html", send chat page
app.get("/chat.html", (req, res) => {
  res.sendFile(path.join(__dirname, "chat.html"));
});

let onlineUsers = {};

io.on("connection", (socket) => {
  console.log("✅ Client connected:", socket.id);

  socket.on("join", (user) => {
    if (!user || !user.username) {
      socket.emit("joinError", { message: "Invalid user data" });
      return;
    }

    socket.user = user;
    onlineUsers[socket.id] = user.username;

    socket.emit("joinSuccess", {
      username: user.username,
      onlineUsers: Object.values(onlineUsers),
      onlineCount: Object.keys(onlineUsers).length,
    });

    socket.broadcast.emit("userJoined", {
      username: user.username,
      onlineUsers: Object.values(onlineUsers),
      onlineCount: Object.keys(onlineUsers).length,
    });
  });

  socket.on("message", (text) => {
    if (!socket.user) return;
    const msg = {
      from: socket.user.username,
      text,
      time: Date.now(),
    };
    io.emit("message", msg);
  });

  socket.on("disconnect", () => {
    if (socket.user) {
      const left = socket.user.username;
      delete onlineUsers[socket.id];
      io.emit("userLeft", {
        username: left,
        onlineUsers: Object.values(onlineUsers),
        onlineCount: Object.keys(onlineUsers).length,
      });
      console.log(`${left} left`);
    }
  });
});

server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
