const $ = id => document.getElementById(id);
const N = 8, SIZES = [4, 3, 3, 2];
const rand = n => Math.floor(Math.random() * n);

let E, P, playing = false, turn = "player", queue = [];
let wins = Number(localStorage.getItem("navalWins") || 0);
$("wins").textContent = wins;

function place() {
    const g = Array.from({ length: N }, () => Array(N).fill(null));
    const ships = [];
    SIZES.forEach((len, id) => {
        for (;;) {
            const h = Math.random() < 0.5;
            const r = rand(N - (h ? 0 : len - 1)), c = rand(N - (h ? len - 1 : 0));
            const cells = [...Array(len)].map((_, i) => [r + (h ? 0 : i), c + (h ? i : 0)]);
            if (cells.every(([y, x]) => !g[y][x])) {
                cells.forEach(([y, x]) => g[y][x] = { id });
                ships.push({ cells, hits: 0 });
                break;
            }
        }
    });
    return { g, ships, left: SIZES.length, shots: Array.from({ length: N }, () => Array(N).fill(0)) };
}

function shoot(b, y, x) {
    const s = b.g[y][x];
    if (!s) { b.shots[y][x] = 1; return "miss"; }
    b.shots[y][x] = 2;
    const sh = b.ships[s.id];
    sh.hits++;
    if (sh.hits === sh.cells.length) { b.left--; return "sunk"; }
    return "hit";
}

function drawBoard(el, b, own) {
    el.innerHTML = "";
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            const d = document.createElement("div");
            const sh = b.shots[y][x], s = b.g[y][x];
            if (sh === 1) d.className = "miss";
            else if (sh === 2) d.className = b.ships[s.id].hits === b.ships[s.id].cells.length ? "hit sunk" : "hit";
            else if (own && s) d.className = "ship";
            if (!own) d.onclick = () => fire(y, x);
            el.appendChild(d);
        }
    }
    $("enemyLeft").textContent = E.left;
    $("mineLeft").textContent = P.left;
}

const render = () => { drawBoard($("enemy"), E, false); drawBoard($("mine"), P, true); };

function fire(y, x) {
    if (!playing || turn !== "player" || E.shots[y][x]) return;
    const r = shoot(E, y, x);
    sfx(r);
    render();
    if (E.left === 0) return end(true);
    turn = "cpu";
    $("status").textContent = "VEZ DO INIMIGO...";
    setTimeout(cpuTurn, 700);
}

function pick() {
    while (queue.length) {
        const [y, x] = queue.pop();
        if (P.shots[y][x] === 0) return [y, x];
    }
    const all = [], par = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (P.shots[y][x] === 0) { all.push([y, x]); if ((x + y) % 2 === 0) par.push([y, x]); }
    }
    const list = par.length ? par : all;
    return list[rand(list.length)];
}

function cpuTurn() {
    if (!playing) return;
    const [y, x] = pick();
    const r = shoot(P, y, x);
    sfx(r);
    if (r === "hit") {
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dy, dx]) => {
            const ny = y + dy, nx = x + dx;
            if (ny >= 0 && ny < N && nx >= 0 && nx < N) queue.push([ny, nx]);
        });
    } else if (r === "sunk") queue = [];
    render();
    if (P.left === 0) return end(false);
    turn = "player";
    $("status").textContent = "SUA VEZ: ATIRE!";
}

function end(win) {
    playing = false;
    if (win) {
        wins++;
        localStorage.setItem("navalWins", wins);
        $("wins").textContent = wins;
    }
    $("msgTitle").textContent = win ? "VITÓRIA!" : "DERROTA";
    $("msgText").textContent = win ? "VOCÊ AFUNDOU A FROTA!" : "SUA FROTA AFUNDOU!";
    $("start").textContent = "JOGAR NOVAMENTE";
    setTimeout(() => {
        sfx(win ? "win" : "over");
        $("message").style.display = "flex";
    }, 600);
}

function startGame() {
    E = place(); P = place(); queue = [];
    turn = "player"; playing = true;
    $("status").textContent = "SUA VEZ: ATIRE!";
    $("message").style.display = "none";
    render();
    sfx("start");
}

$("start").onclick = startGame;
$("restart").onclick = startGame;

E = place(); P = place();
render();
