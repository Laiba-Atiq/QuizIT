const video = document.getElementById('bg-video');
video.playbackRate = 0.35;


const input = document.querySelector('.topic');
const selected = document.querySelector('.selected-topic');

input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !input.value.trim()) return;
    if (document.body.classList.contains('started')) return;

    selected.textContent = input.value.trim();
    document.body.classList.add('started');
    video.pause()
    input.blur();
});

const studyButton = document.getElementById('study-btn')
const quizButton = document.getElementById('quiz-btn')
const studyTopic = document.querySelector('.study-topic');

studyButton.addEventListener('click', () =>{
    document.body.classList.add('study');
    studyTopic.textContent = selected.textContent
    generateCards(selected.textContent);
})
quizButton.addEventListener('click', () =>{
    document.body.classList.add('quiz');
})

const DAILY_QUIZ_LIMIT = 10;
const QUIZ_LIMIT_KEY = 'quizit-daily-quiz-usage';
const searchBar = document.querySelector('.search-bar');
const sendBtn = document.querySelector('.send-icon');
const chatMessages = document.getElementById('chat-messages');
const studyScreen = document.querySelector('.study-screen');
const askAiToggle = document.querySelector('.ask-ai-toggle');
const cardsAi = document.querySelector('.cards-ai');
const panelResizer = document.querySelector('.panel-resizer');

function getTodayKey() {
    return new Date().toISOString().slice(0, 10);
}

function getQuizUsage() {
    const today = getTodayKey();
    const fallback = { date: today, count: 0 };

    try {
        const usage = JSON.parse(localStorage.getItem(QUIZ_LIMIT_KEY));
        if (!usage || usage.date !== today) return fallback;
        return { date: today, count: Number(usage.count) || 0 };
    } catch {
        return fallback;
    }
}

function saveQuizUsage(usage) {
    localStorage.setItem(QUIZ_LIMIT_KEY, JSON.stringify(usage));
}

function canStartQuiz() {
    return getQuizUsage().count < DAILY_QUIZ_LIMIT;
}

function recordQuizStart() {
    const usage = getQuizUsage();
    usage.count++;
    saveQuizUsage(usage);
    return usage;
}

function showQuizLimitMessage() {
    questionText.textContent = `Daily quiz limit reached. You can generate ${DAILY_QUIZ_LIMIT} quizzes per day.`;
}

askAiToggle.addEventListener('click', () => {
    studyScreen.classList.toggle('ai-open');
    askAiToggle.textContent = studyScreen.classList.contains('ai-open') ? 'Hide AI' : 'Ask AI';
});

panelResizer.addEventListener('mousedown', (event) => {
    event.preventDefault();
    studyScreen.classList.add('resizing');

    const onMove = (moveEvent) => {
        const rect = cardsAi.getBoundingClientRect();
        const handleWidth = panelResizer.offsetWidth || 30;
        const minPanel = 240;
        const maxCardsWidth = rect.width - handleWidth - minPanel;
        const nextWidth = Math.min(Math.max(moveEvent.clientX - rect.left, minPanel), maxCardsWidth);
        studyScreen.style.setProperty('--cards-width', `${nextWidth}px`);
    };

    const onUp = () => {
        studyScreen.classList.remove('resizing');
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
});

function formatMarkdown(text) {
    return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')  
        .replace(/\*(.*?)\*/g, '<em>$1</em>')               
        .replace(/\n/g, '<br>');                            
}
function addMessage(text, role) {
    const msg = document.createElement('p');
    msg.className = role === 'user' ? 'user-msg' : 'ai-msg';
    
    if (role === 'ai') {
        msg.innerHTML = formatMarkdown(text);  // use innerHTML for AI
    } else {
        msg.textContent = text;  // keep textContent for user (security)
    }
    
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function askGemini() {
    const question = searchBar.value.trim();
    if (!question) return;
    searchBar.value = '';

    addMessage(question, 'user');

    const msg = document.createElement('p');
    msg.className = 'ai-msg';
    msg.textContent = 'Thinking...';
    chatMessages.appendChild(msg);

    try {
        const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            topic: selected.textContent,
            question
            })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Request failed.');
        const text = data.text;
        msg.innerHTML = formatMarkdown(text);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    } catch (err) {
        msg.textContent = 'Failed to connect. Try again.';
    }
}
sendBtn.addEventListener('click', askGemini);
searchBar.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') askGemini();
});

