require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const expect = require("chai");
const socket = require("socket.io");
const cors = require("cors");
const helmet = require("helmet");

const fccTestingRoutes = require("./routes/fcctesting.js");
const runner = require("./test-runner.js");

const app = express();

app.use("/public", express.static(process.cwd() + "/public"));
app.use("/assets", express.static(process.cwd() + "/assets"));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

//For FCC testing purposes and enables user to connect from outside the hosting platform
app.use(cors({ origin: "*" }));

app.use(
  helmet({
    noSniff: true,
    xssFilter: true,
    noCache: true,
    hidePoweredBy: {
      setTo: "PHP 7.4.3",
    },
  }),
);

// Index page (static HTML)
app.route("/").get(function (req, res) {
  res.sendFile(process.cwd() + "/views/index.html");
});

//For FCC testing purposes
fccTestingRoutes(app);

// 404 Not Found Middleware
app.use(function (req, res, next) {
  res.status(404).type("text").send("Not Found");
});

const portNum = process.env.PORT || 3000;

// Set up server and tests
const server = app.listen(portNum, "0.0.0.0", () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV === "test") {
    console.log("Running Tests...");
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log("Tests are not valid:");
        console.error(error);
      }
    }, 1500);
  }
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${portNum} is already in use. Retrying in 2 seconds...`);
    setTimeout(() => {
      server.close();
      server.listen(portNum, "0.0.0.0");
    }, 2000);
  } else {
    console.error("Server error:", err);
    throw err;
  }
});

const io = socket(server);

io.on("connection", (client) => {
  console.log("A user connected: " + client.id);

  client.on("disconnect", () => {
    console.log("User disconnected: " + client.id);
  });
});

module.exports = app; // For testing
