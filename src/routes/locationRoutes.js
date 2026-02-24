const fs = require("fs");
const path = require("path");
const express = require("express");
const router = express.Router();

// Path to the districts.json file
const districtsFilePath = path.join(__dirname, "../scripts/districts.json");

// Read and parse the districts.json file once at startup
let districtsData = null;
try {
  const data = fs.readFileSync(districtsFilePath, "utf8");
  districtsData = JSON.parse(data);
} catch (err) {
  console.error("Error reading districts.json:", err);
  districtsData = { states: [] };
}

// GET /api/states - Get all state names
router.get("/states", (req, res) => {
  if (!districtsData || !districtsData.states) {
    return res.status(500).json({ error: "Districts data not available" });
  }
  const states = districtsData.states.map((s) => s.state);
  res.json(states);
});

// GET /api/districts/:state - Get all districts for a given state
router.get("/districts/:state", (req, res) => {
  const stateName = req.params.state;
  if (!districtsData || !districtsData.states) {
    return res.status(500).json({ error: "Districts data not available" });
  }
  const stateObj = districtsData.states.find(
    (s) => s.state.toLowerCase() === stateName.toLowerCase()
  );
  if (!stateObj) {
    return res.status(404).json({ error: "State not found" });
  }
  res.json(stateObj.districts);
});

module.exports = router;
