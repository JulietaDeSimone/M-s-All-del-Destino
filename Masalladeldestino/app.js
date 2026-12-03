"use strict";

// Los tres audios y las tres imágenes están incluidos en este proyecto.
// Para reemplazarlos, conservá estos nombres de archivo.
const EPISODIOS = [
  { id: "marcos", n: "01", titulo: "Marcos y Linda", lugar: "San Bernardo · Buenos Aires", tipo: "marcos", imagen: "assets/imagenes/marcos-linda.png", audio: "assets/audios/marcos-linda.mp3" },
  { id: "ventanillas", n: "02", titulo: "Bajar todas las ventanillas", lugar: "Nogoyá · Boston", tipo: "ventanillas", imagen: "assets/imagenes/bajar-ventanillas.png", audio: "assets/audios/bajar-ventanillas.mp3" },
  { id: "jungle", n: "03", titulo: "Jungle View", lugar: "Buenos Aires · Koh Muk", tipo: "jungle", imagen: "assets/imagenes/jungle-view.png", audio: "assets/audios/jungle-view.mp3" }
];

const $ = id => document.getElementById(id);
const audio = $("audio");
const tarjetas = $("tarjetas");
const btn = $("boton-play");
const barra = $("barra");
const volumen = $("volumen");
const silenciar = $("boton-silenciar");
const estado = $("estado");
const enlaceRescate = $("enlace-audio");
let elegido = 0;
let arrastrando = false;
let volumenAnterior = .8;
let mensajeTimer = null;
let tokenReproduccion = 0;

