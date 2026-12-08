const calculateRouteRisk = (params) => {
  const { time, crimeWeight, traffic, lighting, populationDensity } = params;
  
  // Logic: High risk at night, low lighting, low population density
  // time format: "22:00"
  const hour = parseInt(time.split(':')[0]);
  let timeRisk = 0;
  if (hour >= 22 || hour <= 4) timeRisk = 50;
  else if (hour >= 18) timeRisk = 30;
  else timeRisk = 10;

  const riskScore = (timeRisk * 0.4) + (crimeWeight * 0.3) + (lighting * -0.2) + (populationDensity * -0.1);
  
  // Clamp 0-100
  return Math.min(Math.max(Math.round(riskScore), 0), 100);
};

module.exports = { calculateRouteRisk };
