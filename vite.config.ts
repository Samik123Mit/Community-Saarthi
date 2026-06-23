import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiKey = env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

  return {
    plugins: [
      react(),
      {
        name: 'local-api-middleware',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url && req.url.startsWith('/api/analyze') && req.method === 'POST') {
              let bodyStr = '';
              req.on('data', chunk => { bodyStr += chunk; });
              req.on('end', async () => {
                try {
                  if (!apiKey) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Gemini API key is not configured. Please add GEMINI_API_KEY to your environment variables.' }));
                    return;
                  }
                  const body = JSON.parse(bodyStr);
                  const { image, mimeType } = body;
                  if (!image || !mimeType) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing image or mimeType' }));
                    return;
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
                    res.writeHead(response.status, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: `Gemini API error: ${errText}` }));
                    return;
                  }

                  const data = (await response.json()) as any;
                  const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
                  if (!resultText) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Invalid response format from Gemini' }));
                    return;
                  }

                  let parsed;
                  try {
                    const cleanJson = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
                    parsed = JSON.parse(cleanJson);
                  } catch (e) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Failed to parse Gemini response as JSON', raw: resultText }));
                    return;
                  }

                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify(parsed));
                } catch (err: any) {
                  res.writeHead(500, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ error: err.message }));
                }
              });
            } else if (req.url && req.url.startsWith('/api/insights') && req.method === 'POST') {
              let bodyStr = '';
              req.on('data', chunk => { bodyStr += chunk; });
              req.on('end', async () => {
                try {
                  if (!apiKey) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Gemini API key is not configured. Please add GEMINI_API_KEY to your environment variables.' }));
                    return;
                  }
                  const body = JSON.parse(bodyStr);
                  const { issues } = body;
                  if (!issues || !Array.isArray(issues)) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing or invalid issues array' }));
                    return;
                  }

                  const issuesSummary = issues.map((i: any) => `- Category: ${i.cause}, Location: ${i.corridor}, Status: ${i.status}, Priority: ${i.priority}, Description: ${i.description}`).join('\n');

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
                    res.writeHead(response.status, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: `Gemini API error: ${errText}` }));
                    return;
                  }

                  const data = (await response.json()) as any;
                  const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
                  if (!resultText) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Invalid response format from Gemini' }));
                    return;
                  }

                  let parsed;
                  try {
                    const cleanJson = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
                    parsed = JSON.parse(cleanJson);
                  } catch (e) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Failed to parse Gemini response as JSON', raw: resultText }));
                    return;
                  }

                  res.writeHead(200, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify(parsed));
                } catch (err: any) {
                  res.writeHead(500, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ error: err.message }));
                }
              });
            } else {
              next();
            }
          });
        }
      }
    ]
  };
});
