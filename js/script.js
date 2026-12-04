/* =========================================================
   1. CAMPO DE ESTRELLAS CON CANVAS
   ========================================================= */
const canvas = document.getElementById('galaxy');
const ctx = canvas.getContext('2d');

let stars = [];
let particles = []; // 👈 NUEVO
let shootingStars = [];
let W, H;
let mouseX = 0; 
let mouseY = 0;

// Referencias al DOM
const music = document.getElementById('music');
const musicBtn = document.getElementById('music-btn');
const nextBtn = document.getElementById('next-btn');
const prevBtn = document.getElementById('prev-btn'); // 👈 NUEVO
const iconPlay = musicBtn.querySelector('.icon-play');
const iconPause = musicBtn.querySelector('.icon-pause');

// 🎵 PLAYLIST (Aquí pones los nombres de tus canciones)
const playlist = [
  'audio/cancion7.mp3', // 👈 Esta suena primero
  'audio/cancion6.mp3',  
  'audio/cancion4.mp3',
  'audio/cancion2.mp3',
  'audio/cancion3.mp3',
  'audio/cancion1.mp3',
  'audio/cancion5.mp3'
];
let currentTrack = 0;// Empezamos en la canción 0 (la primera)

/* --- Estado de audio (declarado aquí para que exista desde el inicio) --- */
let audioCtx = null;
let analyser = null;
let frequencyData = null;
const smoothLevels = new Array(64).fill(0);

// Coordenadas relativas (0 a 1). Forman un corazón.
const constellationPoints = [
  { x: 0.5, y: 0.35 }, // Centro superior (el hueco del corazón)
  { x: 0.4, y: 0.25 }, // Arriba izquierda
  { x: 0.25, y: 0.35 }, // Medio izquierda
  { x: 0.5, y: 0.55 }, // Punta inferior
  { x: 0.75, y: 0.35 }, // Medio derecha
  { x: 0.6, y: 0.25 }, // Arriba derecha
  { x: 0.5, y: 0.35 }  // Volvemos a cerrar el corazón
]; 

// Ajusta el canvas al tamaño real de la ventana
function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
resize();
window.addEventListener('mousemove', (e) => {// si cambia el tamaño, recalcula
// Actualizar el canvas cuando el móvil rota o la barra de direcciones cambia
window.addEventListener('orientationchange', resize);
    mouseX = (e.clientX - window.innerWidth / 2) * 0.05;
    mouseY = (e.clientY - window.innerHeight / 2) * 0.05;
});

// --- Clase Star: cada estrella es un objeto con su propia lógica ---
class Star {
  constructor() {
    this.reset();
    this.y = Math.random() * H; // arranca repartida
  }
  reset() {
    this.x = Math.random() * W;
    this.y = -10;
    this.radius = Math.random() * 1.5 + 0.3;
    this.speed = Math.random() * 0.3 + 0.05;
    this.twinkle = Math.random() * Math.PI * 2; // desfase para titileo
    this.hue = Math.random() > 0.7 ? 280 : 220; // violeta o azul
  }
  update() {
    this.y += this.speed;
    this.twinkle += 0.02;
    if (this.y > H + 10) this.reset();
  }
  draw() {
    const alpha = 0.4 + Math.sin(this.twinkle) * 0.4;
    
    // 👇 AQUÍ APLICAMOS EL PARALLAX
    // Las estrellas más grandes (más cercanas) se mueven más
    const depth = this.radius * 0.8; 
    const px = this.x + mouseX * depth;
    const py = this.y + mouseY * depth;

    ctx.beginPath();
    ctx.arc(px, py, this.radius, 0, Math.PI * 2); // Usamos px y py
    ctx.fillStyle = `hsla(${this.hue}, 90%, 85%, ${alpha})`;
    ctx.fill();
  }
}

// Crea 200 estrellas (o menos en móviles por rendimiento)
const starCount = window.innerWidth < 700 ? 100 : 200;
for (let i = 0; i < starCount; i++) stars.push(new Star());

