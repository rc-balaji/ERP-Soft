// lib/ai/agentRunner.js
import { SYSTEM_PROMPT, AGENT_TOOLS } from "./financeAgent";
import { executeTool } from "./toolExecutor";

const GROQ_API = "https://api.groq.com/openai/v1/chat/completions";
const MODEL    = "openai/gpt-oss-20b";

export async function runFinanceAgent(userMessage, conversationHistory = []) {
  const apiKey = process.env.NEXT_PUBLIC_GROQ_API_KEY;
  if (!apiKey) throw new Error("NEXT_PUBLIC_GROQ_API_KEY is not set in .env.local");

  const tools = AGENT_TOOLS.map(tool => ({
    type: "function",
    function: {
      name:        tool.name,
      description: tool.description,
      parameters: {
        type:       "object",
        properties: tool.parameters.properties || {},
      },
    },
  }));

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...conversationHistory,
    { role: "user", content: userMessage },
  ];

  let iterations = 0;
  const MAX_ITERATIONS = 6;

  while (iterations < MAX_ITERATIONS) {
    iterations++;

    const response = await fetch(GROQ_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model:       MODEL,
        messages,
        tools,
        tool_choice: "auto",
        temperature: 0.2,
        max_tokens:  4096,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Groq API error: ${err}`);
    }

    const data    = await response.json();
    const message = data.choices?.[0]?.message;
    if (!message) throw new Error("No response from Groq");

    messages.push(message);

    // ── Tool calls ────────────────────────────────────────
    if (message.tool_calls?.length > 0) {
      const toolResults = await Promise.all(
        message.tool_calls.map(async toolCall => {
          const name = toolCall.function.name;
          let args   = {};
          try {
            args = JSON.parse(toolCall.function.arguments || "{}");
          } catch {
            args = {};
          }

          console.log(`🔧 Tool called: ${name}`, args);

          try {
            const result = await executeTool(name, args);
            return {
              role:         "tool",
              tool_call_id: toolCall.id,
              content:      JSON.stringify(result),
            };
          } catch (err) {
            console.error(`❌ Tool error: ${name}`, err.message);
            return {
              role:         "tool",
              tool_call_id: toolCall.id,
              content:      JSON.stringify({ error: err.message }),
            };
          }
        })
      );

      messages.push(...toolResults);
      continue;
    }

    // ── Final answer ──────────────────────────────────────
    // ── Final answer — no more tool calls ────────────────
const text = message.content || "";

let parsed;
try {
  let raw = text.trim();

  // Strip markdown code fences
  if (raw.includes("```json")) {
    raw = raw.split("```json")[1].split("```")[0].trim();
  } else if (raw.includes("```")) {
    raw = raw.split("```")[1].split("```")[0].trim();
  }

  // Extract JSON object boundaries
  const jsonStart = raw.indexOf("{");
  const jsonEnd   = raw.lastIndexOf("}");

  if (jsonStart !== -1 && jsonEnd !== -1) {
    raw = raw.slice(jsonStart, jsonEnd + 1);
  }

  // ── Attempt 1: direct parse ──────────────────────────
  try {
    parsed = JSON.parse(raw);
  } catch (firstErr) {

    // ── Attempt 2: fix truncated JSON ───────────────────
    // Close any open arrays and objects
    let fixed = raw;

    // Count unclosed brackets
    let openBraces   = 0;
    let openBrackets = 0;
    let inString     = false;
    let escape       = false;

    for (const ch of fixed) {
      if (escape)        { escape = false; continue; }
      if (ch === "\\")   { escape = true;  continue; }
      if (ch === '"')    { inString = !inString; continue; }
      if (inString)      continue;
      if (ch === "{")    openBraces++;
      if (ch === "}")    openBraces--;
      if (ch === "[")    openBrackets++;
      if (ch === "]")    openBrackets--;
    }

    // If we're inside an unclosed string, close it
    if (inString) fixed += '"';

    // Close unclosed arrays
    for (let i = 0; i < openBrackets; i++) fixed += "]";

    // Close unclosed objects
    for (let i = 0; i < openBraces; i++) fixed += "}";

    try {
      parsed = JSON.parse(fixed);
    } catch (secondErr) {

      // ── Attempt 3: extract what we can ──────────────────
      // Pull out just the answer field if everything else is broken
      const answerMatch = raw.match(/"answer"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      const answer      = answerMatch
        ? answerMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"')
        : text;

      parsed = {
        answer,
        chartConfig: null,
        chartTitle:  null,
        chartType:   null,
        suggestions: [],
        severity:    "info",
        metrics:     null,
      };
    }
  }

  // Ensure required fields always exist
  if (!parsed.answer)      parsed.answer      = text || "Analysis complete.";
  if (!parsed.suggestions) parsed.suggestions = [];
  if (!parsed.severity)    parsed.severity    = "info";
  if (!parsed.metrics)     parsed.metrics     = null;
  if (!parsed.chartConfig) parsed.chartConfig = null;

} catch (err) {
  console.error("JSON parse failed:", err.message);
  console.error("Raw response:", text.slice(0, 300));

  parsed = {
    answer:      text || "Sorry, I had trouble formatting the response. Please try again.",
    chartConfig: null,
    chartTitle:  null,
    chartType:   null,
    suggestions: ["Try a more specific question", "Ask for one thing at a time"],
    severity:    "info",
    metrics:     null,
  };
}

    // Save clean history — last 10 turns only
    const historyToSave = messages
      .slice(1)
      .filter(m => m.role !== "tool")
      .slice(-10);

    return { ...parsed, conversationHistory: historyToSave };
  }

  throw new Error("Agent exceeded maximum iterations");
}