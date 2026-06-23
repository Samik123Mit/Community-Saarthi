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
    // If req.body is a string, parse it.
    let body = req.body;
    if (typeof body === 'string') {
      body = JSON.parse(body);
    }
    const { image, mimeType } = body;
    if (!image || !mimeType) {
      return res.status(400).json({ error: 'Missing image or mimeType' });
    }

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
                  text: `Analyze this image of a civic/community infrastructure issue.
Identify the issue and classify it into one of these exact types: Pothole, Water Leakage, Broken Streetlight, Garbage Dump, Road Damage, Drainage Issue, Public Safety Hazard, Encroachment, Other.
Provide a severity (High, Medium, Low), the responsible municipal department, a short summary of what is seen, a priority score between 1 and 100 based on public hazard, and a recommended action for resolution.
Return ONLY a valid JSON object matching the schema below, without any markdown formatting or code blocks:
{
  "issue_type": "string",
  "severity": "string",
  "department": "string",
  "summary": "string",
  "priority_score": number,
  "recommendation": "string"
}`
                },
                {
                  inlineData: {
                    mimeType: mimeType,
                    data: image
                  }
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

    // Try to parse clean JSON (Gemini sometimes returns markdown even with responseMimeType set)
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