// --- Estrella fugaz ---
class ShootingStar {
  constructor() {
    this.x = Math.random() * W * 0.8;
    this.y = Math.random() * H * 0.4;
    this.len = Math.random() * 120 + 80;
    this.speed = Math.random() * 8 + 6;
    this.angle = Math.PI / 4; // 45 grados
    this.life = 1;
  }
  update() {
    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;
    this.life -= 0.012;
  }
  draw() {
    const tailX = this.x - Math.cos(this.angle) * this.len;
    const tailY = this.y - Math.sin(this.angle) * this.len;
    const grad = ctx.createLinearGradient(this.x, this.y, tailX, tailY);
    grad.addColorStop(0, `rgba(255,255,255,${this.life})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
  }
}

// Bucle principal de animación
function animate() {
  ctx.clearRect(0, 0, W, H);
  
  stars.forEach(s => { s.update(); s.draw(); });
  shootingStars.forEach((s, i) => {
    s.update();
    s.draw();
    if (s.life <= 0) shootingStars.splice(i, 1);
  });

  // 👇 NUEVO: Actualizar y dibujar las partículas de la sorpresa 👇
  particles.forEach((p, index) => {
    p.update();
    p.draw();
    if (p.life <= 0) particles.splice(index, 1); // Borrar si ya no se ve
  });

  drawEqualizer();
  drawConstellation();

  requestAnimationFrame(animate);
}
animate();

// Lanza una estrella fugaz cada 3-6 segundos
function maybeShoot() {
  if (Math.random() < 0.5) shootingStars.push(new ShootingStar());
  setTimeout(maybeShoot, Math.random() * 3000 + 3000);
}
maybeShoot();

/* =========================================================
   2. SCROLL REVEAL con IntersectionObserver
   ========================================================= */
const reveals = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target); // solo una vez
    }
  });
}, { threshold: 0.15 });

reveals.forEach(el => observer.observe(el));

/* =========================================================
   3. CONTADOR DE TIEMPO JUNTOS
   ========================================================= */
// ⚠️ CAMBIA esta fecha por la de ustedes: new Date(AÑO, MES-1, DÍA, HORA, MIN)
// Ej: 14 de febrero de 2023 a las 20:30 → new Date(2023, 1, 14, 20, 30)
const startDate = new Date(2023, 7, 31, 17, 30);

function updateCounter() {
  const now = new Date();
  const diff = now - startDate;

  const days  = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins  = Math.floor((diff / (1000 * 60)) % 60);
  const secs  = Math.floor((diff / 1000) % 60);

  document.getElementById('days').textContent  = days;
  document.getElementById('hours').textContent = hours;
  document.getElementById('mins').textContent  = mins;
  document.getElementById('secs').textContent  = secs;
}
updateCounter();
setInterval(updateCounter, 1000);

/* =========================================================
   4. REPRODUCTOR DE MÚSICA + WEB AUDIO API
   ========================================================= */
music.volume = 0.5;
let sourceNode = null;

// 1. La función que conecta el audio
function initAudioContext() {
  if (audioCtx) return; // Si ya existe, no hacer nada

  // Creamos el contexto
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 128;
  analyser.smoothingTimeConstant = 0.75;
  
  // Conectamos
  sourceNode = audioCtx.createMediaElementSource(music);
  sourceNode.connect(analyser);
  analyser.connect(audioCtx.destination);
  
  frequencyData = new Uint8Array(analyser.frequencyBinCount);
  
  console.log("✅ AudioContext conectado y listo para el ecualizador");
}

// 1. Función para cambiar de canción
function loadTrack(index) {
  music.src = playlist[index];
  music.load(); // Obliga al navegador a cargar la nueva canción
}

// 2. Evento del botón Play/Pause
musicBtn.addEventListener('click', async () => {
  initAudioContext(); // Nos aseguramos que el audio esté conectado
  
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  if (music.paused) {
    music.play();
  } else {
    music.pause();
  }
});

// 3. Evento del botón Siguiente
nextBtn.addEventListener('click', () => {
  currentTrack = (currentTrack + 1) % playlist.length;
  loadTrack(currentTrack);
  music.play();
});

// 👇 NUEVO: Evento del botón Anterior
prevBtn.addEventListener('click', () => {
  // La fórmula para ir hacia atrás: (índice - 1 + total) % total
  currentTrack = (currentTrack - 1 + playlist.length) % playlist.length;
  loadTrack(currentTrack);
  music.play();
});

// 4. Cuando una canción termina, salta a la siguiente
music.addEventListener('ended', () => {
  currentTrack = (currentTrack + 1) % playlist.length;
  loadTrack(currentTrack);
  music.play();
});

// 5. Sincronizar iconos
music.addEventListener('play', async () => {
  initAudioContext();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  
  iconPlay.style.display = 'none';
  iconPause.style.display = 'block';
  musicBtn.classList.add('playing');
});

music.addEventListener('pause', () => {
  iconPlay.style.display = 'block';
  iconPause.style.display = 'none';
  musicBtn.classList.remove('playing');
});


/* =========================================================
   5. DIBUJAR EL ECUALIZADOR EN EL CANVAS
   ========================================================= */
function drawEqualizer() {
  // Si por alguna razón no hay analizador aún, no intentes dibujar
  if (!analyser || !frequencyData) return;

  const barCount = 64;
  const barWidth = W / barCount;
  const maxHeight = Math.min(160, H * 0.22);

  // 🔍 PRUEBA DE DIAGNÓSTICO: Lee las frecuencias
  analyser.getByteFrequencyData(frequencyData);
  
  // Si quieres ver si los datos llegan, descomenta la siguiente línea:
  // if (frequencyData[10] > 0) console.log("Datos llegando! Fuerza:", frequencyData[10]);

  for (let i = 0; i < barCount; i++) {
    const target = frequencyData[i] / 255; // Valor real entre 0 y 1
    
    // Interpolación suave
    smoothLevels[i] += (target - smoothLevels[i]) * 0.18;
    const level = smoothLevels[i];

    // Si la barra es muy bajita, sáltala para no dibujar basura
    if (level < 0.01) continue;

    const barHeight = level * maxHeight;
    const x = i * barWidth + barWidth * 0.15;
    const w = barWidth * 0.7;
    const baseY = H - 60; 
    const y = baseY - barHeight;

    // Gradiente de color
    const gradient = ctx.createLinearGradient(0, baseY, 0, y);
    gradient.addColorStop(0,   `rgba(120,  80, 220, ${0.4 + level * 0.6})`);
    gradient.addColorStop(0.5, `rgba(200, 120, 255, ${0.4 + level * 0.6})`);
    gradient.addColorStop(1,   `rgba(255, 210, 255, ${0.3 + level * 0.7})`);

    ctx.fillStyle = gradient;
    ctx.shadowColor = 'rgba(190, 130, 255, 0.9)';
    ctx.shadowBlur = level * 25; 
    ctx.fillRect(x, y, w, barHeight);
    ctx.shadowBlur = 0; 
  }
}
// Intento de autoplay silencioso → algunos navegadores lo permiten si está muteado.
// Si no, el usuario pulsa el botón. Buena práctica: NUNCA molestar con sonido sin permiso.
music.play().catch(() => {
  // Bloqueado por el navegador → no pasa nada, el botón está disponible
  console.log('Autoplay bloqueado, el usuario puede activar la música con el botón 🎵');
});

// Arranca la música al primer toque/clic en cualquier parte
function startMusicOnce() {
  music.play().catch(() => {});
  document.removeEventListener('click', startMusicOnce);
  document.removeEventListener('touchstart', startMusicOnce);
}
document.addEventListener('click', startMusicOnce);
document.addEventListener('touchstart', startMusicOnce);

/* =========================================================
   6. MODAL DE IMÁGENES (LIGHTBOX) Y ESTRELLAS EXTRA
   ========================================================= */
const modal = document.getElementById('image-modal');
const modalImg = document.getElementById('modal-img');
const closeModalBtn = document.querySelector('.close-modal');
const cards = document.querySelectorAll('.star-card');

cards.forEach(card => {
  card.addEventListener('click', (e) => {
    const img = card.querySelector('img');
    if (img) {
      // Abrimos el modal
      modal.classList.add('active');
      modalImg.src = img.src;

      // Lanzamos 5 estrellas fugaces de golpe como efecto especial
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          shootingStars.push(new ShootingStar());
        }, i * 200);
      }
    }
  });
});

closeModalBtn.addEventListener('click', () => {
  modal.classList.remove('active');
});

modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    modal.classList.remove('active');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal.classList.contains('active')) {
    modal.classList.remove('active');
  }
});


/* =========================================================
   7. EFECTO TILT 3D EN LAS TARJETAS
   ========================================================= */
const tiltCards = document.querySelectorAll('.star-card');

tiltCards.forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    
    // Calculamos la posición del mouse dentro de la tarjeta
    const x = e.clientX - rect.left; 
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Rotación máxima de 15 grados
    const rotateX = ((y - centerY) / centerY) * -15; 
    const rotateY = ((x - centerX) / centerX) * 15;

    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`;
  });

