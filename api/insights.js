export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Gemini API key not configured on server' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      body = JSON.parse(body);
    }
    const { issues } = body;
    if (!issues || !Array.isArray(issues)) {
      return res.status(400).json({ error: 'Missing or invalid issues array' });
    }

    const issuesSummary = issues.map(i => `- Category: ${i.cause}, Location: ${i.corridor}, Status: ${i.status}, Priority: ${i.priority}, Description: ${i.description}`).join('\n');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Below is a list of current civic issues reported by citizens in the community:
${issuesSummary}

Analyze these issues and generate exactly 3 predictive or analytical "Community Insights".
Each insight should be a single clear sentence. For example:
- "Area A has experienced a 40% increase in pothole reports this week."
- "Garbage complaints are heavily concentrated near Ward 7 (Silk Board)."
- "Road damage incidents are likely to increase near Bellary Road after the forecasted rainfall."

Return ONLY a valid JSON object matching the schema below:
{
  "insights": ["string", "string", "string"]
}`
                }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json'
          }
        })
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: `Gemini API error: ${errText}` });
    }

    const data = await response.json();
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!resultText) {
      return res.status(500).json({ error: 'Invalid response format from Gemini' });
    }

    let parsed;
    try {
      const cleanJson = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleanJson);
    } catch (e) {
      return res.status(500).json({ error: 'Failed to parse Gemini response as JSON', raw: resultText });
    }

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
