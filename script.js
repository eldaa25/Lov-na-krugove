// Audio fajlovi
const pozadinskaMuzika = new Audio('background.mp3');   
pozadinskaMuzika.loop = true;                           // da se ponavlja

const zvukJedenja = new Audio('eat.mp3');              

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

/* UI */
const ekranStart = document.getElementById("startScreen");
const ekranKrajIgre = document.getElementById("gameOverScreen");
const meniPauza = document.getElementById("pauseMenu");
const ekranProdavnica = document.getElementById("shopScreen");
const ekranNivoi = document.getElementById("levelsScreen");
const ekranPravila = document.getElementById("rulesScreen");

const statistikaKraj = document.getElementById("finalStats");
const tekstVelicina = document.getElementById("size");
const tekstVrijeme = document.getElementById("time");
const tekstŠtit = document.getElementById("shield");
const prikazNivoa = document.getElementById("levelDisplay");
const prikazNovca = document.getElementById("moneyDisplay");
const odabirSkin = document.getElementById("skinSelect");

/* Dugmad */
document.getElementById("startBtn").onclick = () => pokreniIgru(1);
document.getElementById("restartBtn").onclick = () => pokreniIgru(trenutniNivo);
document.getElementById("resumeBtn").onclick = nastaviIgru;
document.getElementById("shopBtn").onclick = otvoriProdavnicu;
document.getElementById("levelsBtn").onclick = otvoriNivoi;
document.getElementById("shopBackBtn").onclick = zatvoriProdavnicu;
document.getElementById("levelsBackBtn").onclick = zatvoriNivoi;
document.getElementById("rulesBtn").onclick = otvoriPravila;
document.getElementById("rulesBackBtn").onclick = zatvoriPravila;

document.querySelectorAll(".levelBtn").forEach(btn => {
    btn.onclick = () => pokreniIgru(parseInt(btn.dataset.level));
});

/* KONSTANTE */
const OSNOVNI_RADIJUS = 20;
const MAKS_RADIJUS = 80;
const OSNOVNA_BRZINA = 4;
const INTERVAL_TEŽINE = 15;

/* STANJE IGRE */
let igrac;
let krugovi = [];
let čestice = [];
let tipke = {};
let radi = false;
let vrijemeStarta = 0;
let zadnjeJedenje = 0;
let skin = "classic";
let trenutniNivo = 1;
let novac = 0;

/* FULLSCREEN CANVAS */
function promijeniVelicinuCanvasa() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener("resize", promijeniVelicinuCanvasa);
promijeniVelicinuCanvasa();

/* INPUT */
window.addEventListener("keydown", e => {
    tipke[e.key.toLowerCase()] = true;

    if (e.key === "Escape") {
        if (radi) pauzirajIgru();
        else nastaviIgru();
    }
});
window.addEventListener("keyup", e => tipke[e.key.toLowerCase()] = false);

/* POKRENI IGRU */
function pokreniIgru(nivo = 1) {
    pozadinskaMuzika.play();
    skin = odabirSkin.value;
    trenutniNivo = nivo;
    novac = 0;

    ekranStart.classList.add("hidden");
    ekranKrajIgre.classList.add("hidden");
    meniPauza.classList.add("hidden");
    ekranProdavnica.classList.add("hidden");
    ekranNivoi.classList.add("hidden");
    ekranPravila.classList.add("hidden");

    igrac = {
        x: canvas.width / 2,
        y: canvas.height / 2,
        r: OSNOVNI_RADIJUS,
        brzina: OSNOVNA_BRZINA,
        štit: false,
        vrijemeŠtita: 0,
        bonusPoeni: 0,
        bojaOverride: null,
        dodatniRadiJus: 0 // trajni bonus od Specijalnog kruga
    };

    krugovi = [];
    čestice = [];
    radi = true;
    vrijemeStarta = Date.now();
    zadnjeJedenje = Date.now();

    let brojKrugova = 18 + (nivo - 1) * 5;

    for (let i = 0; i < brojKrugova; i++) {
        krugovi.push(kreirajKrug(nivo, "normal"));
    }

    osvježiUI();
    requestAnimationFrame(petlja);
}