  card.addEventListener('mouseleave', () => {
    card.style.transform = `perspective(1000px) rotateX(0) rotateY(0) scale(1)`;
    card.style.transition = `transform 0.5s ease`;
  });
  
  card.addEventListener('mouseenter', () => {
    card.style.transition = 'none';
  });
});


/* =========================================================
   8. GENERADOR DE RAZONES
   ========================================================= */
const reasons = [
  "Porque tu sonrisa ilumina incluso mis días más oscuros.",
  "Porque a tu lado, hasta el silencio es mi lugar favorito.",
  "Porque tu risa es mi canción preferida.",
  "Porque eres mi constelación favorita en este universo.",
  "Porque cada día a tu lado es una aventura nueva.",
  "Porque me haces querer ser una mejor persona.",
  "Porque tu abrazo es mi lugar seguro. aunque solo te abrace una vez y me gusto mucho.",
  "Porque si el universo es infinito, mi amor por ti también lo es.",
  "Porque eres la estrella más brillante en toda mi galaxia.",
  "Porque antes de ti, mi cielo estaba oscuro, y llegaste a encender todas las estrellas.",
  "Porque no necesito buscar en el espacio exterior, mi lugar favorito en el universo eres tú.",
  "Porque hasta la luna siente envidia de lo mucho que brillas.",
  "Porque la forma en que arrugas la nariz cuando te ríes es mi vista favorita.",
  "Porque tu voz es mi sonido relajante favorito al final del día.",
  "Porque tienes el corazón más bonito y puro que he conocido.",
  "Porque me encanta la forma en que te emocionas por las cosas pequeñas.",
  "Porque incluso cuando estás enojada o seria, me pareces la persona más hermosa del mundo.",
  "Porque no importa a dónde vaya, si estás tú, estoy en casa.",
  "Porque con un solo abrazo tuyo se me olvidan todos los problemas. asi que necesito que me abraces mucho.",
  "Porque la paz que siento cuando duermo a tu lado no la cambio por nada.",
  "Porque un día sin hablar contigo se siente como una semana entera.",
  "Porque eres mi refugio seguro y mi lugar favorito en el mundo.",
  "Porque no imagino un futuro en el que no estés a mi lado.",
  "Porque quiero pasar el resto de mis días coleccionando recuerdos contigo.",
  "Porque cada día que pasa te amo más que el anterior, y no sé cómo es posible.",
  "Porque quiero envejecer de tu mano y seguir viéndote como la veo hoy.",
  "Porque me enamoro de ti una y otra vez, cada vez que te veo llegar.",
  "Porque sigues siendo mi persona favorita para ver peliculas un viernes, sabado y domingo."
];

