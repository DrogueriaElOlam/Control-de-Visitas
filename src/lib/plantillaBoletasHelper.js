// Droguería El Olam - Motor de Carga Masiva Ultrarrápida, Renderizado Exacto WYSIWYG (Canvas), Impresión Oficial e Historial en la Nube para Plantilla de Boletas
import { supabase } from './supabase.js';
import { LOGO_DATA_URI } from './logo';
import { injectPrintFeatures, downloadHtmlFile } from './printHtmlHelper';

export const BOLETAS_HISTORY_LOCAL_KEY = 'olam_plantilla_boletas_history_v1';
export const BOLETAS_CLOUD_DATE_KEY = '2099-12-18';
export const BOLETAS_LEGACY_CLOUD_DATE_KEY = '2099-12-24';
const BOLETAS_IDB_NAME = 'olam_boletas_idb_v1';
const BOLETAS_IDB_STORE_RECORDS = 'records';
const BOLETAS_IDB_STORE_DRAFTS = 'drafts';

export const OFFICIAL_VENDORS_LIST = [
  'Ana Lucia Marroquin',
  'Antonio Celada',
  'Danny Perez',
  'Elias Quiej',
  'Elio Caceros',
  'Erick Curley',
  'Estuardo Cordova',
  'Jessica Noriega',
  'Josue Aguilar',
  'Karina Pineda',
  'Klissman Hernandez',
  'Wally Natareno'
];

// Caché en memoria de objetos HTMLImageElement para dibujo instantáneo en Canvas
const imageElementCache = new Map();

