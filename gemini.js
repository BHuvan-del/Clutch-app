const GEMINI_API_KEY = "YOUR_GEMINI_KEY_HERE";

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
  
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ 
        role: "user",
        parts: [{ text: prompt }] 
      }],
      generationConfig: { 
        temperature: 0.7, 
        maxOutputTokens: 8192
      }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("Gemini API error:", data);
    throw new Error(data.error?.message || "API call failed");
  }

  return data.candidates[0].content.parts[0].text;
}

async function getRiskAndPlan(taskDescription, deadline) {
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const hoursRemaining = Math.round((deadlineDate - now) / (1000 * 60 * 60));

  const calendarContext = (typeof getCalendarContext === 'function')
    ? getCalendarContext()
    : "Calendar not connected.";

  const prompt = `You are CLUTCH, an AI productivity agent. Respond ONLY with raw JSON, no markdown, no backticks.

TASK: "${taskDescription}"
HOURS REMAINING: ${hoursRemaining}
CURRENT TIME: ${now.toLocaleString()}
CALENDAR (next 48 hours):
${calendarContext}

JSON structure:
{
  "riskScore": <0-100>,
  "riskLevel": "<low|medium|high|critical>",
  "riskReasons": ["<reason 1>","<reason 2>","<reason 3>"],
  "estimatedHours": <number>,
  "reversePlan": [
    {"day": "<today|tomorrow|Day 3>","action": "<specific task>","duration": "<X hours>","checkpoint": "<what done looks like>"}
  ],
  "taskType": "<essay|code|email|presentation|study|other>",
  "startAdvice": "<one sentence>"
}

Rules: under 24hrs = min score 75, under 6hrs = min score 90. Factor in calendar events when scoring risk. Be realistic.`;

  const raw = await callGemini(prompt);
  const cleaned = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}

async function getStarterDraft(taskDescription, taskType) {
  const prompt = `You are CLUTCH. Generate a ready-to-use starter for this task.

TASK: "${taskDescription}"
TASK TYPE: "${taskType}"

Rules:
- essay/report: title + intro paragraph + 5 section outline
- email: complete ready-to-send draft
- code: skeleton with function names and comments
- presentation: 5 slide titles with 3 bullets each
- study: structured plan with topics and time blocks
- other: step-by-step action breakdown

Be specific. No explanation. Output only the draft.`;

  return await callGemini(prompt);
}