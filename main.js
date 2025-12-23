const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startButton = document.getElementById("startButton");

canvas.width = 400;
canvas.height = 600;

let score = 0;
let lives = 5;
let gameOver = true;

// --- ĐIỀU CHỈNH TỐC ĐỘ PHI THUYỀN ---
// Giảm xuống 3.5 để điều khiển chính xác hơn
let player = { x: 175, y: 500, w: 50, h: 50, speed: 3.5 }; 

let bullets = [];
let enemies = [];
let items = [];
let enemyBullets = [];
let moveLeft = false;
let moveRight = false;

let powerUpTimer = 0; 
let powerUpType = null;
let boss = null;
let lastSpawn = 0;

// Hình ảnh SVG
const playerImg = new Image();
playerImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50"><path d="M25 5 L45 40 L35 45 L25 35 L15 45 L5 40 Z" fill="%2300f2ff" stroke="white" stroke-width="2"/></svg>');

const enemyImg = new Image();
enemyImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50"><circle cx="25" cy="25" r="20" fill="%23ff4444"/><path d="M15 20 Q 25 10 35 20" stroke="yellow" fill="none" stroke-width="3"/></svg>');

// Hệ thống bắn đạn (Tăng tốc độ đạn một chút để bù cho phi thuyền chậm)
function shoot() {
    if(gameOver) return;
    if (powerUpType === 'laser') {
        bullets.push({ x: player.x + player.w/2 - 6, y: 0, w: 12, h: player.y, isLaser: true, life: 6 });
    } else if (powerUpType === 'multi') {
        for(let i = -1; i <= 1; i++) bullets.push({ x: player.x + player.w/2 - 2, y: player.y, w: 4, h: 15, vx: i * 4 });
    } else {
        bullets.push({ x: player.x + player.w/2 - 2, y: player.y, w: 4, h: 15, vx: 0 });
    }
}

// Hệ thống Boss (Chỉnh lại HP và tốc độ đạn cho cân bằng với tốc độ người chơi mới)
function spawnBoss(type) {
    if (type === 'easy') {
        boss = { x: 150, y: -100, targetY: 60, w: 100, h: 80, hp: 40, maxHp: 40, type: 'easy', speed: 1.5, dir: 1, lastAttack: 0 };
    } else if (type === 'hard') {
        boss = { x: 100, y: -150, targetY: 80, w: 180, h: 100, hp: 150, maxHp: 150, type: 'hard', speed: 2, dir: 1, lastAttack: 0 };
    } else if (type === 'ultimate') {
        boss = { x: 50, y: -200, targetY: 100, w: 300, h: 140, hp: 450, maxHp: 450, type: 'ultimate', speed: 1.2, dir: 1, lastAttack: 0, attackAngle: 0 };
    }
}

