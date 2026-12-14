const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const opening = $("#opening");
const giftButton = $("#giftButton");
const celebration = $("#celebration");
const musicControl = $("#musicControl");
const anniversaryMusic = $("#anniversaryMusic");
let audioContext;
let musicGain;
let musicNodes = [];
let musicMuted = false;
let mp3Playing = false;

async function startFileMusic() {
  try {
    await anniversaryMusic.play();
    mp3Playing = true;
    return true;
  } catch (error) {
    mp3Playing = false;
    return false;
  }
}

function startMusic() {
  if (mp3Playing) {
    if (musicMuted) return;
    anniversaryMusic.play().catch(() => {});
    return;
  }
  if (audioContext) {
    if (audioContext.state === "suspended") audioContext.resume();
    return;
  }
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  musicGain = audioContext.createGain();
  musicGain.gain.value = 0.045;
  musicGain.connect(audioContext.destination);

  const notes = [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 293.66];
  notes.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.value = 0.18;
    oscillator.connect(gain);
    gain.connect(musicGain);
    oscillator.start();
    musicNodes.push({ oscillator, gain });
  });

  let step = 0;
  const melody = () => {
    if (!musicNodes.length) return;
    const now = audioContext.currentTime;
    musicNodes.forEach((node, index) => {
      const target = notes[(step + index) % notes.length];
      node.oscillator.frequency.setTargetAtTime(target, now, 0.8);
      node.gain.gain.setTargetAtTime(index % 3 === 0 ? 0.2 : 0.08, now, 0.7);
    });
    step = (step + 1) % notes.length;
  };
  melody();
  window.musicInterval = setInterval(melody, 2200);
}

function setMusicMuted(muted) {
  musicMuted = muted;
  if (mp3Playing) {
    if (muted) anniversaryMusic.pause();
    else anniversaryMusic.play().catch(() => {});
  } else if (musicGain && audioContext) {
    musicGain.gain.setTargetAtTime(muted ? 0 : 0.045, audioContext.currentTime, 0.08);
  }
  musicControl.classList.toggle("muted", muted);
  musicControl.setAttribute("aria-label", muted ? "Unmute music" : "Mute music");
  musicControl.querySelector("span").textContent = muted ? "Muted" : "Music";
}

async function startSelectedMusic() {
  const fileStarted = await startFileMusic();
  if (!fileStarted) startMusic();
}

musicControl.addEventListener("click", async () => {
  if (!mp3Playing && !audioContext) await startSelectedMusic();
  setMusicMuted(!musicMuted);
});

giftButton.addEventListener("click", async () => {
  if (giftButton.classList.contains("opened")) return;
  await startSelectedMusic();
  setMusicMuted(false);
  giftButton.classList.add("opened");
  createGiftParticles();
  setTimeout(() => {
    opening.classList.add("opening-out");
    document.body.classList.add("opened");
    celebration.classList.add("active");
    createHeartBurst();
    launchFireworks(10);
    launchConfetti(180);
  }, 850);
  setTimeout(() => {
    opening.style.display = "none";
  }, 1900);
});

const effectCanvas = $("#effectsCanvas");
const effectContext = effectCanvas.getContext("2d");
let particles = [];

function resizeCanvas(canvas) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  if (canvas.getContext) canvas.getContext("2d").setTransform(ratio,0,0,ratio,0,0);
}

function animateEffects() {
  effectContext.clearRect(0,0,window.innerWidth,window.innerHeight);
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity || 0.03;
    p.rotation += p.spin || 0;
    p.life -= p.decay;
    effectContext.save();
    effectContext.globalAlpha = Math.max(p.life,0);
    effectContext.translate(p.x,p.y);
    effectContext.rotate(p.rotation);
    effectContext.fillStyle = p.color;
    if (p.shape === "heart") {
      effectContext.font = `${p.size}px serif`;
      effectContext.fillText("♥",0,0);
    } else if (p.shape === "rect") {
      effectContext.fillRect(-p.size/2,-p.size/3,p.size,p.size/2);
    } else {
      effectContext.beginPath();
      effectContext.arc(0,0,p.size,0,Math.PI*2);
      effectContext.fill();
    }
    effectContext.restore();
  });
  requestAnimationFrame(animateEffects);
}

resizeCanvas(effectCanvas);
animateEffects();

