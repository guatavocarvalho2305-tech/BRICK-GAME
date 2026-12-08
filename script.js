const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreDisplay = document.getElementById("score");
const bestDisplay = document.getElementById("best");
const timeDisplay = document.getElementById("time");
const message = document.getElementById("message");
const msgTitle = document.getElementById("msgTitle");
const msgText = document.getElementById("msgText");
const nameInput = document.getElementById("playerName");
const startBtn = document.getElementById("start");
const rankList = document.getElementById("rankList");

const W = canvas.width;
const H = canvas.height;

const lanes = [65, 150, 235];
const MAX_RANK = 5;

let player;
let enemies;
let score;
let best = Number(localStorage.getItem("brickBest") || 0);
let speed;
let running = false;
let lastTime = 0;
let spawnTimer = 0;
let animationId;
let elapsed = 0; // tempo jogado (ms)
let playerName = localStorage.getItem("brickName") || "";

bestDisplay.textContent = best;
nameInput.value = playerName;

/* ===== Tempo e ranking ===== */

function formatTime(ms) {
    const totalTenths = Math.floor(ms / 100);
    const minutes = Math.floor(totalTenths / 600);
    const seconds = Math.floor((totalTenths % 600) / 10);
    const tenths = totalTenths % 10;
    return `${minutes}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

function loadRank() {
    try {
        const data = JSON.parse(localStorage.getItem("brickRank"));
        return Array.isArray(data) ? data : [];
    } catch (e) {
        return [];
    }
}

function saveRank(list) {
    try {
        localStorage.setItem("brickRank", JSON.stringify(list));
    } catch (e) {}
}

function renderRank(highlight) {
    const list = loadRank();
    rankList.innerHTML = "";

    if (!list.length) {
        const li = document.createElement("li");
        li.className = "empty";
        li.textContent = "SEM REGISTROS";
        rankList.appendChild(li);
        return;
    }

    list.forEach((entry, i) => {
        const li = document.createElement("li");
        if (entry.id === highlight) li.className = "new";

        const left = document.createElement("span");
        left.textContent = `${i + 1}. ${entry.name}`;

        const right = document.createElement("span");
        right.textContent = `${formatTime(entry.time)} (${entry.score})`;

        li.append(left, right);
        rankList.appendChild(li);
    });
}

function addToRank() {
    const list = loadRank();
    const id = Date.now();

    list.push({ id, name: playerName, time: elapsed, score });
    list.sort((a, b) => b.time - a.time);

    const top = list.slice(0, MAX_RANK);
    saveRank(top);

    return top.some(e => e.id === id) ? id : null;
}

/* ===== Desenho ===== */

function createCar(x, y, color) {
    return { x, y, color, width: 30, height: 48 };
}

function drawCar(car) {
    ctx.fillStyle = car.color;

    // Corpo
    ctx.fillRect(car.x + 5, car.y, 20, 48);

    // Capô e traseira
    ctx.fillRect(car.x, car.y + 10, 30, 28);

    // Vidros
    ctx.fillStyle = "#bfe3ff";
    ctx.fillRect(car.x + 8, car.y + 8, 14, 10);
    ctx.fillRect(car.x + 8, car.y + 29, 14, 9);

    // Rodas
    ctx.fillStyle = "#111";
    ctx.fillRect(car.x - 3, car.y + 8, 5, 12);
    ctx.fillRect(car.x + 28, car.y + 8, 5, 12);
    ctx.fillRect(car.x - 3, car.y + 29, 5, 12);
    ctx.fillRect(car.x + 28, car.y + 29, 5, 12);
}

function drawRoad() {
    ctx.fillStyle = "#3f9b3f";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#4a4a4f";
    ctx.fillRect(20, 0, 260, H);

    // Bordas
    ctx.fillStyle = "#ffd54f";
    ctx.fillRect(20, 0, 5, H);
    ctx.fillRect(275, 0, 5, H);

    // Faixas da estrada
    ctx.fillStyle = "#f5f5f5";

    const offset = score || 0;

    for (let y = -40; y < H; y += 65) {
        ctx.fillRect(108, y + (offset % 65), 5, 30);
        ctx.fillRect(193, y + (offset % 65), 5, 30);
    }
}

function draw() {
    drawRoad();

    enemies.forEach(drawCar);
    drawCar(player);
}

/* ===== Lógica ===== */

function collision(a, b) {
    return (
        a.x + 7 < b.x + b.width - 5 &&
        a.x + a.width - 7 > b.x + 5 &&
        a.y + 8 < b.y + b.height - 5 &&
        a.y + a.height - 8 > b.y + 5
    );
}

function spawnEnemy() {
    const available = lanes.filter(lane =>
        !enemies.some(e => e.x === lane && e.y < 100)
    );

    if (!available.length) return;

    const lane = available[
        Math.floor(Math.random() * available.length)
    ];

    const colors = ["#1e88e5", "#fdd835", "#8e24aa"];

    enemies.push(createCar(
        lane,
        -55,
        colors[Math.floor(Math.random() * colors.length)]
    ));
}

function update(delta) {
    if (!running) return;

    elapsed += delta;
    timeDisplay.textContent = formatTime(elapsed);

    spawnTimer += delta;

    if (spawnTimer > Math.max(400, 1100 - score * 2)) {
        spawnEnemy();
        spawnTimer = 0;
    }

    enemies.forEach(enemy => {
        enemy.y += speed * delta / 16.67;

        if (collision(player, enemy)) {
            gameOver();
        }
    });

    enemies = enemies.filter(enemy => {
        if (enemy.y > H) {
            score += 10;
            sfx("point");
            scoreDisplay.textContent = score;
            return false;
        }
        return true;
    });

    speed = 3 + score / 100;
}

function loop(time = 0) {
    const delta = Math.min(time - lastTime, 40);
    lastTime = time;

    if (running) {
        update(delta);
        draw();
        animationId = requestAnimationFrame(loop);
    }
}

function startGame() {
    cancelAnimationFrame(animationId);

    // Nome do jogador
    playerName = nameInput.value.trim().toUpperCase() || "JOGADOR";
    nameInput.value = playerName;
    localStorage.setItem("brickName", playerName);

    player = createCar(150, 330, "#e53935");
    enemies = [];
    score = 0;
    speed = 3;
    spawnTimer = 0;
    lastTime = 0;
    elapsed = 0;
    running = true;
    sfx("start");

    scoreDisplay.textContent = "0";
    timeDisplay.textContent = formatTime(0);
    message.style.display = "none";

    draw();
    animationId = requestAnimationFrame(loop);
}

function gameOver() {
    if (!running) return;

    running = false;
    cancelAnimationFrame(animationId);

    if (score > best) {
        best = score;
        localStorage.setItem("brickBest", best);
        bestDisplay.textContent = best;
    }

    sfx("over");
    const id = addToRank();

    msgTitle.textContent = "GAME OVER";
    msgText.textContent =
        `${playerName} | PONTOS: ${score} | TEMPO: ${formatTime(elapsed)}`;
    startBtn.textContent = "JOGAR NOVAMENTE";
    renderRank(id);

    message.style.display = "flex";
}

function move(direction) {
    if (!running) return;

    const index = lanes.indexOf(player.x);
    const next = index + direction;

    if (next >= 0 && next < lanes.length) {
        player.x = lanes[next];
        sfx("move");
        draw();
    }
}

/* ===== Controles ===== */

document.getElementById("left").onclick = () => move(-1);
document.getElementById("right").onclick = () => move(1);

startBtn.onclick = startGame;
document.getElementById("restart").onclick = startGame;

document.getElementById("clearRank").onclick = () => {
    if (confirm("Apagar todo o ranking?")) {
        localStorage.removeItem("brickRank");
        renderRank();
    }
};

nameInput.addEventListener("keydown", event => {
    event.stopPropagation();
    if (event.key === "Enter") startGame();
});

document.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "a") {
        move(-1);
    }

    if (event.key === "ArrowRight" || event.key === "d") {
        move(1);
    }
});

drawRoad();
renderRank();
