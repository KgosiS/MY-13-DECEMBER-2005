import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const scenes = $$(".scene");
const dots = $$(".progress-dot");
const backButton = $(".back-button");
const progressNav = $(".progress-nav");
const skipButton = $(".skip-button");
let currentScene = 0;
let openingComplete = false;
let letterTimer = null;
let letterIndex = 0;
let letterPaused = false;
let audioContext = null;
let soundEnabled = true;

const letterText = "Today is a beautiful reminder of the grace, warmth and light you bring wherever you go. Tlotlang, may you always know how deeply you are valued and how much joy you deserve. Here is to a year filled with peace, meaningful moments, laughter that comes easily and dreams that find their way to you.";

function showScene(index) {
  index = Math.max(0, Math.min(scenes.length - 1, index));
  const changedScene = index !== currentScene;
  scenes.forEach((scene, i) => scene.classList.toggle("active", i === index));
  dots.forEach((dot, i) => {
    dot.classList.toggle("active", i === index);
    dot.toggleAttribute("aria-current", i === index);
  });
  currentScene = index;
  backButton.hidden = index === 0;
  progressNav.classList.toggle("visible", index > 0);
  skipButton.hidden = index !== 0 || openingComplete;
  if (changedScene) playSceneSound(index);
  if (index === 2) startLetter();
  if (index === 5) burstConfetti();
}

$$(".next-scene").forEach(button => button.addEventListener("click", () => showScene(currentScene + 1)));
backButton.addEventListener("click", () => showScene(currentScene - 1));
dots.forEach(dot => dot.addEventListener("click", () => showScene(Number(dot.dataset.go))));

function startLetter() {
  if (letterIndex >= letterText.length) return;
  letterPaused = false;
  $(".pause-letter").textContent = "Pause";
  $(".pause-letter").setAttribute("aria-pressed", "false");
  clearInterval(letterTimer);
  letterTimer = setInterval(() => {
    if (letterPaused) return;
    letterIndex++;
    $("#typewriter-message").textContent = letterText.slice(0, letterIndex);
    const character = letterText[letterIndex - 1];
    if (character && !/\s/.test(character)) playTypingTick(letterIndex);
    if (letterIndex >= letterText.length) clearInterval(letterTimer);
  }, 28);
}

$(".pause-letter").addEventListener("click", event => {
  letterPaused = !letterPaused;
  event.currentTarget.textContent = letterPaused ? "Resume" : "Pause";
  event.currentTarget.setAttribute("aria-pressed", String(letterPaused));
});

$(".wish-star").addEventListener("click", () => {
  $(".wish").classList.add("revealed");
  playChime();
});

const card = $(".birthday-card");
card.addEventListener("click", () => {
  const isOpen = card.classList.toggle("open");
  card.setAttribute("aria-expanded", String(isOpen));
  card.setAttribute("aria-label", isOpen ? "Close birthday card" : "Open birthday card");
  if (isOpen) playChime();
});

$(".replay").addEventListener("click", () => {
  openingComplete = false;
  letterIndex = 0;
  $("#typewriter-message").textContent = "";
  card.classList.remove("open");
  $(".wish").classList.remove("revealed");
  showScene(0);
});

function ensureAudio() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === "suspended") audioContext.resume();
}

function playTone(frequency, duration = .15, volume = .025) {
  if (!soundEnabled) return;
  ensureAudio();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function playChime() {
  playTone(659.25, .5, .03);
  setTimeout(() => playTone(830.61, .6, .025), 120);
  setTimeout(() => playTone(987.77, .8, .02), 240);
}

function playTypingTick(index) {
  if (!soundEnabled) return;
  ensureAudio();
  const frequency = 980 + (index % 3) * 55;
  playTone(frequency, .025, .006);
}

function playSceneSound(index) {
  if (!soundEnabled) return;
  const sceneNotes = [
    [261.63, 329.63],
    [392, 493.88],
    [329.63, 392],
    [440, 523.25],
    [349.23, 440],
    [523.25, 659.25, 783.99]
  ];
  (sceneNotes[index] || [392]).forEach((frequency, noteIndex) => {
    setTimeout(() => playTone(frequency, .55, .018), noteIndex * 150);
  });
}

function playGiftOpening() {
  if (!soundEnabled) return;
  ensureAudio();
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(150, now);
  oscillator.frequency.exponentialRampToValueAtTime(480, now + 1.8);
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(.028, now + .12);
  gain.gain.exponentialRampToValueAtTime(.0001, now + 2.1);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 2.1);
  [180, 520, 980].forEach((delay, index) => {
    setTimeout(() => playTone(720 + index * 180, .09, .012), delay);
  });
}