const reasonText = document.getElementById('reason-text');
const reasonBtn = document.getElementById('reason-btn');
let lastReasonIndex = -1;

reasonBtn.addEventListener('click', () => {
  // Efecto de desvanecimiento
  reasonText.style.opacity = 0;
  
  setTimeout(() => {
    // Elegimos una razón diferente a la anterior
    let randomIndex;
    do {
      randomIndex = Math.floor(Math.random() * reasons.length);
    } while (randomIndex === lastReasonIndex && reasons.length > 1);
    
    lastReasonIndex = randomIndex;
    reasonText.textContent = `"${reasons[randomIndex]}"`;
    
    // Volvemos a mostrar el texto
    reasonText.style.opacity = 1;
  }, 300); // 300ms es el tiempo que tarda en desaparecer
});

/* =========================================================
   9. REGALO DE CUMPLEAÑOS (DESBLOQUEO EL 7 DE DICIEMBRE)
   ========================================================= */
const birthdayContainer = document.getElementById('birthday-container');

function updateBirthdayBox() {
  const now = new Date();
  // Fecha objetivo: 7 de Diciembre del año actual (Mes 11 en JS es Diciembre)
  const targetDate = new Date(now.getFullYear(), 11, 7, 0, 0, 0); 

  // Comprobamos si hoy es 7 de diciembre
  const isBirthday = (now.getMonth() === 11 && now.getDate() === 7);
 /* const isBirthday = true; // Forzamos a que sea su cumpleaños para probar*/
      if (isBirthday) {
    // 👇 AÑADE ESTA LÍNEA: Si ya está dibujado, que no vuelva a hacerlo
    if (document.querySelector('.unlocked')) return;
    // 🎉 ¡ES SU CUMPLEAÑOS! Mostramos el mensaje final y el regalo
    birthdayContainer.innerHTML = `
      <div class="unlocked">
        <h3>¡Feliz Cumpleaños, Mi Amor! 🎂🎈</h3>
        <p>Hoy el universo celebra el día en que llegó mi persona favorita.</p>
        
        <div class="gift-reveal">
          <p class="gift-text">Sé que en persona te daré tus nuevos audífonos Sony rosa para que disfrutes de la música, espero te guste las musicas... <br><strong>¡He creado una playlist para que la estrenes!</strong> 🎧✨</p>
          
          <div class="qr-container">
            <img src="img/qr-playlist.jpg" alt="Playlist de Spotify" class="qr-code">
          </div>
          
          <button id="bday-song-btn" class="btn-bday">🎵 Escuchar tu canción de cumpleaños</button>

          
        </div>
      </div>
    `;

    // Hacemos que el QR sea clickeable para que abra la playlist directo si está en el celular
    const qrImg = document.querySelector('.qr-code');
    qrImg.addEventListener('click', () => {
      // ⚠️ REEMPLAZA ESTE ENLACE POR EL DE TU PLAYLIST DE SPOTIFY
      window.open('https://open.spotify.com/playlist/T6MuraOXjWtSj0KviCGj6VY?si=14189202f7e04e22&pt=a7899a6de12477c3d539253d6b5e7d86', '_blank');
    });

    // Hacemos que el botón reproduzca la canción de cumpleaños
    const bdayBtn = document.getElementById('bday-song-btn');
    bdayBtn.addEventListener('click', () => {
      // Cambiamos la canción actual del reproductor
      music.src = 'audio/cumple.mp3';
      music.play();
      initAudioContext(); // Nos aseguramos de que el audio siga conectado al ecualizador
      // Opcional: cambiar el texto del botón mientras suena
      bdayBtn.textContent = '🎶 ¡Sonando! 🎶';
    });
        // 👇 AÑADE EL EVENTO PARA EL BOTÓN DE FUEGOS ARTIFICIALES 👇
       // 👇 AQUÍ LLAMAMOS A LA CELEBRACIÓN AUTOMÁTICA 👇
    startBirthdayCelebration();

     // 👇 AÑADE ESTA LÍNEA PARA DESBLOQUEAR LA CARTA FINAL 👇
    const finalLetter = document.getElementById('final-letter');
    if (finalLetter) {
      finalLetter.style.display = 'block'; // La hacemos visible
    }
  } else {
    // ⏳ Aún no es el día. Mostramos la cuenta regresiva
    const diff = targetDate - now;
    
    if (diff > 0) {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      birthdayContainer.innerHTML = `
        <div class="locked">
          <h3>🔒 Sorpresa Bloqueada</h3>
          <p>Este regalo se desbloqueará mágicamente el día de tu cumpleaños.</p>
          <div class="countdown-timer">
            <div class="time-block"><span class="num">${days}</span><small>Días</small></div>
            <div class="time-block"><span class="num">${hours}</span><small>Hrs</small></div>
            <div class="time-block"><span class="num">${mins}</span><small>Min</small></div>
            <div class="time-block"><span class="num">${secs}</span><small>Seg</small></div>
          </div>
        </div>
      `;
    } else {
        // Si ya pasó el 7 de diciembre de este año
        birthdayContainer.innerHTML = `<p>Espero que hayas tenido un feliz cumpleaños. ¡Te amo!</p>`;
    }
  }
}

