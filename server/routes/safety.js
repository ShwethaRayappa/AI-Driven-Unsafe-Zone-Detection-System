const express = require('express');
const router = express.Router();
const { calculateRouteRisk } = require('../services/safetyEngine');

router.post('/find-route', async (req, res) => {
  const { start, destination, time } = req.body;

  // Mocking two routes: Shortest and Safest
  const shortest = {
    distance: "5.2 km",
    duration: "12 mins",
    riskScore: calculateRouteRisk({ time, crimeWeight: 80, traffic: 40, lighting: 30, populationDensity: 20 }),
    recommendation: "Shortest path has elevated risk due to poor lighting and low activity."
  };

  const safest = {
    distance: "7.1 km",
    duration: "18 mins",
    riskScore: calculateRouteRisk({ time, crimeWeight: 20, traffic: 60, lighting: 90, populationDensity: 80 }),
    recommendation: "Safest path prioritizes well-lit main roads and higher population activity."
  };

  res.json({ shortest, safest });
});

router.post('/legal-chat', async (req, res) => {
  const { message } = req.body;
  
  // Rule-based dummy responses for common women safety laws
  const msg = message.toLowerCase();
  let response = "I am your SheSecure Legal Assistant. I can help you understand laws related to women's safety.";

  if (msg.includes("stalking")) {
    response = "Stalking is a punishable offense under Section 354D of the Indian Penal Code (IPC). It includes following a woman, contacting her despite clear indication of disinterest, or monitoring her use of internet/electronic communication.";
  } else if (msg.includes("emergency") || msg.includes("procedure")) {
    response = "In case of emergency, you can call 112 (National Emergency Number) or 1091 (Women Helpline). You have the right to file a Zero FIR at any police station, regardless of where the incident occurred.";
  } else if (msg.includes("harassment")) {
    response = "Sexual harassment is covered under IPC Section 354A. It includes physical contact, unwelcome sexual remarks, or showing pornography against a woman's will.";
  } else {
    response = "Based on your query, I recommend checking IPC Section 354 for general protection against outraging modesty, or contacting a legal professional for specific advice.";
  }

  res.json({ response });
});

module.exports = router;