$(".sound-toggle").addEventListener("click", event => {
  soundEnabled = !soundEnabled;
  event.currentTarget.setAttribute("aria-pressed", String(soundEnabled));
  event.currentTarget.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
  $(".sound-label").textContent = soundEnabled ? "Sound off" : "Sound on";
  if (soundEnabled) playChime();
});

// Canvas particles remain decorative and independent of WebGL support.
const ambientCanvas = $("#ambient-canvas");
const ambientContext = ambientCanvas.getContext("2d");
let particles = [];
let canvasAnimation;

function resizeAmbient() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  ambientCanvas.width = window.innerWidth * ratio;
  ambientCanvas.height = window.innerHeight * ratio;
  ambientContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const count = reduced ? 12 : (window.innerWidth < 700 ? 28 : 55);
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: Math.random() * 1.8 + .4,
    vy: -(Math.random() * .18 + .04),
    vx: (Math.random() - .5) * .08,
    a: Math.random() * .55 + .15
  }));
}

function animateAmbient() {
  ambientContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.y < -5) { p.y = window.innerHeight + 5; p.x = Math.random() * window.innerWidth; }
    ambientContext.beginPath();
    ambientContext.fillStyle = `rgba(236, 205, 145, ${p.a})`;
    ambientContext.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ambientContext.fill();
  }
  canvasAnimation = requestAnimationFrame(animateAmbient);
}

resizeAmbient();
animateAmbient();
addEventListener("resize", resizeAmbient);

function burstConfetti() {
  const count = window.innerWidth < 700 ? 32 : 70;
  const old = $$(".confetti");
  old.forEach(node => node.remove());
  for (let i = 0; i < count; i++) {
    const piece = document.createElement("i");
    piece.className = "confetti";
    piece.style.cssText = `position:absolute;z-index:4;left:${Math.random()*100}%;top:-15px;width:${4+Math.random()*5}px;height:${8+Math.random()*10}px;background:${i%3?'#d9b66f':'#b98a91'};opacity:.8;transform:rotate(${Math.random()*180}deg);animation:confettiFall ${3+Math.random()*3}s ${Math.random()*1.5}s linear infinite`;
    $(".finale").appendChild(piece);
  }
  if (!$("style#confetti-keyframes")) {
    const style = document.createElement("style");
    style.id = "confetti-keyframes";
    style.textContent = "@keyframes confettiFall{to{transform:translateY(110vh) rotate(540deg)}}";
    document.head.appendChild(style);
  }
}

// Three.js gift box.
let giftScene, giftCamera, giftRenderer, giftGroup, lidGroup, ribbonGroup, bowGroup, openingAnimation = null;