const hora = s => Number.isFinite(s) && s >= 0
  ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`
  : "--:--";

function pintarRango(input) {
  const rango = Number(input.max) - Number(input.min);
  const porcentaje = rango > 0 ? ((Number(input.value) - Number(input.min)) / rango) * 100 : 0;
  input.style.setProperty("--valor", `${porcentaje}%`);
}

function mostrarMensaje(texto, error = false) {
  clearTimeout(mensajeTimer);
  estado.textContent = texto;
  estado.classList.add("visible");
  estado.classList.toggle("error", error);
  if (!error) mensajeTimer = setTimeout(() => estado.classList.remove("visible"), 3300);
}
function borrarMensaje() {
  clearTimeout(mensajeTimer);
  estado.classList.remove("visible", "error");
}
function sonando() { return !audio.paused && !audio.ended; }
function estadoVisual() {
  const activo = sonando();
  $("ico-play").classList.toggle("oculto", activo);
  $("ico-pausa").classList.toggle("oculto", !activo);
  btn.setAttribute("aria-label", activo ? "Pausar" : "Reproducir");
  tarjetas.querySelectorAll(".tarjeta").forEach((t, i) => {
    const seleccionada = i === elegido;
    t.classList.toggle("activa", seleccionada);
    t.classList.toggle("sonando", seleccionada && activo);
    t.setAttribute("aria-pressed", String(seleccionada));
    const simbolo = t.querySelector(".play-burbuja");
    simbolo.innerHTML = seleccionada && activo
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zm7 0h3v14h-3z" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L19 12 8 19Z" fill="currentColor"/></svg>';
    t.setAttribute("aria-label", `${seleccionada && activo ? "Pausar" : "Escuchar"} ${EPISODIOS[i].titulo}`);
  });
}

function configurarVolumen(porcentaje) {
  const nivel = Math.max(0, Math.min(1, porcentaje / 100));
  audio.muted = nivel === 0;
  // HTMLMediaElement es la vía más robusta en Chrome y Safari.
  // El volumen del iPad puede ser controlado solo por sus botones físicos.
  try { audio.volume = nivel; } catch (_) { /* iPad antiguo: botones físicos */ }
  volumen.value = Math.round(nivel * 100);
  if (nivel > 0) volumenAnterior = nivel;
  pintarRango(volumen);
  silenciar.setAttribute("aria-label", nivel === 0 ? "Activar sonido" : "Silenciar");
  silenciar.classList.toggle("silenciado", nivel === 0);
}

function configurarEpisodio(indice) {
  const e = EPISODIOS[indice];
  if (!e) return;
  tokenReproduccion++;
  audio.pause();
  elegido = indice;
  document.body.dataset.episodio = e.tipo;
  // Rutas locales relativas al index.html, sin dependencias externas.
  // Asignar src en el mismo clic permite que play() preserve el gesto del usuario.
  audio.src = e.audio;
  $("titulo-pista").textContent = e.titulo;
  $("miniatura").src = e.imagen;
  $("miniatura").alt = `Portada de ${e.titulo}`;
  $("actual-tiempo").textContent = "0:00";
  $("total-tiempo").textContent = "--:--";
  barra.value = "0";
  pintarRango(barra);
  enlaceRescate.href = e.audio;
  enlaceRescate.classList.remove("visible");
  borrarMensaje();
  estadoVisual();
}

function reproducir() {
  // Se llama DIRECTAMENTE desde el toque o clic del usuario, requisito de iPad/Safari.
  const intento = ++tokenReproduccion;
  try {
    if (audio.ended) audio.currentTime = 0;
    const promesa = audio.play();
    if (promesa && typeof promesa.catch === "function") {
      promesa.catch(error => {
        if (intento !== tokenReproduccion) return;
        console.error("Error al reproducir", EPISODIOS[elegido].audio, error);
        mostrarMensaje("No se pudo reproducir. Extraé el ZIP completo o abrí «Abrir MP3» para comprobar el archivo.", true);
        enlaceRescate.classList.add("visible");
        estadoVisual();
      });
    }
  } catch (error) {
    console.error(error);
    mostrarMensaje("No se pudo abrir el audio. Extraé el ZIP completo o comprobá Apache.", true);
    enlaceRescate.classList.add("visible");
  }
}

function alternar() {
  if (sonando()) {
    tokenReproduccion++;
    audio.pause();
  } else {
    reproducir();
  }
}

function crearTarjetas() {
  tarjetas.innerHTML = EPISODIOS.map((e, i) => `
    <button class="tarjeta${i === 0 ? " activa" : ""}" data-tipo="${e.tipo}" data-indice="${i}" type="button" aria-label="Escuchar ${e.titulo}" aria-pressed="${i === 0}">
      <div class="foto">
        <img src="${e.imagen}" alt="Portada de ${e.titulo}" draggable="false">
        <span class="play-burbuja" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5L19 12 8 19Z" fill="currentColor"/></svg></span>
      </div>
      <div class="tarjeta-info">
        <span class="nro">RELATO ${e.n}<span class="onda-activa" aria-hidden="true"><i></i><i></i><i></i><i></i></span></span>
        <span class="nombre">${e.titulo}</span>
        <span class="lugar">${e.lugar}</span>
      </div>
    </button>
  `).join("");

  tarjetas.addEventListener("click", ev => {
    const tarjeta = ev.target.closest(".tarjeta");
    if (!tarjeta) return;
    const indice = Number(tarjeta.dataset.indice);
    if (indice === elegido) alternar();
    else {
      configurarEpisodio(indice);
      reproducir();
    }
  });
  btn.addEventListener("click", alternar);
  volumen.addEventListener("input", () => configurarVolumen(Number(volumen.value)));
  silenciar.addEventListener("click", () => configurarVolumen(Number(volumen.value) === 0 ? volumenAnterior * 100 : 0));

  barra.addEventListener("pointerdown", () => arrastrando = true);
  barra.addEventListener("input", () => {
    arrastrando = true;
    pintarRango(barra);
    if (Number.isFinite(audio.duration)) $("actual-tiempo").textContent = hora((Number(barra.value) / 1000) * audio.duration);
  });
  barra.addEventListener("change", () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Number(barra.value) / 1000 * audio.duration;
    arrastrando = false;
  });
  barra.addEventListener("pointerup", () => arrastrando = false);

  audio.addEventListener("loadedmetadata", () => $("total-tiempo").textContent = hora(audio.duration));
  audio.addEventListener("durationchange", () => $("total-tiempo").textContent = hora(audio.duration));
  audio.addEventListener("timeupdate", () => {
    if (arrastrando) return;
    barra.value = Number.isFinite(audio.duration) && audio.duration > 0
      ? Math.round(audio.currentTime / audio.duration * 1000) : 0;
    pintarRango(barra);
    $("actual-tiempo").textContent = hora(audio.currentTime);
  });
  ["playing", "play", "pause", "ended"].forEach(nombre => audio.addEventListener(nombre, () => {
    estadoVisual();
    if (nombre === "playing") { borrarMensaje(); enlaceRescate.classList.remove("visible"); }
  }));
  audio.addEventListener("error", () => {
    const e = EPISODIOS[elegido];
    const codigo = audio.error ? audio.error.code : "?";
    console.error("Audio error", codigo, audio.currentSrc);
    mostrarMensaje(`No se encontró el audio de «${e.titulo}». Extraé el ZIP completo o abrí el MP3.`, true);
    enlaceRescate.classList.add("visible");
  });

  configurarEpisodio(0);
  configurarVolumen(80);
}

function animarViajes() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const viajes = [
    {ruta: $("ruta-auto"), vehiculo: $("auto-movil"), duracion: 15500, inicio: 1200},
    {ruta: $("ruta-avion"), vehiculo: $("avion-movil"), duracion: 22000, inicio: 5500}
  ].map(e => ({...e, longitud: e.ruta.getTotalLength()}));
  const inicio = performance.now();
  let enPantalla = true;
  document.addEventListener("visibilitychange", () => enPantalla = !document.hidden);
  function fotograma(t) {
    if (enPantalla) viajes.forEach(e => {
      const ciclo = ((t - inicio + e.inicio) % (e.duracion * 2)) / e.duracion;
      const idaVuelta = ciclo <= 1 ? ciclo : 2 - ciclo;
      const progreso = 0.5 - Math.cos(Math.PI * idaVuelta) / 2;
      const p = e.ruta.getPointAtLength(e.longitud * progreso);
      const siguiente = e.ruta.getPointAtLength(Math.min(e.longitud, e.longitud * progreso + 2));
      const angulo = Math.atan2(siguiente.y - p.y, siguiente.x - p.x) * 180 / Math.PI;
      e.vehiculo.setAttribute("transform", `translate(${p.x},${p.y}) rotate(${angulo})`);
    });
    requestAnimationFrame(fotograma);
  }
  requestAnimationFrame(fotograma);
}

crearTarjetas();
animarViajes();