function createGiftParticles() {
  const rect = giftButton.getBoundingClientRect();
  const cx = rect.left + rect.width/2;
  const cy = rect.top + rect.height/2;
  for (let i=0;i<100;i++) {
    const angle = Math.random()*Math.PI*2;
    const speed = 2+Math.random()*7;
    particles.push({x:cx,y:cy,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,gravity:.02,size:3+Math.random()*5,rotation:0,spin:(Math.random()-.5)*.2,life:1,decay:.008+Math.random()*.008,color:["#ffd66b","#ff9ab6","#fff","#d9a84b"][i%4],shape:i%3?"circle":"heart"});
  }
}

function launchConfetti(count=120) {
  for (let i=0;i<count;i++) {
    particles.push({x:Math.random()*window.innerWidth,y:-20-Math.random()*200,vx:(Math.random()-0.5)*3,vy:2+Math.random()*4,gravity:.025,size:5+Math.random()*7,rotation:Math.random()*6,spin:(Math.random()-.5)*.15,life:1,decay:.002+Math.random()*.002,color:["#e6b85a","#f5b5c7","#fff","#b72f56","#7a1d3a"][i%5],shape:"rect"});
  }
}

function launchFireworks(count=6) {
  for (let burst=0;burst<count;burst++) {
    setTimeout(() => {
      const cx = window.innerWidth*(.15+Math.random()*.7);
      const cy = window.innerHeight*(.12+Math.random()*.45);
      for (let i=0;i<60;i++) {
        const angle=(Math.PI*2*i)/60;
        const speed=2+Math.random()*4;
        particles.push({x:cx,y:cy,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,gravity:.035,size:2+Math.random()*3,rotation:0,spin:0,life:1,decay:.012+Math.random()*.008,color:["#ffd66b","#ff8faa","#fff1bc","#c43c68"][i%4],shape:"circle"});
      }
    },burst*260);
  }
}

function createHeartBurst() {
  const container = $("#heartBurst");
  for (let i=0;i<28;i++) {
    const heart=document.createElement("i");
    heart.textContent="♥";
    heart.style.position="absolute";
    heart.style.left="50%";
    heart.style.top="45%";
    heart.style.fontSize=`${12+Math.random()*24}px`;
    const angle=(Math.PI*2*i)/28;
    heart.animate([
      {transform:"translate(-50%,-50%) scale(.2)",opacity:0},
      {transform:`translate(${Math.cos(angle)*220}px,${Math.sin(angle)*220}px) scale(1)`,opacity:.9,offset:.55},
      {transform:`translate(${Math.cos(angle)*340}px,${Math.sin(angle)*340}px) scale(.4)`,opacity:0}
    ],{duration:3000,easing:"ease-out",fill:"forwards"});
    container.appendChild(heart);
  }
}

setInterval(() => {
  if (!document.body.classList.contains("opened")) return;
  const heart=document.createElement("i");
  heart.textContent=["♥","♡","❥"][Math.floor(Math.random()*3)];
  heart.style.left=`${Math.random()*100}%`;
  heart.style.setProperty("--drift",`${(Math.random()-0.5)*180}px`);
  heart.style.fontSize=`${12+Math.random()*24}px`;
  heart.style.animationDuration=`${7+Math.random()*7}s`;
  $("#floatingHearts").appendChild(heart);
  setTimeout(()=>heart.remove(),14000);
},700);

const starsCanvas=$("#starsCanvas");
const starsContext=starsCanvas.getContext("2d");
const stars=[];
function initStars(){
  resizeCanvas(starsCanvas);
  stars.length=0;
  for(let i=0;i<90;i++){
    stars.push({x:Math.random()*window.innerWidth,y:Math.random()*window.innerHeight,r:Math.random()*1.5+.2,a:Math.random(),s:.004+Math.random()*0.012});
  }
}
function drawStars(){
  starsContext.clearRect(0,0,window.innerWidth,window.innerHeight);
  stars.forEach(star=>{
    star.a+=star.s;
    starsContext.globalAlpha=.3+Math.abs(Math.sin(star.a))*.7;
    starsContext.fillStyle="#fff";
    starsContext.beginPath();
    starsContext.arc(star.x,star.y,star.r,0,Math.PI*2);
    starsContext.fill();
  });
  requestAnimationFrame(drawStars);
}
initStars();
drawStars();

window.addEventListener("resize",()=>{resizeCanvas(effectCanvas);initStars();});

const letterText = `Dear Mummy & Papaji,

Twenty-seven wonderful years of togetherness...

Your love, sacrifices, care, trust and blessings have made our family beautiful.

You both are the greatest inspiration of true love.

Thank you for everything.

May God always keep you smiling, healthy and together forever.

Happy Anniversary.

We Love You Forever ❤️`;