function initGiftBox() {
  const stage = $("#gift-stage");
  try {
    giftScene = new THREE.Scene();
    giftCamera = new THREE.PerspectiveCamera(32, stage.clientWidth / stage.clientHeight, .1, 100);
    giftCamera.position.set(0, 2.2, 10);

    giftRenderer = new THREE.WebGLRenderer({ antialias: window.devicePixelRatio < 2, alpha: true });
    giftRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.35 : 1.8));
    giftRenderer.setSize(stage.clientWidth, stage.clientHeight);
    giftRenderer.shadowMap.enabled = window.innerWidth >= 700;
    giftRenderer.outputColorSpace = THREE.SRGBColorSpace;
    stage.appendChild(giftRenderer.domElement);

    giftScene.add(new THREE.HemisphereLight(0xffefd2, 0x3b1720, 2.2));
    const key = new THREE.DirectionalLight(0xffdfad, 4);
    key.position.set(-3, 7, 5);
    key.castShadow = true;
    giftScene.add(key);

    giftGroup = new THREE.Group();
    giftGroup.position.y = -.15;
    giftScene.add(giftGroup);

    const burgundy = new THREE.MeshStandardMaterial({ color: 0x73343e, roughness: .32, metalness: .08 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd6b66c, roughness: .22, metalness: .78 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.15, 3.5), burgundy);
    box.position.y = -1.05;
    box.castShadow = box.receiveShadow = true;
    giftGroup.add(box);

    ribbonGroup = new THREE.Group();
    const verticalRibbon = new THREE.Mesh(new THREE.BoxGeometry(.42, 2.22, 3.58), gold);
    verticalRibbon.position.y = -1.02;
    ribbonGroup.add(verticalRibbon);
    const horizontalRibbon = new THREE.Mesh(new THREE.BoxGeometry(3.58, 2.22, .42), gold);
    horizontalRibbon.position.y = -1.02;
    ribbonGroup.add(horizontalRibbon);
    giftGroup.add(ribbonGroup);

    lidGroup = new THREE.Group();
    lidGroup.position.y = .05;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(3.75, .35, 3.75), burgundy);
    lid.castShadow = lid.receiveShadow = true;
    lidGroup.add(lid);
    const lidRibbon = new THREE.Mesh(new THREE.BoxGeometry(.46, .38, 3.78), gold);
    lidGroup.add(lidRibbon);
    giftGroup.add(lidGroup);

    bowGroup = new THREE.Group();
    bowGroup.position.set(0, .42, 0);
    const loopGeometry = new THREE.TorusGeometry(.55, .16, 12, 32);
    const loopLeft = new THREE.Mesh(loopGeometry, gold);
    loopLeft.rotation.z = Math.PI / 2;
    loopLeft.position.x = -.55;
    loopLeft.scale.set(1, .72, 1);
    const loopRight = loopLeft.clone();
    loopRight.position.x = .55;
    bowGroup.add(loopLeft, loopRight);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(.23, 20, 12), gold);
    bowGroup.add(knot);
    const tailGeometry = new THREE.CapsuleGeometry(.12, 1, 6, 10);
    const tailLeft = new THREE.Mesh(tailGeometry, gold);
    tailLeft.position.set(-.3, -.72, .05);
    tailLeft.rotation.z = -.25;
    const tailRight = tailLeft.clone();
    tailRight.position.x = .3;
    tailRight.rotation.z = .25;
    bowGroup.add(tailLeft, tailRight);
    giftGroup.add(bowGroup);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(6, 48),
      new THREE.MeshStandardMaterial({ color: 0x17090c, roughness: .8 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.18;
    floor.receiveShadow = true;
    giftScene.add(floor);

    animateGift();
  } catch (error) {
    $("#gift-stage").hidden = true;
    $("#gift-fallback").hidden = false;
  }
}

function animateGift() {
  if (!giftRenderer) return;
  giftRenderer.render(giftScene, giftCamera);
  if (!openingAnimation) giftGroup.position.y = -.15 + Math.sin(performance.now() * .0012) * .06;
  requestAnimationFrame(animateGift);
}

function openGift() {
  if (openingAnimation) return;
  openingAnimation = true;
  $(".opening").classList.add("opened");
  skipButton.hidden = true;
  if (giftRenderer) {
    const start = performance.now();
    const duration = 2300;
    const initialZ = giftCamera.position.z;
    const animate = now => {
      const p = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      giftCamera.position.z = initialZ - ease * 5;
      lidGroup.position.y = .05 + ease * 3.3;
      lidGroup.rotation.z = ease * .12;
      bowGroup.rotation.z = ease * 1.8;
      bowGroup.position.y = .42 + ease * 2.8;
      ribbonGroup.scale.set(1, 1 - ease * .55, 1);
      giftGroup.rotation.y = ease * .12;
      if (p < 1) requestAnimationFrame(animate);
      else setTimeout(() => finishOpening(), 350);
    };
    requestAnimationFrame(animate);
  } else {
    setTimeout(finishOpening, 900);
  }
  playGiftOpening();
}