// Ejecutamos la función cada segundo para que la cuenta regresiva corra
updateBirthdayBox();
setInterval(updateBirthdayBox, 1000);

/* =========================================================
   10. LLUVIA DE CORAZONES
   ========================================================= */
const heartsContainer = document.getElementById('hearts-container');
const heartEmojis = ['💖', '💕', '💗', '💓', '💘', '🌸']; // Puedes cambiar los emojis

function createHeart() {
  const heart = document.createElement('div');
  heart.classList.add('floating-heart');
  
  // Elegimos un emoji al azar
  heart.textContent = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];
  
  // Posición horizontal al azar (de 0% a 100% de la pantalla)
  heart.style.left = Math.random() * 100 + 'vw';
  
  // Tamaño al azar (entre 15px y 35px)
  heart.style.fontSize = (Math.random() * 20 + 15) + 'px';
  
  // Duración de la animación al azar (entre 5 y 10 segundos)
  heart.style.animationDuration = (Math.random() * 5 + 5) + 's';
  
  // Lo añadimos a la pantalla
  heartsContainer.appendChild(heart);
  
  // Lo borramos después de que termine la animación para no saturar la memoria
  setTimeout(() => {
    heart.remove();
  }, 10000); 
}

// Creamos un corazón nuevo cada 400 milisegundos
setInterval(createHeart, 400);