/* KREIRAJ KRUG */
function kreirajKrug(nivo = 1, tip = "normal") {
    let minR = 12 + nivo;
    let maxR = 25 + nivo * 2;
    let radijus = tip === "shield" || tip === "boost" || tip === "startRadius" ? 10 : Math.random() * (maxR - minR) + minR;

    return {
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: radijus,
        dx: (Math.random() - 0.5) * 2,
        dy: (Math.random() - 0.5) * 2,
        tip
    };
}

/* PETLJA IGRE */
function petlja() {
    if (!radi) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    pomičiIgraca();
    crtajIgraca();

    krugovi.forEach(k => {
        pomičiKrug(k);
        crtajKrug(k);
        provjeriSudare(k);
    });

    osvježiČestice();
    osvježiTezinu();
    osvježiUI();

    requestAnimationFrame(petlja);
}

/* IGRAČ */
function pomičiIgraca() {
    if (tipke["arrowup"] || tipke["w"]) igrac.y -= igrac.brzina;
    if (tipke["arrowdown"] || tipke["s"]) igrac.y += igrac.brzina;
    if (tipke["arrowleft"] || tipke["a"]) igrac.x -= igrac.brzina;
    if (tipke["arrowright"] || tipke["d"]) igrac.x += igrac.brzina;

    const ukupniRadiJus = igrac.r + igrac.dodatniRadiJus;
    igrac.x = Math.max(ukupniRadiJus, Math.min(canvas.width - ukupniRadiJus, igrac.x));
    igrac.y = Math.max(ukupniRadiJus, Math.min(canvas.height - ukupniRadiJus, igrac.y));
}

function crtajIgraca() {
    ctx.beginPath();
    ctx.arc(igrac.x, igrac.y, igrac.r + igrac.dodatniRadiJus, 0, Math.PI * 2);

    let boja = igrac.bojaOverride || "#facc15";
    if (skin === "neon") boja = igrac.bojaOverride || "#22d3ee";
    if (skin === "fire") boja = igrac.bojaOverride || "#fb7185";
    if (skin === "ice") boja = igrac.bojaOverride || "#93c5fd";

    ctx.fillStyle = boja;
    ctx.shadowBlur = 25;
    ctx.shadowColor = boja;
    ctx.fill();
    ctx.shadowBlur = 0;
}

/* KRUGOVI */
function pomičiKrug(k) {
    k.x += k.dx;
    k.y += k.dy;

    if (k.x < k.r || k.x > canvas.width - k.r) k.dx *= -1;
    if (k.y < k.r || k.y > canvas.height - k.r) k.dy *= -1;
}

function crtajKrug(k) {
    ctx.beginPath();
    ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);

    if (k.tip === "shield") ctx.fillStyle = "#4ade80";
    else if (k.tip === "boost") ctx.fillStyle = "#a855f7";
    else if (k.tip === "startRadius") ctx.fillStyle = "#fcd34d";
    else ctx.fillStyle = "#f87171";

    ctx.fill();
}

