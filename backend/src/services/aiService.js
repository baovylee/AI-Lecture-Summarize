/**
 * Service that calls the Claude API (Anthropic) to analyze extracted lecture
 * content and return: a short summary, key bullet points, and 10 review questions.
 */

const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

const SYSTEM_PROMPT = `You are an AI teaching assistant that summarizes and organizes lecture content to help students review.
You ALWAYS respond in English, and you ALWAYS return ONLY a valid JSON object, with no explanatory text, markdown, or backticks outside the JSON.

Required JSON structure:
{
  "summary": "A short summary (3-5 sentences) covering the main content of the lecture",
  "bulletPoints": ["Key point 1", "Key point 2", "..."],
  "quizQuestions": [
    {
      "question": "Question text",
      "answer": "The correct answer, concise"
    }
  ]
}

Requirements:
- "bulletPoints": list the 5-10 most important key points, each short and concise.
- "quizQuestions": must contain exactly 10 review questions closely based on the lecture content, with varying difficulty, each with a correct answer.
- Do not invent information that isn't in the lecture content.
- IMPORTANT: your response must START with "{" and END with "}". No greeting, no explanation, no markdown code block (no \`\`\`json).`;

/**
 * Sends the lecture content to Claude and returns summary + bullet points + quiz.
 *
 * @param {string} lectureText - text extracted from the PDF (already truncated if needed)
 * @returns {Promise<{ summary: string, bulletPoints: string[], quizQuestions: {question: string, answer: string}[] }>}
 */
async function generateLectureAnalysis(lectureText) {
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Here is the lecture content to analyze:\n\n${lectureText}`,
      },
    ],
  });

  const textBlock = message.content?.find(
    (item) => item.type === "text"
  );

  if (!textBlock?.text) {
    console.error("Claude response:", JSON.stringify(message, null, 2));

    throw new Error(
      "Claude returned no text response."
    );
  }

  const raw = textBlock.text;

  console.log("=== RAW CLAUDE RESPONSE ===");
  console.log(raw);
  console.log("===========================");

  let parsed;
  
  try {
    parsed = JSON.parse(extractJsonObject(raw));
  } catch (err) {
    throw new Error("The AI returned data in an invalid JSON format. Please try again.");
  }

  // Validate the minimum required structure before returning it to the client
  if (
    !parsed.summary ||
    !Array.isArray(parsed.bulletPoints) ||
    !Array.isArray(parsed.quizQuestions)
  ) {
    throw new Error("The AI's result is missing required fields.");
  }

  return parsed;
}

/**
 * Extracts the raw JSON object from the model's text response.
 * Claude usually follows instructions well when asked to return only JSON,
 * but as a safety net (e.g. in case the model adds "Here is the result:" at
 * the start), this function slices from the first "{" to the last "}"
 * before parsing.
 */
function extractJsonObject(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    return text; // return as-is, letting JSON.parse throw a clear error above
  }
  return text.slice(start, end + 1);
}

function buildChatSystemPrompt(lectureText) {
  return `You are an AI teaching assistant helping a student understand a specific lecture document.
Answer the student's question using ONLY the lecture content provided below. Be clear, concise, and helpful.
If the answer isn't in the lecture content, say so honestly instead of making something up.
Respond in plain text (no JSON, no markdown headers) — a few sentences is usually enough unless the question needs a longer explanation.

--- LECTURE CONTENT ---
${lectureText}
--- END OF LECTURE CONTENT ---`;
}

/**
 * Answers a student's question about a specific lecture, using the extracted
 * text as context (sent every turn via the system prompt, so the model always
 * has the full lecture content regardless of how long the conversation gets).
 *
 * @param {string} lectureText - text extracted from the PDF (already truncated if needed)
 * @param {string} question - the student's current question
 * @param {{role: "user"|"assistant", content: string}[]} history - prior turns in this chat, oldest first
 * @returns {Promise<string>} the AI's answer
 */
async function answerQuestion(lectureText, question, history = []) {
  const messages = [
    ...history,
    {
      role: "user",
      content: question,
    },
  ];

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: buildChatSystemPrompt(lectureText),
    messages,
  });

  console.log(
    "Claude chat response:",
    JSON.stringify(message, null, 2)
  );

  const textBlock = message.content?.find(
    (item) => item.type === "text"
  );

  if (!textBlock?.text) {
    throw new Error(
      `Claude returned no text response: ${JSON.stringify(
        message.content
      )}`
    );
  }

  return textBlock.text.trim();
}

module.exports = {
  generateLectureAnalysis,
  answerQuestion,
};