const cardEl = document.querySelector('.flashcard-card');
const cardText = document.getElementById('card-text');
const nextBtn = document.querySelector('.next-button');
const backBtn = document.querySelector('.back-button');

let cards = [];
let currentCard = 0;
let isAnimating = false;

async function generateCards(topic) {
    cardText.textContent = "Generating cards...";

    try {
        const response = await fetch(
            "/api/cards",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    topic
                })
            }
        );

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Card generation failed.");

        cards = data.cards;

        if (!Array.isArray(cards) || cards.length === 0) {
            throw new Error("Parsed data is not a valid card array.");
        }

        currentCard = 0;
        renderCard();

    } catch (err) {
        console.error("CARD GENERATION ERROR:", err);

        cardText.innerHTML = `
            <h2>Failed to parse cards</h2>
            <p>Check the browser console (F12 → Console) for details.</p>
        `;
    }
}
function renderCard() {
    const card = cards[currentCard];
    document.getElementById('card-text').innerHTML = `
        <h2 class="card-title">${card.title}</h2>
        <p class="card-explanation">${card.explanation}</p>
        <ul class="card-bullets">
            ${card.bullets.map(b => `<li>${b}</li>`).join('')}
        </ul>
    `;
    updateButtons();
}
function updateButtons() {
    backBtn.style.visibility = currentCard === 0 ? 'hidden' : 'visible';
    if (currentCard === cards.length - 1) {
        nextBtn.textContent = 'Finish';
        nextBtn.onclick = () => {
            document.body.classList.remove("study");
            document.body.classList.add("exitt");
        };
    } else {
        nextBtn.textContent = 'Next';
        nextBtn.onclick = null;
    }
}
function goToCard(newIndex, direction) {
    if (isAnimating) return;
    isAnimating = true;

    const outClass = direction === 'next' ? 'slide-out-left' : 'slide-out-right';
    const inClass  = direction === 'next' ? 'slide-in-right' : 'slide-in-left';

    cardEl.classList.add(outClass);
    cardEl.addEventListener('animationend', () => {
        cardEl.classList.remove(outClass);
        currentCard = newIndex;
        renderCard();
        cardEl.classList.add(inClass);
        cardEl.addEventListener('animationend', () => {
            cardEl.classList.remove(inClass);
            isAnimating = false;
        }, { once: true });
    }, { once: true });
}

nextBtn.addEventListener('click', () => {
    if (currentCard < cards.length - 1) goToCard(currentCard + 1, 'next');
});
backBtn.addEventListener('click', () => {
    if (currentCard > 0) goToCard(currentCard - 1, 'back');
});

const backtoOptions = document.querySelector(".go-back");
backtoOptions. addEventListener("click", ()=>{
    document.body.classList.remove("exitt")
})

const takeQuiz = document.querySelector(".take-quiz");
takeQuiz. addEventListener("click", ()=>{
    if (!canStartQuiz()) {
        document.body.classList.remove("exitt")
        document.body.classList.add("quiz")
        showQuizLimitMessage();
        return;
    }
    recordQuizStart();
    document.body.classList.remove("exitt")
    document.body.classList.add("quiz")
    generateQuestions(selected.textContent);
    startTimer();
})
document.querySelector('.home').addEventListener('click', () => {
    document.body.classList.remove('started', 'study', 'quiz', 'exitt', 'show-results');
    video.play();
});

const nextQuestionButton = document.querySelector(".next-question-button") 
const backQuestionButton = document.querySelector(".back-question-button") 
const questionText = document.querySelector(".question-text")
const questionCard = document.querySelector(".questions")
questions=[]
currectQuestion = 0
isquestionAnimating = false

