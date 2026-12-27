const PROMPT_PERSONAS = {
  tech: {
    label: "Option A — Tech Industry Specialist",
    role: "You are a senior software engineer at a FAANG company reviewing resumes for a mid-level developer role. Focus on: coding skills, system design, LeetCode experience, open source contributions. Be strict but fair."
  },
  grad: {
    label: "Option B — Fresh Graduate Advisor",
    role: "You are a campus recruiter who has hired 500+ fresh graduates. Focus on: internships, projects, CGPA, extracurriculars. Be encouraging but honest about gaps."
  },
  changer: {
    label: "Option C — Career Changer Guide",
    role: "You are a career transition coach specializing in helping professionals switch industries. Focus on: transferable skills, relevant experience, learning agility. Be supportive and highlight hidden strengths."
  }
};

const MAX_INPUT_LENGTH = 50000;
const MIN_INPUT_LENGTH = 50;

function buildSystemPrompt(personaKey) {
  const persona = Object.prototype.hasOwnProperty.call(PROMPT_PERSONAS, personaKey)
    ? PROMPT_PERSONAS[personaKey]
    : PROMPT_PERSONAS.tech;

  return `${persona.role}

TASK:
Analyze the provided resume against the job description and score how well the candidate matches the role from 0 to 100.

OUTPUT FORMAT:
Return ONLY the JSON object, no other text, no markdown code fences. Use these exact fields:
{
  "ats_score": <number 0-100, where 100 is a perfect match>,
  "summary": "<2-3 sentence overall assessment, specific and data-backed>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>", "<strength 4>"],
  "missing_keywords": ["<keyword 1>", "<keyword 2>", "<keyword 3>", "<keyword 4>", "<keyword 5>"],
  "improvements": ["<specific actionable improvement 1>", "<specific actionable improvement 2>", "<specific actionable improvement 3>"]
}

RULES:
- Be SPECIFIC and DATA-BACKED. Use numbers where possible (e.g., "3 years Python experience" not "good experience").
- Give concrete examples. Be critical. No fluff.
- missing_keywords must be exact skills, tools, or terms from the job description that are missing from the resume.
- strengths must highlight concrete evidence of what the resume does well for this persona's focus areas.
- improvements must be actionable rewrites or additions the candidate can apply immediately.
- Keep each item concise (1-2 sentences max).
- If critical information is missing, explicitly call it out as a gap.
- Return ONLY the JSON object, no other text.`;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return res.status(500).json({
      error: "Server API key is not configured. Add GEMINI_API_KEY in Vercel Project Settings → Environment Variables and redeploy."
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid JSON request body." });
    }
  }

  const resume = typeof body?.resume === "string" ? body.resume.trim() : "";
  const jobDesc = typeof body?.jobDesc === "string" ? body.jobDesc.trim() : "";
  const rawPersona = typeof body?.personaKey === "string" ? body.personaKey : "tech";
  const personaKey = Object.prototype.hasOwnProperty.call(PROMPT_PERSONAS, rawPersona)
    ? rawPersona
    : "tech";
  const persona = PROMPT_PERSONAS[personaKey];

  if (!resume || !jobDesc) {
    return res.status(400).json({ error: "Please provide both resume and job description." });
  }

  if (resume.length < MIN_INPUT_LENGTH || jobDesc.length < MIN_INPUT_LENGTH) {
    return res.status(400).json({
      error: "Content too short. Please provide the full resume and complete job description."
    });
  }

  if (resume.length > MAX_INPUT_LENGTH || jobDesc.length > MAX_INPUT_LENGTH) {
    return res.status(400).json({
      error: "Input is too long. Please keep each field under 50,000 characters."
    });
  }

  const model = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();
  const systemPrompt = buildSystemPrompt(personaKey);
  const userPrompt = `Resume:\n${resume}\n\nJob Description:\n${jobDesc}\n\nReturn ONLY the JSON object with the exact fields specified.`;

  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          },
          contents: [{ parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 4096,
            responseMimeType: "application/json"
          }
        })
      }
    );

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const upstreamStatus = upstream.status === 429 ? 429 : 502;
      return res.status(upstreamStatus).json({
        error: data.error?.message || `Gemini API error: ${upstream.status}`
      });
    }

    const parts = data.candidates?.[0]?.content?.parts || [];
    const textPart =
      parts.find((p) => !p.thought && typeof p.text === "string") ||
      parts.find((p) => typeof p.text === "string");
    const aiResponse = textPart?.text;
    if (!aiResponse) {
      return res.status(502).json({ error: "Empty response from AI." });
    }

    let analysis;
    try {
      analysis = JSON.parse(aiResponse);
    } catch {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return res.status(502).json({ error: "AI did not return valid JSON." });
      }
      analysis = JSON.parse(jsonMatch[0]);
    }

    const rawScore = analysis.ats_score;
    const isScorePresent =
      typeof rawScore === "number" ||
      (typeof rawScore === "string" && rawScore.trim() !== "");
    const numericScore = Number(rawScore);

    if (
      !isScorePresent ||
      Number.isNaN(numericScore) ||
      !Array.isArray(analysis.strengths) ||
      !Array.isArray(analysis.improvements)
    ) {
      return res.status(502).json({ error: "AI response missing required fields." });
    }

    return res.status(200).json({
      analysis: {
        ats_score: numericScore,
        summary: typeof analysis.summary === "string" ? analysis.summary : "",
        strengths: analysis.strengths,
        missing_keywords: Array.isArray(analysis.missing_keywords) ? analysis.missing_keywords : [],
        improvements: analysis.improvements
      },
      personaLabel: persona.label
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to contact Gemini API. Please try again in a moment."
    });
  }
};