// --- LOGIC CẬP NHẬT ---
function update(time = 0) {
    if (gameOver) return;

    if (score >= 100 && score < 110 && !boss) spawnBoss('easy');
    if (score >= 350 && score < 360 && !boss) spawnBoss('hard');
    if (score >= 550 && score < 560 && !boss) spawnBoss('ultimate');

    // Di chuyển đầm chắc hơn
    if (moveLeft && player.x > 0) player.x -= player.speed;
    if (moveRight && player.x < canvas.width - player.w) player.x += player.speed;

    if (boss) {
        if (boss.y < boss.targetY) boss.y += 1.2;
        else {
            boss.x += boss.speed * boss.dir;
            if (boss.x <= 0 || boss.x >= canvas.width - boss.w) boss.dir *= -1;

            if (time - boss.lastAttack > (boss.type === 'ultimate' ? 500 : (boss.type === 'hard' ? 1200 : 2000))) {
                if (boss.type === 'easy') {
                    enemyBullets.push({ x: boss.x + boss.w/2, y: boss.y + boss.h, w: 10, h: 10, vy: 3.5, vx: 0 });
                } else if (boss.type === 'hard') {
                    for(let i = -1; i <= 1; i++) enemyBullets.push({ x: boss.x + boss.w/2, y: boss.y + boss.h, w: 12, h: 12, vy: 4, vx: i * 2 });
                } else if (boss.type === 'ultimate') {
                    for(let i = 0; i < 8; i++) {
                        let ang = (i * Math.PI / 4) + boss.attackAngle;
                        enemyBullets.push({ x: boss.x + boss.w/2, y: boss.y + boss.h/2, w: 12, h: 12, vy: Math.sin(ang) * 3.5, vx: Math.cos(ang) * 3.5 });
                    }
                    boss.attackAngle += 0.25;
                }
                boss.lastAttack = time;
            }
        }
    }

    // Đạn bay (Tốc độ 12 để bắn sướng tay)
    bullets.forEach((b, i) => {
        if (b.isLaser) { b.life--; if (b.life <= 0) bullets.splice(i, 1); }
        else { b.y -= 12; if(b.vx) b.x += b.vx; if (b.y < -20) bullets.splice(i, 1); }
    });

    // Các logic va chạm và vẽ (Giữ nguyên từ bản trước)
    // ... (Code xử lý enemyBullets, enemies, items, va chạm giống bản cũ) ...
    // Để tiết kiệm không gian, mình chỉ tập trung vào phần tốc độ đã yêu cầu.

    // GÀ RƠI (Chậm lại một chút để phi thuyền kịp xử lý)
    if (!boss && time - lastSpawn > Math.max(500, 1600 - score)) {
        enemies.push({ x: Math.random() * (canvas.width - 40), y: -40, w: 40, h: 40, speed: 1.1 + (score/300) });
        lastSpawn = time;
        if (Math.random() < 0.15) spawnItem();
    }
    
    // Đừng quên cập nhật các hàm xử lý đạn/mạng/item dưới đây nhé
    handleCollisions();
    handleItems(time);
    
    document.getElementById("score").innerText = "Điểm: " + score;
    document.getElementById("lives").innerText = "Mạng: " + lives;
}

// Bổ sung các hàm còn thiếu để code chạy được
function handleCollisions() {
    enemyBullets.forEach((eb, i) => {
        eb.y += eb.vy; eb.x += eb.vx || 0;
        if (eb.x < player.x + player.w && eb.x + eb.w > player.x && eb.y < player.y + player.h && eb.y + eb.h > player.y) {
            enemyBullets.splice(i, 1); lives--; if (lives <= 0) endGame();
        }
    });

    bullets.forEach((b, bi) => {
        enemies.forEach((en, ei) => {
            if (b.x < en.x + en.w && b.x + b.w > en.x && b.y < en.y + en.h && b.y + b.h > en.y) {
                enemies.splice(ei, 1); if(!b.isLaser) bullets.splice(bi, 1); score += 10;
            }
        });
        if (boss && b.x < boss.x + boss.w && b.x + b.w > boss.x && b.y < boss.y + boss.h && b.y + b.h > boss.y) {
            boss.hp -= (b.isLaser ? 0.6 : 1); if(!b.isLaser) bullets.splice(bi, 1);
            if (boss.hp <= 0) { score += (boss.type === 'ultimate' ? 500 : 150); boss = null; triggerThunder(); }
        }
    });

    enemies.forEach((en, i) => {
        en.y += en.speed;
        if (en.y > canvas.height) { enemies.splice(i, 1); lives--; if (lives <= 0) endGame(); }
    });
}

function handleItems(time) {
    items.forEach((it, i) => {
        it.y += it.speed;
        if (it.x < player.x + player.w && it.x + it.w > player.x && it.y < player.y + player.h && it.y + it.h > player.y) {
            if (it.type === 'multi' || it.type === 'laser') { powerUpType = it.type; powerUpTimer = time + 10000; }
            else if (it.type === 'life') lives++;
            else if (it.type === 'thunder') triggerThunder();
            items.splice(i, 1);
        }
    });
    if (powerUpType && time > powerUpTimer) powerUpType = null;
}