let letterStarted=false;
function typeLetter(){
  if(letterStarted)return;
  letterStarted=true;
  let i=0;
  const target=$("#letterContent");
  const timer=setInterval(()=>{
    target.textContent=letterText.slice(0,i++);
    if(i>letterText.length)clearInterval(timer);
  },25);
}

const galleryNames=["27 years of love","Temple blessings","Together always","Cherished moments","A beautiful journey","Home & happiness","Our inspiration","Golden memories","Family love","Sunshine together","Treasured smiles","Forever yours","Beautiful blessings"];
const galleryGrid=$("#galleryGrid");
for(let i=1;i<=13;i++){
  const card=document.createElement("article");
  card.className="gallery-card";
  card.innerHTML=`<img src="images/memory-${String(i).padStart(2,"0")}.jpg" alt="${galleryNames[i-1]}" loading="lazy"><span>${galleryNames[i-1]}</span>`;
  card.addEventListener("click",()=>openLightbox(i-1));
  galleryGrid.appendChild(card);
}

const lightbox=$("#lightbox");
let activePhoto=0;
function openLightbox(index){
  activePhoto=index;
  $("#lightboxImage").src=`images/memory-${String(index+1).padStart(2,"0")}.jpg`;
  lightbox.classList.add("active");
}
$("#lightboxClose").addEventListener("click",()=>lightbox.classList.remove("active"));
lightbox.addEventListener("click",e=>{if(e.target===lightbox)lightbox.classList.remove("active");});
$("#lightboxPrev").addEventListener("click",()=>openLightbox((activePhoto+12)%13));
$("#lightboxNext").addEventListener("click",()=>openLightbox((activePhoto+1)%13));
window.addEventListener("keydown",e=>{
  if(e.key==="Escape")lightbox.classList.remove("active");
  if(e.key==="ArrowLeft"&&lightbox.classList.contains("active"))openLightbox((activePhoto+12)%13);
  if(e.key==="ArrowRight"&&lightbox.classList.contains("active"))openLightbox((activePhoto+1)%13);
});

let countersStarted=false;
function animateCounters(){
  if(countersStarted)return;
  countersStarted=true;
  $$("[data-target]").forEach(counter=>{
    const target=Number(counter.dataset.target);
    const suffix=counter.dataset.suffix||"";
    const duration=1800;
    const start=performance.now();
    function tick(now){
      const progress=Math.min((now-start)/duration,1);
      const eased=1-Math.pow(1-progress,3);
      counter.textContent=Math.floor(target*eased)+suffix;
      if(progress<1)requestAnimationFrame(tick);
      else counter.textContent=target+suffix;
    }
    requestAnimationFrame(tick);
  });
}

const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    if(entry.target.id==="loveLetter")typeLetter();
    if(entry.target.id==="counter")animateCounters();
  });
},{threshold:.25});
$$(".section").forEach(section=>observer.observe(section));

$$(".leaf").forEach(leaf=>{
  leaf.addEventListener("click",()=>{
    const message=$("#blessingMessage");
    message.textContent=leaf.dataset.message;
    message.animate([{opacity:.2,transform:"translateY(8px) scale(.9)"},{opacity:1,transform:"translateY(0) scale(1)"}],{duration:450,easing:"ease-out"});
    launchFireworks(2);
    launchConfetti(35);
  });
});

$("#surpriseButton").addEventListener("click",()=>{
  launchFireworks(14);
  launchConfetti(220);
  const floating=$("#floatingHearts");
  for(let i=0;i<50;i++){
    setTimeout(()=>{
      const balloon=document.createElement("i");
      balloon.textContent=["🎈","♥","✨"][i%3];
      balloon.style.cssText=`position:fixed;z-index:36;left:${Math.random()*100}%;bottom:-40px;font-size:${22+Math.random()*25}px;animation:floatHeart ${5+Math.random()*4}s linear forwards;--drift:${(Math.random()-0.5)*220}px`;
      floating.appendChild(balloon);
      setTimeout(()=>balloon.remove(),10000);
    },i*70);
  }
  if(audioContext){
    musicNodes.forEach(node=>node.oscillator.frequency.setTargetAtTime(node.oscillator.frequency.value*1.06,audioContext.currentTime,0.5));
  }
  $("#final").scrollIntoView({behavior:"smooth"});
});
