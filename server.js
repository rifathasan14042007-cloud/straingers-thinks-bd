const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
app.get("/sitemap.xml", (req, res) => {
  res.sendFile(path.join(__dirname, "sitemap.xml"));
});
const server = http.createServer(app);
const io = new Server(server);
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/style.css", (req, res) => {
  res.sendFile(path.join(__dirname, "style.css"));
});

app.get("/app.js", (req, res) => {
  res.sendFile(path.join(__dirname, "app.js"));
});

const waiting = [];
const partners = new Map();
const reports = [];
const banned = new Set();

function removeFromQueue(id) {
  const i = waiting.indexOf(id);
  if (i !== -1) waiting.splice(i, 1);
}
function unpair(id, notify = true) {
  const other = partners.get(id);
  partners.delete(id);
  if (other) {
    partners.delete(other);
    if (notify && io.sockets.sockets.get(other)) {
      io.to(other).emit("partner-left");
    }
  }
  return other;
}
function findPartner(id) {
  removeFromQueue(id);
  if (partners.has(id)) return;
  while (waiting.length) {
    const candidate = waiting.shift();
    if (candidate !== id && io.sockets.sockets.has(candidate) && !partners.has(candidate)) {
      partners.set(id, candidate);
      partners.set(candidate, id);
      io.to(id).emit("matched");
      io.to(candidate).emit("matched");
      return;
    }
  }
  waiting.push(id);
  io.to(id).emit("waiting");
}
io.on("connection", socket => {
  socket.on("find-partner", () => {
    if (banned.has(socket.id)) return socket.emit("blocked");
    findPartner(socket.id);
  });
  socket.on("message", raw => {
    const other = partners.get(socket.id);
    const message = String(raw || "").trim().slice(0, 1000);
    if (!other || !message) return;
    io.to(other).emit("message", { text: message, from: "stranger" });
    socket.emit("message-sent", { text: message });
  });
  socket.on("next", () => {
    removeFromQueue(socket.id);
    unpair(socket.id);
    findPartner(socket.id);
  });
  socket.on("report", reason => {
    const other = partners.get(socket.id);
    if (other) reports.push({ reporter: socket.id, reported: other, reason: String(reason || "Other").slice(0, 100), at: new Date().toISOString() });
    socket.emit("report-received");
    unpair(socket.id);
    findPartner(socket.id);
  });
  socket.on("disconnect", () => {
    removeFromQueue(socket.id);
    unpair(socket.id);
  });
});
const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Stranger chat running on http://localhost:${port}`));