export function loadImageElement(src) {
  if (!src) return Promise.resolve(null);
  if (imageElementCache.has(src)) {
    const cached = imageElementCache.get(src);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      return Promise.resolve(cached);
    }
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      imageElementCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Dibuja una boleta en un Canvas aplicando exactamente la rotación, escala (ampliación),
 * posición X/Y, brillo y contraste tal y como se ve en pantalla.
 * Garantiza que al rotar 90°/270° o ampliar, la imagen se encuadre igual en pantalla, impresión y PDF.
 */
export function drawBoletaOnCanvas(ctx, img, settings = {}, canvasWidth = 800, canvasHeight = 1000) {
  if (!ctx) return;

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  if (!img) {
    ctx.restore();
    return;
  }

  const scale = Number(settings.scale) || 1;
  const rotation = Number(settings.rotation) || 0;
  const brightness = Number(settings.brightness) || 100;
  const contrast = Number(settings.contrast) || 100;
  const offsetX = Number(settings.offsetX) || 0;
  const offsetY = Number(settings.offsetY) || 0;

  const pad = 14;
  const availW = canvasWidth - pad * 2;
  const availH = canvasHeight - pad * 2;

  const rad = (rotation * Math.PI) / 180;
  const absCos = Math.abs(Math.cos(rad));
  const absSin = Math.abs(Math.sin(rad));

  const imgW = img.naturalWidth || img.width || 1;
  const imgH = img.naturalHeight || img.height || 1;

  // Calcular dimensiones envolventes tras la rotación para que al girar 90° encaje completa sin cortarse
  const rotatedW = imgW * absCos + imgH * absSin;
  const rotatedH = imgW * absSin + imgH * absCos;

  const baseFitScale = Math.min(availW / rotatedW, availH / rotatedH);
  const drawW = imgW * baseFitScale;
  const drawH = imgH * baseFitScale;

  // Desplazamiento X / Y en coordenadas reales de la casilla (siempre horizontal y vertical respecto a la hoja)
  const shiftX = (offsetX / 100) * (canvasWidth * 0.45);
  const shiftY = (offsetY / 100) * (canvasHeight * 0.45);

  ctx.translate(canvasWidth / 2 + shiftX, canvasHeight / 2 + shiftY);
  ctx.rotate(rad);
  ctx.scale(scale, scale);

  if (brightness !== 100 || contrast !== 100) {
    try {
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    } catch (_) {}
  }

  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

/**
 * Genera una imagen JPG ya procesada ("horneada") con todas las modificaciones visuales
 * (rotación, zoom/escala, desplazamiento, brillo y contraste) en proporción exacta 4:5.
 */
export async function bakeBoletaToDataUrl(boletaObj, canvasWidth = 880, canvasHeight = 1100) {
  if (!boletaObj || !boletaObj.src) return null;
  const img = await loadImageElement(boletaObj.src);
  if (!img) return boletaObj.src;

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');
  drawBoletaOnCanvas(ctx, img, boletaObj, canvasWidth, canvasHeight);
  return canvas.toDataURL('image/jpeg', 0.9);
}

/**
 * Procesa en paralelo todas las boletas de la plantilla para obtener sus imágenes finales
 * exactamente como se ven en pantalla antes de imprimir o exportar.
 */
export async function bakeAllBoletasMap(images = {}) {
  const keys = Object.keys(images).filter((k) => Boolean(images[k]?.src));
  const bakedMap = {};

  await Promise.all(
    keys.map(async (key) => {
      const item = images[key];
      const bakedDataUrl = await bakeBoletaToDataUrl(item, 880, 1100);
      bakedMap[key] = {
        ...item,
        bakedSrc: bakedDataUrl || item.src
      };
    })
  );

  return bakedMap;
}

/**
 * Optimiza y comprime una imagen en milisegundos usando Canvas en paralelo.
 * Reduce fotos pesadas de celular (5-10MB) a ~65-95KB nítidos para carga instantánea y guardado en nube.
 */
export function compressBoletaImage(file, maxDimension = 1200, quality = 0.84) {
  return new Promise((resolve) => {
    if (!file) {
      resolve(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const optimizedDataUrl = canvas.toDataURL('image/jpeg', quality);
        URL.revokeObjectURL(objectUrl);

        resolve({
          src: optimizedDataUrl,
          name: file.name || 'boleta.jpg',
          scale: 1,
          rotation: 0,
          brightness: 100,
          contrast: 100,
          offsetX: 0,
          offsetY: 0
        });
      } catch (err) {
        console.warn('Fallback FileReader en compresión de boleta:', err);
        URL.revokeObjectURL(objectUrl);
        const reader = new FileReader();
        reader.onload = (ev) => {
          resolve({
            src: ev.target.result,
            name: file.name || 'boleta.jpg',
            scale: 1,
            rotation: 0,
            brightness: 100,
            contrast: 100,
            offsetX: 0,
            offsetY: 0
          });
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const reader = new FileReader();
      reader.onload = (ev) => {
        resolve({
          src: ev.target.result,
          name: file.name || 'boleta.jpg',
          scale: 1,
          rotation: 0,
          brightness: 100,
          contrast: 100,
          offsetX: 0,
          offsetY: 0
        });
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Procesa múltiples archivos de boletas simultáneamente en paralelo.
 */
export async function processMultipleBoletasFast(fileList) {
  const files = Array.from(fileList || []).filter(
    (f) => f && (f.type?.startsWith('image/') || /\.(jpg|jpeg|png|webp|bmp|heic)$/i.test(f.name || ''))
  );
  if (files.length === 0) return [];

  const results = await Promise.all(files.map((file) => compressBoletaImage(file)));
  return results.filter(Boolean);
}

/**
 * Distribuye automáticamente un lote de imágenes en las casillas disponibles (4 por página),
 * creando automáticamente todas las páginas necesarias.
 */
export function distributeBoletasIntoGrid(currentPages, currentImages, newBoletaObjects, startBoxId = null) {
  const updatedImages = { ...(currentImages || {}) };
  let maxPage = Math.max(1, ...(currentPages || [1]));

  let startLinearIndex = 0;
  if (startBoxId && typeof startBoxId === 'string' && startBoxId.includes('-')) {
    const [pStr, bStr] = startBoxId.split('-');
    const pNum = parseInt(pStr, 10) || 1;
    const bNum = parseInt(bStr, 10) || 1;
    startLinearIndex = (pNum - 1) * 4 + (bNum - 1);
  }

  let currentLinearIndex = startLinearIndex;

  for (const boletaObj of newBoletaObjects) {
    if (!startBoxId || newBoletaObjects.length > 1) {
      while (true) {
        const pageNum = Math.floor(currentLinearIndex / 4) + 1;
        const boxNum = (currentLinearIndex % 4) + 1;
        const candidateId = `${pageNum}-${boxNum}`;
        if (startBoxId && candidateId === startBoxId && boletaObj === newBoletaObjects[0]) {
          break;
        }
        if (!updatedImages[candidateId]) {
          break;
        }
        currentLinearIndex++;
      }
    }

    const targetPage = Math.floor(currentLinearIndex / 4) + 1;
    const targetBox = (currentLinearIndex % 4) + 1;
    const targetBoxId = `${targetPage}-${targetBox}`;

    updatedImages[targetBoxId] = boletaObj;
    if (targetPage > maxPage) {
      maxPage = targetPage;
    }
    currentLinearIndex++;
  }

  const updatedPages = Array.from({ length: maxPage }, (_, idx) => idx + 1);
  return { pages: updatedPages, images: updatedImages };
}

/**
 * Genera el HTML oficial para Imprimir o Descargar la Plantilla de Boletas.
 * - Garantiza estrictamente 4 boletas por hoja tamaño Carta sin cortarse jamás (medidas exactas en mm).
 * - Si se proveen imágenes ya horneadas (`bakedSrc`), las imprime píxel por píxel idénticas a la pantalla;
 *   además incluye un renderizador Canvas de respaldo en el propio HTML para que siempre respete rotaciones y zoom.
 */
export function generatePlantillaBoletasHtml({ pages = [1], images = {}, metadata = {} }) {
  const vendedor = metadata.vendedor || 'General';
  const ruta = metadata.ruta || '';
  const referencia = metadata.referencia || '';
  const fecha = metadata.fecha || new Date().toISOString().split('T')[0];

  // Filtrar páginas que tengan al menos una imagen, o dejar la página 1
  const activePages = pages.filter((pNum) =>
    ['1', '2', '3', '4'].some((bNum) => Boolean(images[`${pNum}-${bNum}`]?.src))
  );
  const pagesToRender = activePages.length > 0 ? activePages : [1];
  const totalBoletas = Object.keys(images).filter((k) => Boolean(images[k]?.src)).length;

  const pagesHtml = pagesToRender
    .map((pageNum, pageIdx) => {
      const boxesHtml = ['1', '2', '3', '4']
        .map((boxNum) => {
          const boxId = `${pageNum}-${boxNum}`;
          const img = images[boxId];
          const globalNum = pageIdx * 4 + Number(boxNum);

          if (!img || !img.src) {
            return `
              <div class="boleta-cell empty-cell">
                <div class="cell-badge">Boleta #${globalNum}</div>
                <div class="empty-placeholder">Espacio Libre</div>
              </div>
            `;
          }

          // Si ya viene horneada (bakedSrc), contiene la rotación, zoom, posición y brillo exactos
          const displaySrc = img.bakedSrc || img.src;
          const isPreBaked = Boolean(img.bakedSrc);

          const scale = Number(img.scale) || 1;
          const rotation = Number(img.rotation) || 0;
          const brightness = Number(img.brightness) || 100;
          const contrast = Number(img.contrast) || 100;
          const offsetX = Number(img.offsetX) || 0;
          const offsetY = Number(img.offsetY) || 0;

          return `
            <div class="boleta-cell">
              <div class="cell-badge">#${globalNum}</div>
              <div class="boleta-img-wrapper">
                <img
                  src="${displaySrc}"
                  alt="Boleta ${boxId}"
                  class="boleta-printable-img"
                  data-prebaked="${isPreBaked ? '1' : '0'}"
                  data-scale="${scale}"
                  data-rotation="${rotation}"
                  data-brightness="${brightness}"
                  data-contrast="${contrast}"
                  data-offset-x="${offsetX}"
                  data-offset-y="${offsetY}"
                />
              </div>
            </div>
          `;
        })
        .join('');

      const isLastPage = pageIdx === pagesToRender.length - 1;

      return `
        <div class="sheet-page ${!isLastPage ? 'page-break' : ''}">
          <div class="sheet-header">
            <div class="header-left">
              <img src="${LOGO_DATA_URI}" alt="Droguería El Olam" class="header-logo" />
              <div>
                <div class="company-title">DROGUERÍA EL OLAM • PLANTILLA OFICIAL DE BOLETAS BANCARIAS</div>
                <div class="company-sub">
                  <span><strong>Ejecutivo:</strong> ${vendedor}</span>
                  ${ruta ? `<span> • <strong>Ruta:</strong> ${ruta}</span>` : ''}
                  ${referencia ? `<span> • <strong>Ref:</strong> ${referencia}</span>` : ''}
                </div>
              </div>
            </div>
            <div class="header-right">
              <div><strong>Fecha:</strong> ${fecha}</div>
              <div><strong>Hoja ${pageIdx + 1} de ${pagesToRender.length}</strong> (${totalBoletas} boleta${totalBoletas === 1 ? '' : 's'})</div>
            </div>
          </div>

          <div class="boletas-grid">
            ${boxesHtml}
          </div>
        </div>
      `;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Plantilla de Boletas - ${vendedor} (${fecha})</title>
  <style id="orientation-style">
    @page {
      size: letter portrait;
      margin: 5mm 6mm 5mm 6mm;
    }
  </style>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    html, body {
      font-family: Arial, Helvetica, sans-serif;
      background: #e2e8f0;
      color: #0f172a;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    /* Vista en pantalla previa a imprimir: Hoja Carta exacta */
    .sheet-page {
      width: 196mm;
      height: 254mm;
      max-height: 254mm;
      margin: 0 auto 14px auto;
      background: #ffffff;
      padding: 2mm 3mm;
      display: flex;
      flex-direction: column;
      border: 1px solid #cbd5e1;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12);
      overflow: hidden;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    body.is-landscape .sheet-page {
      width: 258mm;
      height: 192mm;
      max-height: 192mm;
    }
    .page-break {
      page-break-after: always;
      break-after: page;
    }
    .sheet-header {
      height: 10mm;
      min-height: 10mm;
      max-height: 10mm;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #1e3a8a;
      padding-bottom: 1mm;
      margin-bottom: 2mm;
      flex-shrink: 0;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .header-logo {
      height: 8mm;
      width: auto;
      object-fit: contain;
    }
    .company-title {
      font-size: 10.5px;
      font-weight: 900;
      color: #1e3a8a;
      letter-spacing: 0.2px;
      line-height: 1.15;
    }
    .company-sub {
      font-size: 9px;
      color: #334155;
      margin-top: 1px;
      line-height: 1.15;
    }
    .header-right {
      text-align: right;
      font-size: 9px;
      color: #334155;
      line-height: 1.2;
      white-space: nowrap;
    }
    /* Cuadrícula estricta 2x2: 4 boletas exactas por hoja (proporción 4:5 idéntica al editor) sin desbordar jamás */
    .boletas-grid {
      width: 100%;
      height: 238mm;
      max-height: 238mm;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-rows: repeat(2, minmax(0, 1fr));
      gap: 3mm;
      flex-shrink: 0;
    }
    body.is-landscape .boletas-grid {
      height: 176mm;
      max-height: 176mm;
    }
    .boleta-cell {
      position: relative;
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      border: 1.5px solid #1e293b;
      border-radius: 4px;
      overflow: hidden;
      background: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .empty-cell {
      border: 1.5px dashed #cbd5e1;
      background: #f8fafc;
    }
    .empty-placeholder {
      font-size: 11px;
      color: #94a3b8;
      font-weight: 600;
    }
    .cell-badge {
      position: absolute;
      top: 4px;
      left: 4px;
      background: rgba(15, 23, 42, 0.82);
      color: #ffffff;
      font-size: 8.5px;
      font-weight: 800;
      padding: 1.5px 5px;
      border-radius: 4px;
      z-index: 5;
    }
    .boleta-img-wrapper {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background: #ffffff;
    }
    .boleta-img-wrapper img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    @media print {
      html, body {
        background: #ffffff !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      .sheet-page {
        width: 196mm !important;
        height: 254mm !important;
        max-height: 254mm !important;
        margin: 0 auto !important;
        padding: 1mm 2mm !important;
        border: none !important;
        box-shadow: none !important;
        overflow: hidden !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      body.is-landscape .sheet-page {
        width: 258mm !important;
        height: 192mm !important;
        max-height: 192mm !important;
      }
      .boletas-grid {
        height: 238mm !important;
        max-height: 238mm !important;
      }
      body.is-landscape .boletas-grid {
        height: 176mm !important;
        max-height: 176mm !important;
      }
    }
  </style>
</head>
<body class="is-portrait">
  ${pagesHtml}
  <script>
    // Si alguna imagen no venía pre-horneada, aplicarle en Canvas su rotación, zoom y brillo exactos
    (function() {
      var imgs = document.querySelectorAll('img.boleta-printable-img[data-prebaked="0"]');
      imgs.forEach(function(imgEl) {
        function bakeInPlace() {
          if (imgEl.getAttribute('data-prebaked') === '1') return;
          var scale = parseFloat(imgEl.getAttribute('data-scale')) || 1;
          var rotation = parseFloat(imgEl.getAttribute('data-rotation')) || 0;
          var brightness = parseFloat(imgEl.getAttribute('data-brightness')) || 100;
          var contrast = parseFloat(imgEl.getAttribute('data-contrast')) || 100;
          var offsetX = parseFloat(imgEl.getAttribute('data-offset-x')) || 0;
          var offsetY = parseFloat(imgEl.getAttribute('data-offset-y')) || 0;

          if (scale === 1 && rotation === 0 && brightness === 100 && contrast === 100 && offsetX === 0 && offsetY === 0) {
            imgEl.setAttribute('data-prebaked', '1');
            return;
          }

          try {
            var cw = 880, ch = 1100, pad = 14;
            var availW = cw - pad * 2, availH = ch - pad * 2;
            var rad = (rotation * Math.PI) / 180;
            var absCos = Math.abs(Math.cos(rad)), absSin = Math.abs(Math.sin(rad));
            var iw = imgEl.naturalWidth || imgEl.width || 1;
            var ih = imgEl.naturalHeight || imgEl.height || 1;
            var rotW = iw * absCos + ih * absSin;
            var rotH = iw * absSin + ih * absCos;
            var fit = Math.min(availW / rotW, availH / rotH);
            var dw = iw * fit, dh = ih * fit;

            var canvas = document.createElement('canvas');
            canvas.width = cw;
            canvas.height = ch;
            var ctx = canvas.getContext('2d');
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, cw, ch);
            var sx = (offsetX / 100) * (cw * 0.45);
            var sy = (offsetY / 100) * (ch * 0.45);
            ctx.translate(cw / 2 + sx, ch / 2 + sy);
            ctx.rotate(rad);
            ctx.scale(scale, scale);
            if (brightness !== 100 || contrast !== 100) {
              ctx.filter = 'brightness(' + brightness + '%) contrast(' + contrast + '%)';
            }
            ctx.drawImage(imgEl, -dw / 2, -dh / 2, dw, dh);
            imgEl.setAttribute('data-prebaked', '1');
            imgEl.src = canvas.toDataURL('image/jpeg', 0.9);
          } catch (e) {}
        }
        if (imgEl.complete && imgEl.naturalWidth > 0) {
          bakeInPlace();
        } else {
          imgEl.addEventListener('load', bakeInPlace, { once: true });
        }
      });
    })();
  </script>
</body>
</html>`;
}

function openBoletasIDB() {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(BOLETAS_IDB_NAME, 1);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(BOLETAS_IDB_STORE_RECORDS)) {
          db.createObjectStore(BOLETAS_IDB_STORE_RECORDS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(BOLETAS_IDB_STORE_DRAFTS)) {
          db.createObjectStore(BOLETAS_IDB_STORE_DRAFTS, { keyPath: 'key' });
        }
      };
      req.onsuccess = (ev) => resolve(ev.target.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function idbGetAllFromStore(storeName) {
  const db = await openBoletasIDB();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    } catch (_) {
      resolve([]);
    }
  });
}

async function idbPutRecord(record) {
  if (!record || !record.id) return;
  const db = await openBoletasIDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(BOLETAS_IDB_STORE_RECORDS, 'readwrite');
      tx.objectStore(BOLETAS_IDB_STORE_RECORDS).put({ ...record, id: String(record.id) });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

async function idbSyncRecordsList(records) {
  if (!Array.isArray(records)) return;
  const db = await openBoletasIDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(BOLETAS_IDB_STORE_RECORDS, 'readwrite');
      const store = tx.objectStore(BOLETAS_IDB_STORE_RECORDS);
      store.clear();
      records.forEach((rec) => {
        if (rec && rec.id) {
          store.put({ ...rec, id: String(rec.id) });
        }
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

async function idbDeleteRecord(recordId) {
  const db = await openBoletasIDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(BOLETAS_IDB_STORE_RECORDS, 'readwrite');
      tx.objectStore(BOLETAS_IDB_STORE_RECORDS).delete(String(recordId));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

export async function saveBoletaDraftToIDB(draftKey, draftPayload) {
  if (!draftKey) return false;
  const db = await openBoletasIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(BOLETAS_IDB_STORE_DRAFTS, 'readwrite');
      tx.objectStore(BOLETAS_IDB_STORE_DRAFTS).put({
        key: String(draftKey),
        payload: draftPayload,
        updatedAt: new Date().toISOString()
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

export async function getBoletaDraftFromIDB(draftKey) {
  if (!draftKey) return null;
  const db = await openBoletasIDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(BOLETAS_IDB_STORE_DRAFTS, 'readonly');
      const req = tx.objectStore(BOLETAS_IDB_STORE_DRAFTS).get(String(draftKey));
      req.onsuccess = () => resolve(req.result?.payload || null);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

export async function deleteBoletaDraftFromIDB(draftKey) {
  if (!draftKey) return false;
  const db = await openBoletasIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(BOLETAS_IDB_STORE_DRAFTS, 'readwrite');
      tx.objectStore(BOLETAS_IDB_STORE_DRAFTS).delete(String(draftKey));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

async function recompressDataUrlIfNeeded(dataUrl, maxDimension = 960, quality = 0.72) {
  if (!dataUrl || typeof document === 'undefined') return dataUrl;
  const img = await loadImageElement(dataUrl);
  if (!img) return dataUrl;
  try {
    let width = img.naturalWidth || img.width || 1;
    let height = img.naturalHeight || img.height || 1;
    if (width > maxDimension || height > maxDimension) {
      if (width > height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const out = canvas.toDataURL('image/jpeg', quality);
    return out && out.length < dataUrl.length ? out : dataUrl;
  } catch (_) {
    return dataUrl;
  }
}

async function prepareImagesPayloadForCloud(cleanImages) {
  const keys = Object.keys(cleanImages || {});
  if (keys.length === 0) return {};

  const approxBytes = JSON.stringify(cleanImages).length;
  const hasOversizedSingle = keys.some((k) => String(cleanImages[k]?.src || '').length > 350000);

  if (approxBytes <= 1300000 && !hasOversizedSingle) {
    return cleanImages;
  }

  // Compresión nivel 1 para cargas numerosas (20-80 boletas) o imágenes sin comprimir
  const pass1 = {};
  await Promise.all(
    keys.map(async (k) => {
      const item = cleanImages[k];
      const nextSrc = await recompressDataUrlIfNeeded(item.src, 960, 0.72);
      pass1[k] = { ...item, src: nextSrc };
    })
  );

  if (JSON.stringify(pass1).length <= 2200000) {
    return pass1;
  }

  // Compresión nivel 2 si aún supera 2.2 MB
  const pass2 = {};
  await Promise.all(
    keys.map(async (k) => {
      const item = pass1[k];
      const nextSrc = await recompressDataUrlIfNeeded(item.src, 760, 0.6);
      pass2[k] = { ...item, src: nextSrc };
    })
  );
  return pass2;
}

/**
 * Valida estrictamente que un registro pertenezca a Plantillas de Boletas
 * y excluye configuraciones ajenas como MASTER_CONFIG (vendor_viaticos_templates).
 */
export function isValidBoletaHistoryPayload(datos, raw = null) {
  if (!datos || typeof datos !== 'object') return false;
  const vendorName = String(raw?.vendor_name || datos.vendedor || '').trim();
  if (vendorName === 'MASTER_CONFIG') return false;

  if (datos.tipo) {
    return datos.tipo === 'plantilla_boletas_record';
  }

  // Compatibilidad solo si tiene imágenes reales cargadas y no corresponde a otro módulo
  const hasRealImages = Boolean(
    datos.images &&
      typeof datos.images === 'object' &&
      Object.keys(datos.images).some((k) => Boolean(datos.images[k]?.src))
  );
  return hasRealImages;
}

/**
 * Normaliza un registro del historial de plantillas de boletas
 */
export function normalizeBoletaHistoryRecord(raw, idx = 0) {
  if (!raw) return null;
  let datos = raw.supervision_data || raw.datos || raw;
  if (typeof datos === 'string') {
    try {
      datos = JSON.parse(datos);
    } catch (_) {
      return null;
    }
  }
  if (!isValidBoletaHistoryPayload(datos, raw)) return null;

  const images = datos.images && typeof datos.images === 'object' ? datos.images : {};
  const pages = Array.isArray(datos.pages) && datos.pages.length > 0 ? datos.pages : [1];
  const loadedCount = Object.keys(images).filter((k) => Boolean(images[k]?.src)).length;
  const totalBoletas = loadedCount > 0 ? loadedCount : Number(datos.totalBoletas) || 0;

  const rawCloudId =
    raw.cloudRowId ||
    (/^\d+$/.test(String(raw.id || '')) ? Number(raw.id) : null);

  const clientRecordId = datos.id && !/^\d+$/.test(String(datos.id)) ? String(datos.id) : null;
  const canonicalId = rawCloudId ? String(rawCloudId) : String(raw.id || datos.id || `boletas_${Date.now()}_${idx}`);

  return {
    id: canonicalId,
    cloudRowId: rawCloudId,
    clientRecordId,
    cloudSynced: typeof raw.cloudSynced === 'boolean' ? raw.cloudSynced : Boolean(rawCloudId),
    cloudError: raw.cloudError || null,
    vendedor: datos.vendedor || raw.vendor_name || 'General',
    ruta: datos.ruta || '',
    referencia: datos.referencia || '',
    fecha: datos.fecha || (raw.created_at ? raw.created_at.split('T')[0] : new Date().toISOString().split('T')[0]),
    pages,
    images,
    totalBoletas,
    totalPaginas: Number(datos.totalPaginas) || pages.length,
    fecha_creacion: datos.fecha_creacion || raw.created_at || datos.updated_at || new Date().toISOString()
  };
}

export function getLocalBoletasHistory() {
  try {
    const raw = localStorage.getItem(BOLETAS_HISTORY_LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item, idx) => normalizeBoletaHistoryRecord(item, idx)).filter(Boolean);
  } catch (_) {
    return [];
  }
}

export function saveLocalBoletasHistory(records) {
  if (!Array.isArray(records)) return;
  // Guardar respaldo completo en IndexedDB sin límite de 5MB
  idbSyncRecordsList(records).catch(() => {});

  // Espejo optimizado en localStorage (intenta guardar recientes si cabe en la cuota de 5MB)
  try {
    localStorage.setItem(BOLETAS_HISTORY_LOCAL_KEY, JSON.stringify(records.slice(0, 25)));
  } catch (_) {
    try {
      // Si el historial con imágenes supera la cuota de 5MB de localStorage, conservar solo los más recientes
      for (const limit of [10, 5, 2, 1]) {
        try {
          localStorage.setItem(BOLETAS_HISTORY_LOCAL_KEY, JSON.stringify(records.slice(0, limit)));
          return;
        } catch (__) {}
      }
      localStorage.removeItem(BOLETAS_HISTORY_LOCAL_KEY);
    } catch (__) {}
  }
}

export function mergeBoletasHistoryLists(cloudRecords = [], localRecords = []) {
  const byKey = new Map();
  const ordered = [];

  const getKeys = (rec) => {
    const ks = [];
    if (rec.cloudRowId) ks.push(`cloud:${rec.cloudRowId}`);
    if (rec.clientRecordId) ks.push(`client:${rec.clientRecordId}`);
    if (rec.id) ks.push(`id:${rec.id}`);
    return ks;
  };

  for (const rec of cloudRecords) {
    if (!rec) continue;
    const keys = getKeys(rec);
    const existing = keys.map((k) => byKey.get(k)).find(Boolean);
    if (!existing) {
      ordered.push(rec);
      keys.forEach((k) => byKey.set(k, rec));
    }
  }

  for (const rec of localRecords) {
    if (!rec) continue;
    const keys = getKeys(rec);
    const existing = keys.map((k) => byKey.get(k)).find(Boolean);
    if (!existing) {
      ordered.push(rec);
      keys.forEach((k) => byKey.set(k, rec));
    } else if (Object.keys(existing.images || {}).length === 0 && Object.keys(rec.images || {}).length > 0) {
      // Conservar imágenes recuperadas localmente si el registro de nube viniera solo con metadatos
      existing.images = rec.images;
      existing.totalBoletas = rec.totalBoletas || existing.totalBoletas;
    }
  }

  return ordered.sort(
    (a, b) => new Date(b.fecha_creacion || 0).getTime() - new Date(a.fecha_creacion || 0).getTime()
  );
}

/**
 * Escanea borradores locales sin guardar en Historial (localStorage e IndexedDB) para recuperarlos.
 */
export async function scanLocalUnsavedBoletasDrafts(savedHistoryRecords = []) {
  const drafts = [];
  const seenKeys = new Set();

  const savedImageSignatures = new Set(
    (savedHistoryRecords || []).map((r) => {
      const keys = Object.keys(r.images || {}).filter((k) => Boolean(r.images[k]?.src)).sort();
      return `${keys.length}|${keys.map((k) => String(r.images[k]?.src || '').slice(-40)).join(',')}`;
    })
  );

  const registerDraft = (draftKey, imagesObj, updatedAt = null) => {
    if (!imagesObj || typeof imagesObj !== 'object' || seenKeys.has(draftKey)) return;
    const validKeys = Object.keys(imagesObj).filter((k) => Boolean(imagesObj[k]?.src)).sort();
    if (validKeys.length === 0) return;

    const sig = `${validKeys.length}|${validKeys.map((k) => String(imagesObj[k]?.src || '').slice(-40)).join(',')}`;
    if (savedImageSignatures.has(sig)) return;

    seenKeys.add(draftKey);
    let maxP = 1;
    validKeys.forEach((k) => {
      const p = parseInt(String(k).split('-')[0], 10);
      if (!isNaN(p) && p > maxP) maxP = p;
    });

    const vendorGuess = draftKey.startsWith('plantillaBoletas_')
      ? draftKey.replace('plantillaBoletas_', '').replace(/_/g, ' ').trim()
      : 'General';

    drafts.push({
      draftKey,
      vendedor: vendorGuess || 'General',
      pages: Array.from({ length: maxP }, (_, i) => i + 1),
      images: imagesObj,
      totalBoletas: validKeys.length,
      totalPaginas: maxP,
      updatedAt: updatedAt || new Date().toISOString()
    });
  };

  try {
    const idbDrafts = await idbGetAllFromStore(BOLETAS_IDB_STORE_DRAFTS);
    idbDrafts.forEach((entry) => {
      if (entry?.key && entry?.payload) {
        registerDraft(entry.key, entry.payload, entry.updatedAt);
      }
    });
  } catch (_) {}

  try {
    if (typeof localStorage !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k === 'plantillaBoletas' || k.startsWith('plantillaBoletas_'))) {
          try {
            const parsed = JSON.parse(localStorage.getItem(k) || '{}');
            registerDraft(k, parsed);
          } catch (_) {}
        }
      }
    }
  } catch (_) {}

  return drafts;
}

/**
 * Obtiene el historial completo de Plantillas de Boletas con diagnóstico detallado:
 * 1) Descubrimiento ligero de metadatos por tipo y fechas (2099-12-18 y legado 2099-12-24),
 * 2) Hidratación por lotes pequeños (5 registros) evitando timeouts por imágenes pesadas,
 * 3) Fusión con respaldo completo en IndexedDB y localStorage.
 */
export async function fetchPlantillaBoletasHistoryDetailed() {
  const idbLocal = await idbGetAllFromStore(BOLETAS_IDB_STORE_RECORDS)
    .then((rows) => rows.map((r, i) => normalizeBoletaHistoryRecord(r, i)).filter(Boolean))
    .catch(() => []);
  const lsLocal = getLocalBoletasHistory();
  const localRecords = mergeBoletasHistoryLists(idbLocal, lsLocal);

  const localByCloudId = new Map();
  localRecords.forEach((r) => {
    if (r.cloudRowId) localByCloudId.set(String(r.cloudRowId), r);
  });

  let cloudRecords = [];
  let cloudError = null;

  try {
    const discoveredRowsMap = new Map();
    const lightCols =
      'id,date,vendor_name,created_at,tipo:supervision_data->>tipo,boleta_id:supervision_data->>id,vendedor:supervision_data->>vendedor,fecha:supervision_data->>fecha,totalBoletas:supervision_data->>totalBoletas,fecha_creacion:supervision_data->>fecha_creacion';

    // 1A. Buscar por tipo = plantilla_boletas_record en TODA la tabla (cualquier fecha)
    let from = 0;
    const pageSize = 500;
    while (true) {
      const { data, error } = await supabase
        .from('daily_supervision_history')
        .select(lightCols)
        .eq('supervision_data->>tipo', 'plantilla_boletas_record')
        .order('id', { ascending: false })
        .range(from, from + pageSize - 1);

      if (error) {
        cloudError = error.message || 'Error consultando registros de boletas en la nube.';
        break;
      }
      if (!Array.isArray(data) || data.length === 0) break;
      data.forEach((row) => discoveredRowsMap.set(String(row.id), row));
      if (data.length < pageSize) break;
      from += pageSize;
    }

    // 1B. Respaldo por fechas dedicada (2099-12-18) y legada (2099-12-24) excluyendo MASTER_CONFIG
    const { data: datedMeta, error: datedErr } = await supabase
      .from('daily_supervision_history')
      .select(lightCols)
      .in('date', [BOLETAS_CLOUD_DATE_KEY, BOLETAS_LEGACY_CLOUD_DATE_KEY])
      .neq('vendor_name', 'MASTER_CONFIG')
      .order('id', { ascending: false })
      .limit(500);

    if (datedErr && !cloudError) {
      cloudError = datedErr.message || 'Error consultando registros legados en la nube.';
    }
    if (Array.isArray(datedMeta)) {
      datedMeta.forEach((row) => {
        if (!row.tipo || row.tipo === 'plantilla_boletas_record') {
          discoveredRowsMap.set(String(row.id), row);
        }
      });
    }

    const discoveredIds = Array.from(discoveredRowsMap.keys())
      .map(Number)
      .filter((n) => !isNaN(n))
      .sort((a, b) => b - a);

    // Determinar cuáles IDs ya están hidratados en memoria local con imágenes completas y cuáles faltan
    const idsToFetch = [];
    for (const rowId of discoveredIds) {
      const meta = discoveredRowsMap.get(String(rowId));
      const cached = localByCloudId.get(String(rowId));
      const cachedImgsCount = Object.keys(cached?.images || {}).filter((k) => Boolean(cached.images[k]?.src)).length;
      const metaFc = meta?.fecha_creacion || meta?.created_at || '';
      if (cached && cachedImgsCount > 0 && cached.fecha_creacion === metaFc) {
        cloudRecords.push({ ...cached, cloudSynced: true });
      } else {
        idsToFetch.push(rowId);
      }
    }

    // 2. Hidratación segura en lotes pequeños de 5 IDs (evita timeouts por imágenes pesadas)
    const batchSize = 5;
    for (let i = 0; i < idsToFetch.length; i += batchSize) {
      const chunk = idsToFetch.slice(i, i + batchSize);
      const { data: fullRows, error: chunkErr } = await supabase
        .from('daily_supervision_history')
        .select('*')
        .in('id', chunk);

      if (!chunkErr && Array.isArray(fullRows)) {
        fullRows.forEach((row, idx) => {
          const norm = normalizeBoletaHistoryRecord(row, idx);
          if (norm) {
            norm.cloudRowId = row.id;
            norm.cloudSynced = true;
            cloudRecords.push(norm);
          }
        });
      } else {
        // Reintento individual 1x1 si el lote de 5 falló por peso de una plantilla
        if (chunkErr && !cloudError) {
          cloudError = chunkErr.message || 'Algunas plantillas tardaron en descargarse.';
        }
        for (const singleId of chunk) {
          const { data: singleRows, error: singleErr } = await supabase
            .from('daily_supervision_history')
            .select('*')
            .eq('id', singleId)
            .limit(1);

          if (!singleErr && Array.isArray(singleRows) && singleRows[0]) {
            const norm = normalizeBoletaHistoryRecord(singleRows[0], 0);
            if (norm) {
              norm.cloudRowId = singleRows[0].id;
              norm.cloudSynced = true;
              cloudRecords.push(norm);
            }
          }
        }
      }
    }
  } catch (err) {
    cloudError = err?.message || 'Error consultando historial de boletas en la nube.';
    console.warn('Error consultando historial de boletas en la nube:', err);
  }

  const finalList = mergeBoletasHistoryLists(cloudRecords, localRecords);
  saveLocalBoletasHistory(finalList);

  const localOnlyCount = finalList.filter((r) => !r.cloudSynced).length;
  return { records: finalList, cloudError, localOnlyCount };
}

/**
 * Wrapper compatible que retorna directamente la lista combinada de historial de boletas
 */
export async function fetchPlantillaBoletasHistory() {
  const { records } = await fetchPlantillaBoletasHistoryDetailed();
  return records;
}

/**
 * Guarda o actualiza una Plantilla de Boletas en Supabase, IndexedDB y LocalStorage
 */
export async function savePlantillaBoletasRecord({ id = null, vendedor, ruta, referencia, fecha, pages, images }) {
  const nowIso = new Date().toISOString();
  const isNumericId = id !== null && id !== undefined && /^\d+$/.test(String(id));
  const recordId = id && !isNumericId
    ? String(id)
    : `boletas_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  // No guardar bakedSrc duplicado y optimizar peso si hay decenas de boletas
  const rawCleanImages = {};
  Object.keys(images || {}).forEach((k) => {
    if (images[k]?.src) {
      const { bakedSrc, ...rest } = images[k];
      rawCleanImages[k] = rest;
    }
  });

  const cleanImagesForStorage = await prepareImagesPayloadForCloud(rawCleanImages);
  const totalBoletas = Object.keys(cleanImagesForStorage).length;

  const recordPayload = {
    tipo: 'plantilla_boletas_record',
    id: isNumericId ? Number(id) : recordId,
    vendedor: vendedor || 'General',
    ruta: ruta || '',
    referencia: referencia || '',
    fecha: fecha || nowIso.split('T')[0],
    pages: Array.isArray(pages) && pages.length > 0 ? pages : [1],
    images: cleanImagesForStorage,
    totalBoletas,
    totalPaginas: Array.isArray(pages) ? pages.length : 1,
    fecha_creacion: nowIso,
    updated_at: nowIso
  };

  let savedCloudId = null;
  let cloudError = null;
  let targetCloudDate = BOLETAS_CLOUD_DATE_KEY;

  try {
    let existingCloudId = null;

    if (id !== null && id !== undefined && String(id).trim() !== '') {
      if (isNumericId) {
        const { data: matchById } = await supabase
          .from('daily_supervision_history')
          .select('id, date, vendor_name')
          .eq('id', Number(id))
          .limit(1);

        if (matchById && matchById[0] && matchById[0].vendor_name !== 'MASTER_CONFIG') {
          existingCloudId = matchById[0].id;
          targetCloudDate = matchById[0].date || BOLETAS_CLOUD_DATE_KEY;
        }
      }

      if (!existingCloudId) {
        const { data: matchByJsonId } = await supabase
          .from('daily_supervision_history')
          .select('id, date, vendor_name')
          .in('date', [BOLETAS_CLOUD_DATE_KEY, BOLETAS_LEGACY_CLOUD_DATE_KEY])
          .eq('supervision_data->>id', String(id))
          .limit(1);

        if (matchByJsonId && matchByJsonId[0] && matchByJsonId[0].vendor_name !== 'MASTER_CONFIG') {
          existingCloudId = matchByJsonId[0].id;
          targetCloudDate = matchByJsonId[0].date || BOLETAS_CLOUD_DATE_KEY;
        }
      }
    }

    if (existingCloudId) {
      recordPayload.id = existingCloudId;
      const { error: updErr } = await supabase
        .from('daily_supervision_history')
        .update({
          date: BOLETAS_CLOUD_DATE_KEY,
          vendor_name: recordPayload.vendedor,
          supervision_data: recordPayload
        })
        .eq('id', existingCloudId);

      if (updErr) {
        cloudError = updErr.message || 'No se pudo actualizar en Supabase.';
      } else {
        savedCloudId = existingCloudId;
      }
    } else {
      const { data: insData, error: insErr } = await supabase
        .from('daily_supervision_history')
        .insert([
          {
            date: BOLETAS_CLOUD_DATE_KEY,
            vendor_name: recordPayload.vendedor,
            supervision_data: recordPayload
          }
        ])
        .select('id');

      if (insErr) {
        cloudError = insErr.message || 'No se pudo guardar en Supabase.';
      } else if (insData && insData[0]) {
        savedCloudId = insData[0].id;
        recordPayload.id = savedCloudId;
      }
    }
  } catch (err) {
    cloudError = err?.message || 'Error de conexión al guardar en la nube.';
    console.warn('Error guardando plantilla de boletas en Supabase:', err);
  }

  const normalized = normalizeBoletaHistoryRecord({
    ...recordPayload,
    cloudRowId: savedCloudId || (isNumericId ? Number(id) : null),
    cloudSynced: Boolean(savedCloudId),
    cloudError
  });

  await idbPutRecord(normalized);
  const currentLocal = getLocalBoletasHistory();
  const filteredLocal = currentLocal.filter(
    (r) =>
      String(r.id) !== String(id) &&
      String(r.id) !== String(normalized.id) &&
      (!normalized.clientRecordId || String(r.clientRecordId) !== String(normalized.clientRecordId))
  );
  const updatedLocal = [normalized, ...filteredLocal];
  saveLocalBoletasHistory(updatedLocal);

  return normalized;
}

/**
 * Elimina una Plantilla de Boletas del Historial (Supabase + IndexedDB + LocalStorage)
 */
export async function deletePlantillaBoletasRecord(recordId) {
  try {
    const targetIds = new Set();
    if (/^\d+$/.test(String(recordId || ''))) {
      targetIds.add(Number(recordId));
    }

    const { data: rows } = await supabase
      .from('daily_supervision_history')
      .select('id, vendor_name')
      .in('date', [BOLETAS_CLOUD_DATE_KEY, BOLETAS_LEGACY_CLOUD_DATE_KEY])
      .eq('supervision_data->>id', String(recordId));

    (rows || []).forEach((r) => {
      if (r.vendor_name !== 'MASTER_CONFIG') targetIds.add(r.id);
    });

    for (const targetId of targetIds) {
      await supabase
        .from('daily_supervision_history')
        .delete()
        .eq('id', targetId)
        .neq('vendor_name', 'MASTER_CONFIG');
    }
  } catch (err) {
    console.warn('Error eliminando registro de boletas en Supabase:', err);
  }

  await idbDeleteRecord(recordId);
  const currentLocal = getLocalBoletasHistory();
  const updatedLocal = currentLocal.filter(
    (r) => String(r.id) !== String(recordId) && String(r.cloudRowId) !== String(recordId)
  );
  saveLocalBoletasHistory(updatedLocal);
  return true;
}

/**
 * Abre la ventana de impresión de forma síncrona (evitando bloqueadores de popups),
 * hornea en Canvas todas las boletas con su rotación, escala/ampliación, posición, brillo y contraste exactos,
 * y dispara la impresión con 4 boletas exactas por hoja sin recortes.
 */
export async function printBoletasWithExactBaking({ pages = [1], images = {}, metadata = {}, fallbackTitle = 'Plantilla_Boletas' }) {
  const printWindow = window.open('', '_blank');

  if (printWindow) {
    try {
      printWindow.document.open();
      printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="es">
          <head><meta charset="UTF-8"><title>Preparando impresión...</title></head>
          <body style="font-family: Arial, sans-serif; display: flex; align-items: center; justify-content: center; height: 90vh; color: #1e3a8a; font-weight: bold;">
            Preparando boletas con tus ajustes de rotación y ampliación para impresión exacta...
          </body>
        </html>
      `);
      printWindow.document.close();
    } catch (_) {}
  }

  const bakedImages = await bakeAllBoletasMap(images);
  const rawHtml = generatePlantillaBoletasHtml({
    pages,
    images: bakedImages,
    metadata
  });
  const preparedHtml = injectPrintFeatures(rawHtml, 'portrait');

  if (printWindow) {
    try {
      printWindow.document.open();
      printWindow.document.write(preparedHtml);
      printWindow.document.close();
      printWindow.focus();
      return true;
    } catch (e) {
      console.error('Error escribiendo en ventana de impresión:', e);
    }
  }

  downloadHtmlFile(preparedHtml, `${fallbackTitle}.html`, 'portrait');
  return false;
}

/**
 * Descarga el archivo HTML con todas las boletas ya horneadas (rotación, zoom, brillo y encuadre exactos).
 */
export async function downloadBoletasHtmlWithExactBaking({ pages = [1], images = {}, metadata = {}, fileName = 'Plantilla_Boletas.html' }) {
  const bakedImages = await bakeAllBoletasMap(images);
  const rawHtml = generatePlantillaBoletasHtml({
    pages,
    images: bakedImages,
    metadata
  });
  downloadHtmlFile(rawHtml, fileName, 'portrait');
}

