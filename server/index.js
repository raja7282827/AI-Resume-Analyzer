const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { PDFParse } = require("pdf-parse");
const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();

const app = express();
app.use(cors());

const upload = multer({ storage: multer.memoryStorage() });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

function ruleBasedScore(text) {
  let score = 0;
  const lower = text.toLowerCase();

  if (lower.includes("@")) score += 10;
  if (lower.includes("github")) score += 10;
  if (lower.includes("linkedin")) score += 10;
  if (lower.includes("project")) score += 15;
  if (lower.includes("education") || lower.includes("bca")) score += 10;
  if (lower.includes("react") || lower.includes("node") || lower.includes("python")) score += 15;
  if (lower.includes("mongodb") || lower.includes("mysql")) score += 10;
  if (lower.includes("jwt") || lower.includes("api")) score += 10;
  if (/\d+%|\d+\+/.test(lower)) score += 10;

  return Math.min(score, 100);
}

app.post("/analyze", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Resume file required" });
    }

    const parser = new PDFParse({ data: req.file.buffer });
    const pdfData = await parser.getText();
    const resumeText = pdfData.text;

    const atsScore = ruleBasedScore(resumeText);

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
    });

    const prompt = `
You are an expert ATS resume reviewer and technical recruiter.

Analyze the resume accurately for fresher software developer jobs.

Return ONLY valid JSON. No markdown.

Use this exact format:
{
  "atsScore": number,
  "recruiterScore": number,
  "finalScore": number,
  "summary": "short honest review",
  "strongPoints": [],
  "weakPoints": [],
  "missingSkills": [],
  "improvements": [],
  "bestJobRoles": [],
  "shortlistChance": {
    "startup": "percentage",
    "serviceBased": "percentage",
    "productBased": "percentage"
  }
}

Important:
- Be strict and realistic.
- Do not give fake high score.
- Check projects, skills, links, achievements, keywords, formatting.
- Resume is for fresher software developer role.
- Rule based ATS score calculated by system is ${atsScore}.
- Use this score as reference but improve with recruiter judgment.

Resume Text:
${resumeText}
`;

    const result = await model.generateContent(prompt);
    let aiText = result.response.text();

    aiText = aiText.replace(/```json/g, "").replace(/```/g, "").trim();

    const analysis = JSON.parse(aiText);

    analysis.ruleBasedATSScore = atsScore;

    res.json(analysis);
  } catch (error) {
    console.log("Backend Error:", error);
    res.status(500).json({ error: "AI analysis failed. Check API key or PDF format." });
  }
});

app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});