/* =========================================================
   11. CONSTELACIÓN ROMÁNTICA (CORAZÓN)
   ========================================================= */
function drawConstellation() {
  // 1. Dibujar las líneas que conectan las estrellas
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(200, 150, 255, 0.4)'; // Color lila semitransparente
  ctx.lineWidth = 1.2;
  ctx.shadowColor = 'rgba(255, 150, 220, 0.8)';
  ctx.shadowBlur = 8;

  constellationPoints.forEach((point, index) => {
    // Multiplicamos por W y H para que se adapte a la pantalla del celular o PC
    // Lo posicionamos en la parte superior derecha para que no moleste al texto
    const px = W * 0.75 + (point.x - 0.5) * W * 0.2; 
    const py = H * 0.2 + (point.y - 0.5) * H * 0.2;

    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  });
  ctx.stroke();

  // 2. Dibujar las estrellas brillantes en cada punto
  constellationPoints.forEach((point) => {
    const px = W * 0.75 + (point.x - 0.5) * W * 0.2;
    const py = H * 0.2 + (point.y - 0.5) * H * 0.2;
    
    // Efecto de parpadeo usando el tiempo
    const twinkle = 0.6 + Math.sin(Date.now() * 0.003 + px) * 0.4;

    ctx.beginPath();
    ctx.arc(px, py, 2 + twinkle * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 230, 255, ${twinkle})`;
    ctx.fill();
  });

  // Reseteamos las sombras para que no afecten a las demás estrellas
  ctx.shadowBlur = 0;
}

/* =========================================================
   12. BOTÓN SORPRESA (EXPLOSIÓN DE PARTÍCULAS)
   ========================================================= */
class Particle {
  // 👇 Añadimos el parámetro isFirework (por defecto es false)
  constructor(x, y, isFirework = false) {
    this.x = x;
    this.y = y;
    const angle = Math.random() * Math.PI * 2;
    
    // Si es fuego artificial, explota más rápido y lejos
    const speed = isFirework ? (Math.random() * 12 + 2) : (Math.random() * 6 + 3); 
    
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    
    this.life = 1;
    this.decay = isFirework ? (Math.random() * 0.02 + 0.01) : (Math.random() * 0.015 + 0.01);
    this.size = isFirework ? (Math.random() * 4 + 1) : (Math.random() * 6 + 2);
    
    if (isFirework) {
      // Colores de fiesta (Rojo, Dorado, Verde, Azul, Magenta, Blanco)
      this.color = ['#ff0000', '#ffd700', '#00ff00', '#00ffff', '#ff00ff', '#ffffff'][Math.floor(Math.random() * 6)];
    } else {
      // Colores románticos
      this.color = ['#ff6b9d', '#ffb3e6', '#a855f7', '#ffffff'][Math.floor(Math.random() * 4)];
    }
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.1; // Gravedad
    this.vx *= 0.97; // Fricción
    this.vy *= 0.97;
    this.life -= this.decay;
  }
  
  draw() {
    ctx.globalAlpha = Math.max(0, this.life);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.globalAlpha = 1.0;
  }
}

function launchFireworks() {
  // Lanzamos 5 explosiones en diferentes partes de la pantalla
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      // Posición aleatoria (X en toda la pantalla, Y en la mitad superior)
      const x = Math.random() * W;
      const y = Math.random() * (H * 0.6);
      
      // Creamos 50 partículas de fuego artificial por explosión
      for (let j = 0; j < 50; j++) {
        particles.push(new Particle(x, y, true)); // 👈 true activa el modo fiesta
      }
    }, i * 400); // Una explosión cada 0.4 segundos
  }
}

document.getElementById('surprise-btn').addEventListener('click', (e) => {
  // Obtenemos la posición del botón
  const rect = e.target.getBoundingClientRect();
  const startX = rect.left + rect.width / 2;
  const startY = rect.top + rect.height / 2;
  
  // Creamos 60 partículas de golpe
  for (let i = 0; i < 60; i++) {
    particles.push(new Particle(startX, startY));
  }
});

document.getElementById('surprise-btn').addEventListener('click', (e) => {
  const rect = e.target.getBoundingClientRect();
  const startX = rect.left + rect.width / 2;
  const startY = rect.top + rect.height / 2;
  
  // Evitar que el navegador colapse si se hace clic 100 veces
  if (particles.length > 200) return;

  // Creamos 40 partículas (suficiente para el efecto, menos lag)
  for (let i = 0; i < 40; i++) {
    particles.push(new Particle(startX, startY));
  }

  // 👇 Lógica para mostrar la frase 👇
  const msg = document.getElementById('surprise-message');
  msg.classList.add('show'); // Aparece con efecto zoom

  // Después de 5 segundos, se vuelve a ocultar
  setTimeout(() => {
    msg.classList.remove('show');
  }, 5000);
});

/* =========================================================
   13. CELEBRACIÓN AUTOMÁTICA DE CUMPLEAÑOS
   ========================================================= */
function startBirthdayCelebration() {
  // 1. Mostrar el mensaje gigante en el fondo
  const msg = document.getElementById('surprise-message');
  msg.textContent = "¡Feliz Cumpleaños, Neda! 🎉";
  msg.classList.add('show');

  // 2. Lanzar fuegos artificiales en ráfaga
  let rounds = 0;
  const maxRounds = 6; // Lanzará 6 rondas de explosiones

  // Primera explosión inmediata
  launchFireworks();

  // Lanzamos una nueva explosión cada 2.5 segundos
  const fireworkInterval = setInterval(() => {
    launchFireworks();
    rounds++;
    
    // Si llega a las 6 rondas, detenemos el intervalo
    if (rounds >= maxRounds) {
      clearInterval(fireworkInterval);
    }
  }, 2500);

  // 3. Ocultar el mensaje gigante después de 8 segundos
  setTimeout(() => {
    msg.classList.remove('show');
  }, 8000);
}


/* =========================================================
   14. RASTRO DE CORAZONES (CURSOR TRAIL)
   ========================================================= */
let lastTrailTime = 0;
const trailEmojis = ['💖', '✨', '💕', '🌸', '💫'];

function createTrailHeart(x, y) {
  const now = Date.now();
  
  // 👇 EL TRUCO: Solo creamos un corazón cada 60 milisegundos (16 por segundo)
  if (now - lastTrailTime < 60) return; 
  lastTrailTime = now;

  const heart = document.createElement('div');
  heart.className = 'cursor-heart';
  
  // Elegimos un emoji y tamaño al azar
  heart.textContent = trailEmojis[Math.floor(Math.random() * trailEmojis.length)];
  const size = Math.random() * 15 + 10; // Entre 10px y 25px
  heart.style.fontSize = `${size}px`;
  
  // Lo posicionamos exactamente donde está el mouse/dedo
  heart.style.left = `${x}px`;
  heart.style.top = `${y}px`;

  document.body.appendChild(heart);

  // Lo borramos del HTML después de 1 segundo (cuando termina la animación)
  setTimeout(() => {
    heart.remove();
  }, 1000);
}

// 1. Para Ordenadores (Mouse)
window.addEventListener('mousemove', (e) => {
  createTrailHeart(e.clientX, e.clientY);
});

// 2. Para Celulares (Dedo en la pantalla)
window.addEventListener('touchmove', (e) => {
  const touch = e.touches[0]; // Obtenemos el primer dedo en la pantalla
  createTrailHeart(touch.clientX, touch.clientY);
});

/* =========================================================
   15. PANTALLA DE LOGIN (CONTRASEÑA)
   ========================================================= */
const loginScreen = document.getElementById('login-screen');
const passwordInput = document.getElementById('password-input');
const loginBtn = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');

// 👇 AQUÍ PONES LA CONTRASEÑA. Formato: DDMM (Ej: 7 de diciembre = "0712")
const correctPassword = "0712"; 

// Comprobar si ya se logueó en esta sesión (para no pedirla cada vez que recargue)
if (sessionStorage.getItem('galaxia_logged') === 'true') {
  loginScreen.classList.add('hidden');
}

function checkPassword() {
  const input = passwordInput.value.trim();
  
  if (input === correctPassword) {
    // Contraseña correcta
    loginError.textContent = "";
    loginScreen.classList.add('hidden');
    sessionStorage.setItem('galaxia_logged', 'true');
    
    // 👇 LA MAGIA PARA MÓVILES ESTÁ AQUÍ 👇
    // 1. Inicializamos el audio INMEDIATAMENTE (sin setTimeout)
    initAudioContext();
    
    // 2. Si el navegador lo suspendió por seguridad, lo despertamos
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    // 3. Le damos play
    music.play().catch((err) => {
      console.log("El móvil bloqueó el audio automático. El usuario debe darle play.", err);
    });

  } else {
    // Contraseña incorrecta
    loginError.textContent = "Fecha incorrecta. ¡Pista: es un día muy especial! 🎂";
    passwordInput.classList.add('shake');
    passwordInput.value = '';
    
    setTimeout(() => {
      passwordInput.classList.remove('shake');
    }, 400);
  }
}

// Eventos para activar el botón
loginBtn.addEventListener('click', checkPassword);

// Para que funcione también si presiona "Enter"
passwordInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') checkPassword();
});