const TOTAL_SECONDS = 5 * 60;
let timerSeconds = TOTAL_SECONDS;
let timerInterval = null;

function startTimer() {
    clearInterval(timerInterval);
    timerSeconds = TOTAL_SECONDS;
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        timerSeconds--;
        updateTimerDisplay();
        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            finishQuiz(true); // time up
        }
    }, 1000);
}

function updateTimerDisplay() {
    const m = Math.floor(timerSeconds / 60);
    const s = timerSeconds % 60;
    const display = document.getElementById('timer-display');
    const bar = document.getElementById('timer-bar');
    if (!display) return;
    display.textContent = `${m}:${s.toString().padStart(2, '0')}`;
    const pct = (timerSeconds / TOTAL_SECONDS) * 100;
    bar.style.width = pct + '%';
    const warning = timerSeconds <= 60;
    display.classList.toggle('warning', warning);
    bar.classList.toggle('warning', warning);
}

const RING_CIRC = 2 * Math.PI * 50;
const answeredQuestions = new Set();

function updateTrackerRing(current, total) {
    const numEl = document.getElementById('tracker-num');
    const ring  = document.getElementById('tracker-ring');
    const denom = document.getElementById('tracker-denom');
    if (!numEl || !ring) return;
    numEl.textContent  = current + 1;
    if (denom) denom.textContent = `/ ${total}`;
    const filled   = answeredQuestions.size;
    const progress = total > 0 ? filled / total : 0;
    ring.style.strokeDasharray  = RING_CIRC;
    ring.style.strokeDashoffset = RING_CIRC * (1 - progress);
    const glowSize = 12 + filled * 2;
    const glowAlpha = 0.2 + progress * 0.65;
    const wrap = document.querySelector('.tracker-wrap');
    if (wrap) wrap.style.filter = `drop-shadow(0 0 ${glowSize}px rgba(120,100,255,${glowAlpha.toFixed(2)}))`;
}

quizButton.addEventListener("click", () =>{
    if (!canStartQuiz()) {
        studyTopic.textContent = selected.textContent;
        document.body.classList.add("quiz");
        showQuizLimitMessage();
        return;
    }
    recordQuizStart();
    studyTopic.textContent = selected.textContent;
    document.body.classList.add("quiz");
    answeredQuestions.clear();
    generateQuestions(selected.textContent);
    startTimer();
})

async function generateQuestions(topic) {
    questionText.textContent = "Generating questions...";

    try {
        const response = await fetch(
            "/api/questions",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    topic
                })
            }
        );

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Question generation failed.");

        questions = data.questions;

        if (!Array.isArray(questions) || questions.length === 0) {
            throw new Error("Parsed data is not a valid card array.");
        }

        currectQuestion = 0;
        renderQuestions();

    } catch (err) {
        console.error("QUESTIONS GENERATION ERROR:", err);

        questionText.innerHTML = `<h2>Failed to generate questions</h2>...
            <p>Check the browser console (F12 → Console) for details.</p>`;
    }
}

function renderQuestions() {
    const question = questions[currectQuestion];
    document.querySelector('.question-text').innerHTML = `
        <p class="question-statement">${question.statement}</p>
        <ul class="question-options">
            ${question.options.map(o => `
                <li class="option" onclick="selectOption(this, '${o.replace(/'/g, "\\'")}', '${question.correctAns.replace(/'/g, "\\'")}')">
                    <span class="circle"></span>${o}
                </li>`).join('')}
        </ul>
        <p class="explanation">${question.explanation}</p>
    `;
    updateQuestionButtons();
    updateTrackerRing(currectQuestion, questions.length);
}
let correctCount = 0;
let wrongCount = 0;
function selectOption(el, selected, correct) {
    const options = document.querySelectorAll('.option');
    options.forEach(o => o.style.pointerEvents = 'none');

    if (selected === correct) {
        el.classList.add('correct');
        correctCount++;
    } else {
        el.classList.add('wrong');
        options.forEach(o => {
            if (o.textContent.trim() === correct) o.classList.add('correct');
        });
        wrongCount++;
    }
    document.querySelector('.explanation').style.opacity = 1;

    // Mark answered and update ring
    answeredQuestions.add(currectQuestion);
    updateTrackerRing(currectQuestion, questions.length);

    // Update stats
    const total = correctCount + wrongCount;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    document.getElementById('stat-score').textContent = correctCount * 100;
    document.getElementById('stat-accuracy').textContent = accuracy + '%';
    document.getElementById('stat-correct').textContent = correctCount;
    document.getElementById('stat-wrong').textContent = wrongCount;
}