/* SUDARI */
function provjeriSudare(k) {
    const udaljenost = Math.hypot(igrac.x - k.x, igrac.y - k.y);
    const radijusSudara = igrac.r + igrac.dodatniRadiJus;

    if (udaljenost < radijusSudara + k.r) {
        if (k.r < radijusSudara || k.tip !== "normal") {
            if (k.tip === "shield") {
                igrac.štit = true;
                igrac.vrijemeŠtita = Date.now();
            }

            if (k.tip === "boost") {
                igrac.brzina = OSNOVNA_BRZINA * 1.8;
                setTimeout(() => igrac.brzina = OSNOVNA_BRZINA, 3000);
            }

            if (k.tip === "startRadius") {
                igrac.r = Math.min(MAKS_RADIJUS, igrac.r + 5);
            }

            const rast = 4 * (1 - igrac.r / MAKS_RADIJUS);
            igrac.r = Math.min(MAKS_RADIJUS, igrac.r + rast);

            novac += 10;
            zadnjeJedenje = Date.now();

            generišiČestice(k.x, k.y);

            // Zvuk jedenja
            zvukJedenja.currentTime = 0;
            zvukJedenja.play();

            krugovi.splice(krugovi.indexOf(k), 1);

            const rand = Math.random();
            if (rand < 0.1) krugovi.push(kreirajKrug(trenutniNivo, "shield"));
            else if (rand < 0.2) krugovi.push(kreirajKrug(trenutniNivo, "boost"));
            else if (rand < 0.25) krugovi.push(kreirajKrug(trenutniNivo, "startRadius"));
            else krugovi.push(kreirajKrug(trenutniNivo, "normal"));

        } else if (!igrac.štit) {
            krajIgre();
        }
    }
}

/* ČESTICE */
function generišiČestice(x, y) {
    for (let i = 0; i < 10; i++) {
        čestice.push({
            x, y,
            dx: (Math.random() - 0.5) * 4,
            dy: (Math.random() - 0.5) * 4,
            život: 30
        });
    }
}

function osvježiČestice() {
    čestice.forEach(c => {
        c.x += c.dx;
        c.y += c.dy;
        c.život--;
        ctx.fillStyle = "white";
        ctx.fillRect(c.x, c.y, 2, 2);
    });

    čestice = čestice.filter(c => c.život > 0);
}

/* TEŽINA */
function osvježiTezinu() {
    const proteklo = Math.floor((Date.now() - vrijemeStarta) / 1000);

    if (proteklo > 0 && proteklo % INTERVAL_TEŽINE === 0) {
        krugovi.forEach(k => {
            k.dx *= 1.05;
            k.dy *= 1.05;
        });
    }

    if (Date.now() - zadnjeJedenje > 5000 && igrac.r > OSNOVNI_RADIJUS) {
        igrac.r -= 0.05;
    }

    if (igrac.štit && Date.now() - igrac.vrijemeŠtita > 5000) {
        igrac.štit = false;
    }
}

/* UI */
function osvježiUI() {
    tekstVelicina.textContent = Math.floor(igrac.r + igrac.dodatniRadiJus);
    tekstVrijeme.textContent = Math.floor((Date.now() - vrijemeStarta) / 1000);
    tekstŠtit.textContent = igrac.štit ? "Štit: ON" : "Štit: OFF";
    prikazNovca.textContent = `Novac: ${novac}`;
    prikazNivoa.textContent = trenutniNivo;
}

/* KRAJ IGRE */
function krajIgre() {
    radi = false;
    statistikaKraj.textContent =
        `Vrijeme: ${tekstVrijeme.textContent}s | Veličina: ${Math.floor(igrac.r + igrac.dodatniRadiJus)} | Novac: ${novac}`;
    ekranKrajIgre.classList.remove("hidden");
}

/* PAUZA */
function pauzirajIgru() {
    radi = false;
    meniPauza.classList.remove("hidden");
    pozadinskaMuzika.pause();
}

function nastaviIgru() {
    meniPauza.classList.add("hidden");
    ekranProdavnica.classList.add("hidden");
    ekranNivoi.classList.add("hidden");
    ekranPravila.classList.add("hidden");
    pozadinskaMuzika.play();
    if (igrac) {
        radi = true;
        requestAnimationFrame(petlja);
    }
}

