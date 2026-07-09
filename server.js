const http = require("http");
const fs = require("fs");
const path = require("path");

const PUBLIC_DIR = __dirname;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

loadEnvFile();

const PORT = Number(process.env.PORT) || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".png": "image/png",
    ".mp4": "video/mp4",
    ".ico": "image/x-icon"
};

function sendJson(res, statusCode, payload) {
    res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(payload));
}

function loadEnvFile() {
    const envPath = path.join(__dirname, ".env");
    if (!fs.existsSync(envPath)) return;

    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;

        const separator = trimmed.indexOf("=");
        if (separator === -1) continue;

        const key = trimmed.slice(0, separator).trim();
        const value = trimmed.slice(separator + 1).trim().replace(/^['"]|['"]$/g, "");
        if (key && !process.env[key]) process.env[key] = value;
    }
}

function readJson(req) {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", chunk => {
            body += chunk;
            if (body.length > 20_000) {
                reject(new Error("Request body is too large."));
                req.destroy();
            }
        });

        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch {
                reject(new Error("Invalid JSON body."));
            }
        });

        req.on("error", reject);
    });
}

async function callGroq(payload) {
    if (!GROQ_API_KEY) {
        const err = new Error("Missing GROQ_API_KEY environment variable.");
        err.statusCode = 500;
        throw err;
    }

    const response = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const err = new Error(data.error?.message || "Groq request failed.");
        err.statusCode = response.status;
        throw err;
    }

    return data;
}

function extractJson(text) {
    const raw = String(text || "")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

    const objectStart = raw.indexOf("{");
    const objectEnd = raw.lastIndexOf("}");
    const arrayStart = raw.indexOf("[");
    const arrayEnd = raw.lastIndexOf("]");

    if (objectStart !== -1 && objectEnd !== -1 && (arrayStart === -1 || objectStart < arrayStart)) {
        return JSON.parse(raw.substring(objectStart, objectEnd + 1));
    }

    if (arrayStart !== -1 && arrayEnd !== -1) {
        return JSON.parse(raw.substring(arrayStart, arrayEnd + 1));
    }

    throw new Error("No JSON found in model response.");
}

function pickJsonArray(parsed, key) {
    const value = Array.isArray(parsed) ? parsed : parsed?.[key];
    if (!Array.isArray(value)) {
        throw new Error(`Model response did not include a valid ${key} array.`);
    }

    return value;
}

async function callGroqForJson(payload, key) {
    const jsonPayload = {
        ...payload,
        response_format: { type: "json_object" }
    };

    let data = await callGroq(jsonPayload);
    const content = data.choices?.[0]?.message?.content || "";

    try {
        return pickJsonArray(extractJson(content), key);
    } catch (parseErr) {
        data = await callGroq({
            model: payload.model,
            temperature: 0,
            response_format: { type: "json_object" },
            messages: [
                {
                    role: "system",
                    content: `Return only valid JSON in this exact shape: {"${key}":[...]}. Do not include markdown.`
                },
                {
                    role: "user",
                    content: `Fix this invalid JSON content and preserve the same data:\n${content}`
                }
            ]
        });

        return pickJsonArray(extractJson(data.choices?.[0]?.message?.content), key);
    }
}

async function handleChat(req, res) {
    const { topic, question } = await readJson(req);

    if (!topic || !question) {
        return sendJson(res, 400, { error: "Topic and question are required." });
    }

    const data = await callGroq({
        model: "llama-3.1-8b-instant",
        messages: [
            {
                role: "user",
                content: `You are a study assistant. Topic: ${topic}. Question: ${question}`
            }
        ]
    });

    return sendJson(res, 200, {
        text: data.choices?.[0]?.message?.content || ""
    });
}

async function handleCards(req, res) {
    const { topic } = await readJson(req);

    if (!topic) {
        return sendJson(res, 400, { error: "Topic is required." });
    }

    const cards = await callGroqForJson({
        model: "llama-3.3-70b-versatile",
        temperature: 0.2,
        messages: [
            {
                role: "system",
                content: `
You are a flashcard generator.
Return only valid JSON in this exact shape: {"cards":[{"title":"","explanation":"","bullets":[""]}]}.
Generate exactly 10 cards. Use double quotes only. No markdown.
`
            },
            {
                role: "user",
                content: `Generate 10 study flashcards about "${topic}". Each card must include a title, a 3-4 sentence explanation, and 5-7 bullet points.`
            }
        ]
    }, "cards");
    return sendJson(res, 200, { cards });
}

async function handleQuestions(req, res) {
    const { topic } = await readJson(req);

    if (!topic) {
        return sendJson(res, 400, { error: "Topic is required." });
    }

    const questions = await callGroqForJson({
        model: "llama-3.3-70b-versatile",
        temperature: 0.2,
        messages: [
            {
                role: "system",
                content: `
You are a quiz questions generator.

Return ONLY a valid JSON object.

Rules:
- No markdown
- No code blocks
- No backticks
- No explanations outside JSON
- No text before or after JSON
- Generate exactly 10 questions
- Every string must use double quotes
- Do not include unescaped quotation marks inside strings

Format:
{"questions":[{"statement":"quiz question statement","options":["option 1","option 2","option 3","option 4"],"correctAns":"correct answer from the options","explanation":"explanation of correct answer"}]}
`
            },
            {
                role: "user",
                content: `
Generate 10 quiz questions about "${topic}".

Each card must contain:
- question statement
- 4 options
- correct answer from the options
- explanation of correct answer and why others are wrong
`
            }
        ]
    }, "questions");
    return sendJson(res, 200, { questions });
}

function serveStatic(req, res) {
    const urlPath = decodeURIComponent(new URL(req.url, `http://${req.headers.host}`).pathname);
    const relativePath = urlPath === "/" ? "index.html" : urlPath.slice(1);
    const filePath = path.resolve(PUBLIC_DIR, relativePath);

    const isPublicPath = filePath === PUBLIC_DIR || filePath.startsWith(PUBLIC_DIR + path.sep);

    if (!isPublicPath || relativePath === "server.js" || relativePath.startsWith(".")) {
        res.writeHead(404);
        res.end("Not found");
        return;
    }

    fs.readFile(filePath, (err, content) => {
        if (err) {
            res.writeHead(404);
            res.end("Not found");
            return;
        }

        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
        res.end(content);
    });
}

const server = http.createServer(async (req, res) => {
    try {
        if (req.method === "POST" && req.url === "/api/chat") return await handleChat(req, res);
        if (req.method === "POST" && req.url === "/api/cards") return await handleCards(req, res);
        if (req.method === "POST" && req.url === "/api/questions") return await handleQuestions(req, res);
        if (req.method === "GET" || req.method === "HEAD") return serveStatic(req, res);

        sendJson(res, 405, { error: "Method not allowed." });
    } catch (err) {
        console.error(err);
        sendJson(res, err.statusCode || 500, { error: err.message || "Server error." });
    }
});

server.listen(PORT, () => {
    console.log(`QuizIT running at http://localhost:${PORT}`);
});