function finishOpening() {
  openingComplete = true;
  showScene(1);
  openingAnimation = null;
}

$(".open-gift").addEventListener("click", openGift);
$("#gift-stage").addEventListener("click", openGift);
skipButton.addEventListener("click", finishOpening);

function resizeGift() {
  if (!giftRenderer) return;
  const stage = $("#gift-stage");
  giftCamera.aspect = stage.clientWidth / stage.clientHeight;
  giftCamera.updateProjectionMatrix();
  giftRenderer.setSize(stage.clientWidth, stage.clientHeight);
}
addEventListener("resize", resizeGift);
initGiftBox();

// Keep-alive cleanup for document lifecycle.
addEventListener("pagehide", () => cancelAnimationFrame(canvasAnimation));

function drawCardCanvas(format = "png") {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 2400;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f8f1e7";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d9b66f";
  ctx.lineWidth = 8;
  ctx.strokeRect(70, 70, 1460, 2260);
  ctx.strokeStyle = "#bda58c";
  ctx.lineWidth = 2;
  ctx.strokeRect(105, 105, 1390, 2190);

  ctx.fillStyle = "#7d5357";
  ctx.beginPath();
  ctx.arc(800, 430, 180, 0, Math.PI * 2);
  ctx.strokeStyle = "#bda58c";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#7d5357";
  ctx.textAlign = "center";
  ctx.font = "300px Cormorant Garamond, Georgia, serif";
  ctx.fillText("T", 800, 535);

  ctx.fillStyle = "#24171a";
  ctx.font = "600 54px DM Sans, Arial, sans-serif";
  ctx.fillText("TO TLOTLANG", 800, 760);
  ctx.font = "italic 88px Cormorant Garamond, Georgia, serif";
  ctx.fillText("Tlotlang Galaletsang Ramatlotlo", 800, 900);

  ctx.font = "42px Cormorant Garamond, Georgia, serif";
  const message = "On your birthday I hope you feel the warmth of every life you brighten and the joy of knowing how cherished you are. May the year ahead hold peace, purpose, laughter and dreams that unfold beautifully.";
  wrapText(ctx, message, 800, 1080, 1180, 68, 2);

  ctx.textAlign = "right";
  ctx.font = "italic 42px Cormorant Garamond, Georgia, serif";
  ctx.fillText("With love,", 1300, 1870);
  ctx.textAlign = "center";
  ctx.font = "600 48px Cormorant Garamond, Georgia, serif";
  ctx.fillText("Kgosi Sebako", 800, 1980);
  ctx.font = "38px Cormorant Garamond, Georgia, serif";
  ctx.fillText("Khumo Leago Atang Oreabetse Ramatlotlo", 800, 2050);
  ctx.fillStyle = "#d9b66f";
  ctx.font = "30px DM Sans, Arial, sans-serif";
  ctx.fillText("A SPECIAL BIRTHDAY WISH", 800, 2200);
  return canvas;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(" ");
  let line = "";
  let lines = 0;
  ctx.textAlign = "center";
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " ";
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
      ctx.fillText(line, x, y);
      line = words[n] + " ";
      y += lineHeight;
      lines++;
      if (lines >= maxLines - 1) break;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, y);
}

function showToast(message) {
  const toast = $(".download-toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2400);
}

function downloadPNG() {
  const canvas = drawCardCanvas("png");
  const link = document.createElement("a");
  link.download = "A-Special-Birthday-Card.png";
  link.href = canvas.toDataURL("image/png", 1);
  link.click();
  showToast("Your PNG card is ready.");
}

function downloadPDF() {
  const link = document.createElement("a");
  link.href = "./Happy_Birthday_LOVE.pdf";
  link.download = "Happy_Birthday_LOVE.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  showToast("Your PDF is ready.");
}

$$(".download-png").forEach(button => button.addEventListener("click", downloadPNG));
$$(".download-pdf").forEach(button => button.addEventListener("click", downloadPDF));
