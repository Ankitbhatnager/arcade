const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Core UI Element Hooks
const currentScoreEl = document.getElementById("currentScore");
const highScoreEl = document.getElementById("highScore");
const gameOverScreen = document.getElementById("gameOverScreen");
const leaderboardBody = document.getElementById("leaderboardBody");
const clearBtn = document.getElementById("clearLeaderboardBtn");

// NEW UI Hooks for Custom Pop-up Form System
const highScoreScreen = document.getElementById("highScoreScreen");
const playerInitialsInput = document.getElementById("playerInitialsInput");
const submitScoreBtn = document.getElementById("submitScoreBtn");

// Grid Constants
const GRID_SIZE = 20; 
const TILE_COUNT = canvas.width / GRID_SIZE; // 20x20 Grid Setup

// Game Engine State Vectors
let snake = [];
let food = { x: 5, y: 5 };
let dx = GRID_SIZE; 
let dy = 0;         
let score = 0;
let highScore = localStorage.getItem("snake_highScore") || 0;
let gameInterval;
let isPaused = false;
let isGameOver = false;
let gameSpeed = 100; // Loop delay interval frame speed (ms)

// Display initialized record scores 
highScoreEl.textContent = String(highScore).padStart(4, '0');

function initGame() {
    snake = [
        { x: 160, y: 200 },
        { x: 140, y: 200 },
        { x: 120, y: 200 }
    ];
    dx = GRID_SIZE;
    dy = 0;
    score = 0;
    isGameOver = false;
    isPaused = false;
    currentScoreEl.textContent = "0000";
    gameOverScreen.classList.add("hidden");
    highScoreScreen.classList.add("hidden");
    generateFood();
    
    clearInterval(gameInterval);
    gameInterval = setInterval(update, gameSpeed);
}

// Processing Loops Logic Core
function update() {
    if (isPaused || isGameOver) return;

    moveSnake();
    
    if (checkCollision()) {
        handleGameOver();
        return;
    }

    checkFoodConsumption();
    draw();
}

// Graph Canvas Renders Pipeline Layer
function draw() {
    ctx.fillStyle = "#08090E";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Food Target Entities rendering
    ctx.fillStyle = "#FF0055";
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#FF0055";
    ctx.fillRect(food.x, food.y, GRID_SIZE - 2, GRID_SIZE - 2);

    // Snake Nodes collection map rendering
    ctx.fillStyle = "#00F0FF";
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#00F0FF";
    
    snake.forEach((part, index) => {
        ctx.fillStyle = index === 0 ? "#00FFFF" : "#00D8E6";
        ctx.fillRect(part.x, part.y, GRID_SIZE - 2, GRID_SIZE - 2);
    });

    ctx.shadowBlur = 0; // GPU performance layout clearing call
}

function moveSnake() {
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    snake.unshift(head);
    snake.pop(); 
}

function checkCollision() {
    const head = snake[0];

    // Out of grid board bounding limits validation
    if (head.x < 0 || head.x >= canvas.width || head.y < 0 || head.y >= canvas.height) {
        return true;
    }

    // Intersecting array body calculations
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }
    return false;
}

function checkFoodConsumption() {
    const head = snake[0];
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        currentScoreEl.textContent = String(score).padStart(4, '0');
        
        snake.push({ ...snake[snake.length - 1] });
        generateFood();
    }
}

function generateFood() {
    food.x = Math.floor(Math.random() * TILE_COUNT) * GRID_SIZE;
    food.y = Math.floor(Math.random() * TILE_COUNT) * GRID_SIZE;

    // Reject overlaps recursive protection check
    snake.forEach(part => {
        if (part.x === food.x && part.y === food.y) {
            generateFood();
        }
    });
}

function handleGameOver() {
    isGameOver = true;
    clearInterval(gameInterval);

    let scores = getLeaderboard();
    const qualifies = scores.length < 5 || score > scores[scores.length - 1].score;

    // Secure Qualification parameters filter evaluation
    if (score > 0 && (qualifies || score > highScore)) {
        highScoreScreen.classList.remove("hidden");
        playerInitialsInput.focus();
        playerInitialsInput.select();
    } else {
        gameOverScreen.classList.remove("hidden");
    }
}

// Custom Input Form Interaction Triggers
submitScoreBtn.addEventListener("click", () => {
    let rawName = playerInitialsInput.value || "PLAYER";
    let sanitizedName = rawName.substring(0, 20).toUpperCase();
    
    saveScore(sanitizedName, score);
    displayLeaderboard();
    
    if (score > highScore || highScore == 0) {
        highScore = score;
        localStorage.setItem("snake_highScore", highScore);
        highScoreEl.textContent = String(highScore).padStart(4, '0');
    }
    
    highScoreScreen.classList.add("hidden");
    gameOverScreen.classList.remove("hidden");
});

// Capture keyboard layout events in custom screen form
playerInitialsInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        submitScoreBtn.click();
    }
    if(["arrowup","arrowdown","arrowleft","arrowright"].includes(e.key.toLowerCase())) {
        e.stopPropagation(); // Stops movement controls behind the active form view
    }
});

// Database LocalStorage Utilities
function getLeaderboard() {
    const scores = localStorage.getItem("snake_leaderboard");
    return scores ? JSON.parse(scores) : [];
}

function saveScore(name, score) {
    let scores = getLeaderboard();
    scores.push({ name, score, date: new Date().toLocaleDateString() });
    scores.sort((a, b) => b.score - a.score);
    scores = scores.slice(0, 5); // Keep Top 5 slots strictly enforced
    localStorage.setItem("snake_leaderboard", JSON.stringify(scores));
}

function displayLeaderboard() {
    const scores = getLeaderboard();
    leaderboardBody.innerHTML = "";

    for (let i = 0; i < 5; i++) {
        const entry = scores[i];
        const row = document.createElement("tr");
        
        row.innerHTML = `
            <td class="rank-num">#${i + 1}</td>
            <td>${entry ? entry.name : "---"}</td>
            <td class="score-num">${entry ? String(entry.score).padStart(4, '0') : "0000"}</td>
        `;
        leaderboardBody.appendChild(row);
    }
}

clearBtn.addEventListener("click", () => {
    if(confirm("Are you sure you want to reset all leaderboard and local data?")) {
        localStorage.removeItem("snake_leaderboard");
        localStorage.removeItem("snake_highScore");
        highScore = 0;
        highScoreEl.textContent = "0000";
        displayLeaderboard();
    }
});

// Input Tracking Key Event Matrix
window.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();
    
    if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(e.key)) {
        e.preventDefault(); 
    }

    if (key === " " || e.key === "Spacebar") {
        if (isGameOver) {
            initGame();
        } else {
            isPaused = !isPaused;
        }
        return;
    }

    if (isPaused || isGameOver) return;

    if ((key === "arrowup" || key === "w") && dy === 0) {
        dx = 0; dy = -GRID_SIZE;
    } else if ((key === "arrowdown" || key === "s") && dy === 0) {
        dx = 0; dy = GRID_SIZE;
    } else if ((key === "arrowleft" || key === "a") && dx === 0) {
        dx = -GRID_SIZE; dy = 0;
    } else if ((key === "arrowright" || key === "d") && dx === 0) {
        dx = GRID_SIZE; dy = 0;
    }
});

// System Initialization Triggers on mounted completion
displayLeaderboard();
initGame();