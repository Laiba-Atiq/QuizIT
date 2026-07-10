# QuizIT – AI Study Assistant

An AI-powered **study and quiz generation web application** built using **HTML, CSS, JavaScript, and Node.js**. The application helps students quickly learn new topics by generating concise study material, interactive flashcards, AI-assisted explanations, and topic-based quizzes using Large Language Models (LLMs).

---

## 📌 Table of Contents

* <a href="#overview">Overview</a>
* <a href="#features">Features</a>
* <a href="#folder-structure">Folder Structure</a>
* <a href="#requirements">Requirements</a>
* <a href="#how-to-run">How to Run</a>
* <a href="#future-improvements">Future Improvements</a>
* <a href="#author-contact">Author & Contact</a>

---

## <h2 id="overview">📖 Overview</h2>

QuizIT is an AI-powered learning platform that transforms any study topic into interactive learning material within seconds. Users simply enter a topic, and the application generates structured flashcards, study notes, quizzes, and an AI chat interface for follow-up questions.

The project demonstrates:

* Frontend development with HTML, CSS, and JavaScript
* Backend development using Node.js
* REST API communication
* Integration with Large Language Models (Groq API)
* Dynamic DOM manipulation
* Interactive UI/UX design
* Prompt engineering and AI-assisted learning

---

## <h2 id="features">✨ Features</h2>

### 📚 AI Study Mode

* Generate AI-powered study notes for any topic
* Interactive flashcards for quick revision
* Concise concept explanations
* Structured learning content generated in real time

### 🤖 AI Chat Assistant

* Ask follow-up questions about the current topic
* Markdown-formatted answers for improved readability
* Resizable AI chat panel for a customizable study experience

### 📝 AI Quiz Generator

* Generate topic-specific quizzes
* Multiple-choice questions
* Instant answer validation
* Daily quiz generation limit using local storage
* Automatic quiz usage tracking and reset each day

### 🎨 User Interface

* Modern animated landing page
* Video background interface
* Smooth transitions between screens
* Responsive layout
* Interactive study and quiz workflows

### ⚙️ Backend Services

* Custom Node.js HTTP server
* REST API endpoints
* JSON request parsing
* Environment variable configuration
* Secure API communication with Groq LLM

### 🔒 Error Handling

* Request validation
* JSON parsing safeguards
* API error handling
* Graceful fallback messages for failed AI requests

---

## <h2 id="folder-structure">📁 Folder Structure</h2>

```text
QuizIT/

├── index.html
├── style.css
├── script.js            # Frontend logic
├── server.js            # Node.js backend server
├── package.json
├── .env                 # API key configuration 
├── resources/
└── README.md
```

---

## <h2 id="requirements">⚙ Requirements</h2>

* Node.js (v18 or later)
* Groq API Key
* Modern web browser

---

## <h2 id="how-to-run">🚀 How to Run</h2>

### 1. Clone the repository

```bash
git clone <repository-link>
```

### 2. Navigate to the project

```bash
cd quiz-app
```

### 3. Install dependencies

```bash
npm install
```

### 4. Create a `.env` file

```env
GROQ_API_KEY=your_api_key_here
```

### 5. Start the server

```bash
npm start
```

### 6. Open the application

Visit:

```
http://localhost:3000
```

---

## <h2 id="future-improvements">🚀 Future Improvements</h2>

* User authentication and progress tracking
* Save study sessions and flashcards
* Difficulty levels for quizzes
* Topic history and favorites
* Speech-to-text and text-to-speech support
* Export study notes as PDF
* Performance analytics and learning dashboard

---

## <h2 id="author-contact">👤 Author & Contact</h2>

**Laiba Atiq**

* GitHub: [github](https://github.com/Laiba-Atiq)
* Email: [email](mailto:laibatiq@gmail.com)