function updateQuestionButtons() {
    backQuestionButton.style.visibility = currectQuestion === 0 ? 'hidden' : 'visible';
    nextQuestionButton.style.visibility = currectQuestion === questions.length - 1 ? 'hidden' : 'visible';

    // Show submit on last question
    const submitBtn = document.getElementById('submit-quiz-btn');
    if (currectQuestion === questions.length - 1) {
        submitBtn.classList.add('visible');
        video.play()
    } else {
        submitBtn.classList.remove('visible');
    }
}

function finishQuiz(timeUp = false) {
    clearInterval(timerInterval);

    const total = questions.length;
    const answered = correctCount + wrongCount;
    const accuracy = answered > 0 ? Math.round((correctCount / answered) * 100) : 0;
    const score = correctCount * 100;
    const timeUsed = TOTAL_SECONDS - timerSeconds;
    const m = Math.floor(timeUsed / 60);
    const s = timeUsed % 60;

    document.getElementById('results-score-num').textContent = score;
    document.getElementById('res-correct').textContent = correctCount;
    document.getElementById('res-wrong').textContent = wrongCount;
    document.getElementById('res-accuracy').textContent = accuracy + '%';
    document.getElementById('res-time').textContent = `${m}:${s.toString().padStart(2,'0')}`;

    const msg = timeUp
        ? "Time's up! Here's how you did."
        : score === total * 100
            ? "Perfect score! Outstanding!"
            : score >= total * 70
                ? "Great job! Keep it up!"
                : "Keep practising — you'll get there!";
    document.getElementById('results-message').textContent = msg;


    // Animate ring
    const CIRC = 314.16;
    const ring = document.getElementById('results-ring');
    video.play();

    ring.style.strokeDashoffset = CIRC * (1 - correctCount / total);

    document.body.classList.add('show-results');
}

document.getElementById('submit-quiz-btn').addEventListener('click', () => finishQuiz(false));

document.getElementById('results-retry-btn').addEventListener('click', () => {
    document.body.classList.remove('show-results', 'quiz');
    video.pause();  
    correctCount = 0;
    wrongCount = 0;
    answeredQuestions.clear();
    document.getElementById('stat-score').textContent = '0';
    document.getElementById('stat-accuracy').textContent = '0%';
    document.getElementById('stat-correct').textContent = '0';
    document.getElementById('stat-wrong').textContent = '0';
});

function goToQuestionCard(newIndex, direction) {
    if (isquestionAnimating) return;
    isquestionAnimating = true;

    const outClass = direction === 'next' ? 'slide-out-left' : 'slide-out-right';
    const inClass  = direction === 'next' ? 'slide-in-right' : 'slide-in-left';

    questionCard.classList.add(outClass);
    questionCard.addEventListener('animationend', () => {
        questionCard.classList.remove(outClass);
        currectQuestion = newIndex;
        renderQuestions();
        questionCard.classList.add(inClass);
        questionCard.addEventListener('animationend', () => {
            questionCard.classList.remove(inClass);
            isquestionAnimating = false;
        }, { once: true });
    }, { once: true });
}

nextQuestionButton.addEventListener('click', () => {
    if (currectQuestion < questions.length - 1) goToQuestionCard(currectQuestion + 1, 'next');
});
backQuestionButton.addEventListener('click', () => {
    if (currectQuestion > 0) goToQuestionCard(currectQuestion - 1, 'back');
});