/* PRODAVNICA */
function otvoriProdavnicu() {
    meniPauza.classList.add("hidden");
    ekranProdavnica.classList.remove("hidden");

    const dugmadProdavnice = document.querySelectorAll("#shopItems .shopItem button");
    dugmadProdavnice.forEach(btn => {
        btn.onclick = () => {
            const item = btn.parentElement;
            const cijena = parseInt(item.dataset.cost);
            let statusDiv = item.querySelector(".status");
            if (!statusDiv) {
                statusDiv = document.createElement("div");
                statusDiv.classList.add("status");
                item.appendChild(statusDiv);
            }

            const nazivItema = item.querySelector("h3").textContent;

            if (novac >= cijena) {
                novac -= cijena;
                statusDiv.textContent = "Kupljeno!";

                if (nazivItema.includes("Brzina")) igrac.brzina += 1;
                if (nazivItema.includes("Startni radijus")) igrac.r += 5;
                if (nazivItema.includes("Specijalni krug")) igrac.dodatniRadiJus = 20;
                if (nazivItema.includes("Bonus poeni")) igrac.bonusPoeni += 10;
                if (nazivItema.includes("Promjena boje")) igrac.bojaOverride = "neon"; 
            } else {
                statusDiv.textContent = "Nema dovoljno novca!";
            }

            osvježiUI();
        };
    });
}

function zatvoriProdavnicu() {
    ekranProdavnica.classList.add("hidden");
    meniPauza.classList.remove("hidden");
}

/* NIVOI */
function otvoriNivoi() {
    meniPauza.classList.add("hidden");
    ekranNivoi.classList.remove("hidden");
}

function zatvoriNivoi() {
    ekranNivoi.classList.add("hidden");
    meniPauza.classList.remove("hidden");
}

/* PRAVILA */
function otvoriPravila() {
    meniPauza.classList.add("hidden");
    ekranPravila.classList.remove("hidden");
}

function zatvoriPravila() {
    ekranPravila.classList.add("hidden");
    meniPauza.classList.remove("hidden");
}



/*POZADINSKE TEME*/
const odabirTeme = document.getElementById("themeSelect");

function osvježiPozadinu() {
    const tema = odabirTeme.value;
    if (tema === "dark") document.body.style.background = "radial-gradient(circle at top, #020617, #000)";
    else if (tema === "space") document.body.style.background = "radial-gradient(circle at top, #0b0f2d, #000020)";
    else if (tema === "sunset") document.body.style.background = "radial-gradient(circle at top, #ff7e5f, #feb47b)";
    else document.body.style.background = "#111"; // default
}

odabirTeme.addEventListener("change", osvježiPozadinu);
osvježiPozadinu();





/*MINI MAPA*/
const miniMap = document.getElementById("miniMap");
const ctxMap = miniMap.getContext("2d");

function crtajMiniMapu() {
    if (!igrac) return;

    miniMap.width = miniMap.offsetWidth;
    miniMap.height = miniMap.offsetHeight;

    ctxMap.clearRect(0, 0, miniMap.width, miniMap.height);

    const scaleX = miniMap.width / canvas.width;
    const scaleY = miniMap.height / canvas.height;

    // igrač
    ctxMap.beginPath();
    ctxMap.arc(igrac.x * scaleX, igrac.y * scaleY, 5, 0, Math.PI*2);
    ctxMap.fillStyle = "yellow";
    ctxMap.fill();

    // ostali krugovi
    krugovi.forEach(k => {
        ctxMap.beginPath();
        ctxMap.arc(k.x * scaleX, k.y * scaleY, 3, 0, Math.PI*2);
        if (k.tip === "shield") ctxMap.fillStyle = "#4ade80";
        else if (k.tip === "boost") ctxMap.fillStyle = "#a855f7";
        else if (k.tip === "startRadius") ctxMap.fillStyle = "#fcd34d";
        else ctxMap.fillStyle = "#f87171";
        ctxMap.fill();
    });
}

/*MODIFIKACIJA PETLJE*/
const originalPetlja = petlja;
petlja = function() {
    if (!radi) return;

    originalPetlja();
    crtajMiniMapu(); 
};

