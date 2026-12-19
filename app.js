const video = document.querySelector('#video');
const startButton = document.querySelector('#start-camera');
const stopButton = document.querySelector('#stop-camera');
const status = document.querySelector('#status');
const currentExpression = document.querySelector('#current-expression');
const currentScore = document.querySelector('#current-score');
const expressionList = document.querySelector('#expression-list');
const faceApi = window.faceapi;

const MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@a86f011d72124e5fb93e59d5c4ab98f699dd5c9c/weights';
const DETECTION_INTERVAL = 200;
const EXPRESSIONS = [
  { key: 'happy', label: 'Sonrisa' },
  { key: 'surprised', label: 'Sorpresa' },
  { key: 'sad', label: 'Tristeza' },
  { key: 'angry', label: 'Enfado' },
  { key: 'fearful', label: 'Miedo' },
  { key: 'disgusted', label: 'Desgusto' },
  { key: 'neutral', label: 'Neutral' }
];

const rows = new Map();
let stream = null;
let detectionTimer = null;
let detectorOptions = null;
let modelsPromise = null;
let detecting = false;

function setStatus(message, type = '') {
  status.textContent = message;
  if (type) {
    status.dataset.type = type;
  } else {
    delete status.dataset.type;
  }
}

for (const expression of EXPRESSIONS) {
  const row = document.createElement('div');
  row.className = 'expression-row';

  const label = document.createElement('span');
  label.className = 'expression-label';
  label.textContent = expression.label;

  const track = document.createElement('div');
  track.className = 'expression-track';

  const bar = document.createElement('div');
  bar.className = 'expression-bar';
  track.append(bar);

  const value = document.createElement('span');
  value.className = 'expression-value';
  value.textContent = '0%';

  row.append(label, track, value);
  expressionList.append(row);
  rows.set(expression.key, { bar, value });
}

function updateExpressionPanel(expressions) {
  if (!expressions) {
    currentExpression.textContent = 'Sin rostro';
    currentScore.textContent = '—';
    for (const { bar, value } of rows.values()) {
      bar.style.width = '0%';
      value.textContent = '0%';
    }
    return;
  }

  let topExpression = EXPRESSIONS[0];
  let topScore = -1;

  for (const expression of EXPRESSIONS) {
    const score = Math.max(0, Math.min(1, expressions[expression.key] ?? 0));
    const { bar, value } = rows.get(expression.key);
    bar.style.width = `${(score * 100).toFixed(1)}%`;
    value.textContent = `${Math.round(score * 100)}%`;

    if (score > topScore) {
      topExpression = expression;
      topScore = score;
    }
  }

  currentExpression.textContent = topExpression.label;
  currentScore.textContent = `${Math.round(topScore * 100)}%`;
}

function getDetectorOptions() {
  if (!detectorOptions) {
    detectorOptions = new faceApi.TinyFaceDetectorOptions({
      inputSize: 320,
      scoreThreshold: 0.35
    });
  }
  return detectorOptions;
}

function loadModels() {
  if (!faceApi) {
    return Promise.reject(new Error('Face API no está disponible'));
  }

  if (!modelsPromise) {
    modelsPromise = Promise.all([
      faceApi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceApi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
    ]).catch((error) => {
      modelsPromise = null;
      throw error;
    });
  }

  return modelsPromise;
}

async function detectFrame() {
  if (!detecting) {
    return;
  }

  if (video.readyState >= 2) {
    try {
      const result = await faceApi
        .detectSingleFace(video, getDetectorOptions())
        .withFaceExpressions();
      updateExpressionPanel(result?.expressions ?? null);
    } catch (error) {
      console.error('Error durante la detección facial:', error);
      updateExpressionPanel(null);
    }
  }

  if (detecting) {
    detectionTimer = window.setTimeout(detectFrame, DETECTION_INTERVAL);
  }
}

function stopCamera() {
  detecting = false;

  if (detectionTimer !== null) {
    window.clearTimeout(detectionTimer);
    detectionTimer = null;
  }

  if (stream) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
    stream = null;
  }

  video.srcObject = null;
  startButton.disabled = false;
  stopButton.disabled = true;
  updateExpressionPanel(null);
}

async function startCamera() {
  startButton.disabled = true;
  stopButton.disabled = true;

  try {
    setStatus('Cargando modelos de detección...');
    await loadModels();
  } catch {
    setStatus('No se pudieron cargar los modelos. Comprueba la conexión a internet.', 'error');
    startButton.disabled = false;
    return;
  }

  try {
    setStatus('Solicitando permiso de cámara...');
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: 'user',
        width: { ideal: 640 },
        height: { ideal: 480 }
      }
    });
    video.srcObject = stream;
    await video.play();
  } catch (error) {
    stopCamera();
    const messages = {
      NotAllowedError: 'Permiso de cámara denegado. Habilítalo en la configuración del navegador.',
      NotFoundError: 'No se encontró ninguna cámara disponible.',
      NotReadableError: 'La cámara no está disponible o está siendo utilizada por otra aplicación.'
    };
    setStatus(messages[error.name] ?? 'No se pudo iniciar la cámara.', 'error');
    return;
  }

  detecting = true;
  stopButton.disabled = false;
  setStatus('Cámara activa. Muestre su rostro a la cámara.', 'success');
  detectFrame();
}

startButton.addEventListener('click', startCamera);
stopButton.addEventListener('click', () => {
  stopCamera();
  setStatus('Cámara detenida.');
});

window.addEventListener('pagehide', () => {
  if (stream) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }
});

if (!faceApi) {
  setStatus('No se pudo cargar la librería de detección. Comprueba la conexión a internet.', 'error');
  startButton.disabled = true;
} else if (!navigator.mediaDevices?.getUserMedia) {
  setStatus('La cámara requiere una página servida por HTTPS o localhost.', 'error');
  startButton.disabled = true;
}