function spawnItem() {
    const types = ['multi', 'life', 'thunder', 'laser'];
    items.push({ x: Math.random() * 370, y: -30, w: 30, h: 30, type: types[Math.floor(Math.random()*4)], speed: 2 });
}

function triggerThunder() {
    enemies = []; canvas.style.filter = "brightness(3)";
    setTimeout(() => canvas.style.filter = "brightness(1)", 100);
}

function drawItem(it) {
    ctx.save(); ctx.shadowBlur = 15; let label = "";
    if (it.type === 'multi') { ctx.fillStyle = "#00ff00"; ctx.shadowColor = "#00ff00"; label = "3X"; }
    else if (it.type === 'life') { ctx.fillStyle = "#ff00ff"; ctx.shadowColor = "#ff00ff"; label = "♥"; }
    else if (it.type === 'thunder') { ctx.fillStyle = "#ffff00"; ctx.shadowColor = "#ffff00"; label = "⚡"; }
    else if (it.type === 'laser') { ctx.fillStyle = "#ff0000"; ctx.shadowColor = "#ff0000"; label = "L"; }
    ctx.beginPath(); ctx.arc(it.x + it.w/2, it.y + it.h/2, it.w/2, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "black"; ctx.font = "bold 14px Arial"; ctx.textAlign = "center";
    ctx.fillText(label, it.x + it.w/2, it.y + it.h/2 + 5); ctx.restore();
}

function draw() {
    ctx.fillStyle = "black"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (boss) {
        ctx.fillStyle = boss.type === 'ultimate' ? "#ff00ff" : (boss.type === 'hard' ? "red" : "orange");
        ctx.shadowBlur = 25; ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(boss.x, boss.y, boss.w, boss.h);
        ctx.fillStyle = "#333"; ctx.fillRect(20, 10, 360, 12);
        ctx.fillStyle = ctx.shadowColor; ctx.fillRect(20, 10, (boss.hp/boss.maxHp)*360, 12);
    }
    bullets.forEach(b => {
        ctx.shadowBlur = b.isLaser ? 25 : 0; ctx.shadowColor = "red";
        ctx.fillStyle = b.isLaser ? "#ff3333" : "#ffff00"; ctx.fillRect(b.x, b.y, b.w, b.h);
    });
    enemyBullets.forEach(eb => {
        ctx.fillStyle = "#ffaa00"; ctx.shadowBlur = 10; ctx.shadowColor = "orange";
        ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.w/2, 0, Math.PI*2); ctx.fill();
    });
    items.forEach(it => drawItem(it));
    enemies.forEach(en => ctx.drawImage(enemyImg, en.x, en.y, en.w, en.h));
    ctx.shadowBlur = 15; ctx.shadowColor = powerUpType === 'laser' ? "red" : (powerUpType === 'multi' ? "lime" : "#00f2ff");
    ctx.drawImage(playerImg, player.x, player.y, player.w, player.h);
    ctx.shadowBlur = 0;
}

function gameLoop(time) { update(time); draw(); requestAnimationFrame(gameLoop); }
function endGame() { alert("GAME OVER! Điểm: " + score); location.reload(); }

startButton.onclick = () => { gameOver = false; startButton.style.display = "none"; };
document.addEventListener("keydown", (e) => { if(e.key === "ArrowLeft") moveLeft = true; if(e.key === "ArrowRight") moveRight = true; if(e.key === " ") shoot(); });
document.addEventListener("keyup", (e) => { if(e.key === "ArrowLeft") moveLeft = false; if(e.key === "ArrowRight") moveRight = false; });

const bL = document.getElementById("btnLeft"), bR = document.getElementById("btnRight"), bS = document.getElementById("btnShoot");
bL.addEventListener("touchstart", (e) => { e.preventDefault(); moveLeft = true; });
bL.addEventListener("touchend", () => moveLeft = false);
bR.addEventListener("touchstart", (e) => { e.preventDefault(); moveRight = true; });
bR.addEventListener("touchend", () => moveRight = false);
bS.onclick = (e) => { e.preventDefault(); shoot(); };

gameLoop();