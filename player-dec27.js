'use strict';
const stopAudio = document.getElementById('stop-audio');
const players = [];
// Keep the audio element the listener started, including on browsers that
// grant playback permission per element. Download links stay with their rows.
let activePlayer = null;
let pendingLoad = null;
const loadTrack = new WeakMap();
function cancelLoad() {
  pendingLoad?.abort();
  pendingLoad = null;
}
function startTrack(target, previous) {
  if (previous && previous !== target) {
    const row = target.parentElement;
    const oldSource = previous.src;
    const oldLabel = previous.getAttribute('aria-label');
    const newSource = target.src;
    const newLabel = target.getAttribute('aria-label');
    previous.replaceWith(target);
    row.prepend(previous);
    target.setAttribute('aria-label', oldLabel);
    target.src = oldSource;
    previous.setAttribute('aria-label', newLabel);
    previous.src = newSource;
    target = previous;
  }
  activePlayer = target;
  target.play().catch(error => {
    if (error.name === 'NotAllowedError' && activePlayer === target) {
      target.closest('.track').querySelector('.track-status').textContent = 'Press play to continue';
    }
    updateStopButton();
  });
}
function advance(audio) {
  if (activePlayer !== audio || !audio.ended || pendingLoad) return;
  const next = audio.closest('.track').nextElementSibling;
  const ready = next?.querySelector('audio[src]');
  if (ready) startTrack(ready, audio);
  else if (demoKey && loadTrack.has(next)) loadTrack.get(next)(audio);
  else activePlayer = null;
  updateStopButton();
}

const formatDuration = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
function updateStopButton() { stopAudio.hidden = !pendingLoad && !players.some(audio => !audio.paused && !audio.ended); }
stopAudio.addEventListener('click', () => { activePlayer = null; cancelLoad(); players.forEach(audio => { audio.pause(); audio.currentTime = 0; }); updateStopButton(); });
const tracklist = document.getElementById('tracklist');
const tracks = Array.isArray(window.BAND_TRACKS) ? window.BAND_TRACKS : [];

// Download controls are a convenience gate; the public streaming files remain public.
let downloadsUnlocked = false;
let demoKey;
let requestedTrack;
const lockedControls = [];
async function makeDemoKey(password) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', hash:'SHA-256', iterations:600000, salt:Uint8Array.from(atob('G/tqAazojARAF5ITG4AGTA=='), c => c.charCodeAt(0))}, material, {name:'AES-GCM', length:256}, false, ['decrypt']);
}
let requestedDownload = null;
let downloadReturnFocus = null;
const downloadControls = [];
const downloadForm = document.createElement('form');
downloadForm.className = 'download-unlock';
downloadForm.hidden = true;
downloadForm.innerHTML = '<h3>Unlock demos and downloads</h3><label for="download-password">Password</label><div class="download-password-row"><input id="download-password" type="password" autocomplete="off" required><button type="submit">Unlock</button><button type="button" class="download-cancel">Cancel</button></div><p class="download-feedback" role="status" aria-live="polite"></p>';
tracklist.before(downloadForm);
const passwordInput = downloadForm.querySelector('input');
const feedback = downloadForm.querySelector('.download-feedback');
function closeDownloadForm() {
  downloadForm.hidden = true;
  passwordInput.value = '';
  feedback.textContent = '';
  requestedDownload = null;
  requestedTrack = null;
  if (downloadReturnFocus) downloadReturnFocus.focus();
}
downloadForm.querySelector('.download-cancel').addEventListener('click', closeDownloadForm);
downloadForm.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeDownloadForm(); } });
document.getElementById('demos-overlay').addEventListener('close', () => {
  downloadForm.hidden = true;
  passwordInput.value = '';
  feedback.textContent = '';
  requestedDownload = null;
});
downloadForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = downloadForm.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const candidate = await makeDemoKey(passwordInput.value);
    const check = Uint8Array.from(atob('I/HsvSjdvKbF4IGyYvRmI9PIPGmhS2y//+m7sA=='), c => c.charCodeAt(0));
    try {
      await crypto.subtle.decrypt({name:'AES-GCM', iv:check.subarray(0,12)}, candidate, check.subarray(12));
    } catch {
      feedback.textContent = 'Incorrect password. Please try again.';
      passwordInput.setAttribute('aria-invalid', 'true');
      passwordInput.select();
      return;
    }
    demoKey = candidate;
    downloadsUnlocked = true;
    lockedControls.forEach(showPlay => showPlay());
    passwordInput.removeAttribute('aria-invalid');
    passwordInput.value = '';
    const download = requestedDownload;
    downloadControls.forEach(({button, link}) => { button.hidden = true; link.hidden = false; });
    downloadForm.hidden = true;
    if (requestedTrack) { requestedTrack.click(); requestedTrack = null; }
    if (download) { download.focus(); download.click(); }
    requestedDownload = null;
  } catch (error) {
    feedback.textContent = 'Downloads could not be unlocked. Please refresh and try again.';
  } finally { submit.disabled = false; }
});

function renderTrack(track) {
  const article = document.createElement('article');
  article.className = 'track';
  const copy = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = track.title;
  const description = document.createElement('p');
  description.textContent = track.description;
  copy.append(title);
  if (track.description) copy.append(description);
  const status = document.createElement('span');
  status.className = 'track-status';
  status.textContent = track.src ? formatDuration(track.duration) : 'Coming soon';
  article.append(copy, status);

  if (track.encrypted) {
    const seconds = { 'Demo 4':254, 'Demo 5':237, 'Demo 6':233, 'Demo 7':266, 'Demo 8':241, 'Demo 9':125, 'Demo 10':73.56 };
    status.textContent = formatDuration(seconds[track.title]);
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'track-download';
    control.title = 'Unlock ' + track.title;
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox','0 0 24 24');
    icon.setAttribute('width','19');
    icon.setAttribute('height','19');
    icon.setAttribute('aria-hidden','true');
    icon.innerHTML = '<g fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></g>';
    control.append(icon);
    control.setAttribute('aria-label', 'Play ' + track.title);
    lockedControls.push(() => {
      icon.innerHTML = '<path fill="currentColor" d="M7 4v16l13-8z"/>';
      control.title = 'Play ' + track.title;
    });
    const row = document.createElement('div');
    row.className = 'track-audio-row';
    const preview = document.createElement('audio');
    preview.controls = true;
    preview.tabIndex = -1;
    preview.setAttribute('aria-hidden','true');
    preview.setAttribute('controlsList','nodownload noplaybackrate');
    preview.style.pointerEvents = 'none';
    row.style.cursor = 'pointer';
    row.append(preview, control);
    row.addEventListener('click', event => { if (!control.contains(event.target)) control.click(); });
    article.append(row);
    control.addEventListener('click', async () => {
      if (!demoKey) {
        requestedDownload = null;
        requestedTrack = control;
        downloadReturnFocus = control;
        downloadForm.hidden = false;
        feedback.textContent = '';
        passwordInput.removeAttribute('aria-invalid');
        passwordInput.focus();
        return;
      }
      loadTrack.get(article)();
    });
    loadTrack.set(article, async previous => {
      if (!demoKey || control.disabled) return;
      cancelLoad();
      const request = new AbortController();
      pendingLoad = request;
      const oldStatus = status.textContent;
      control.disabled = true;
      status.textContent = 'Loading…';
      updateStopButton();
      try {
        const response = await fetch(track.encrypted, {signal: request.signal});
        if (!response.ok) throw Error('Download failed');
        const bytes = new Uint8Array(await response.arrayBuffer());
        const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv:bytes.subarray(0,12)}, demoKey, bytes.subarray(12));
        if (request.signal.aborted) return;
        const url = URL.createObjectURL(new Blob([plain], {type:'audio/mpeg'}));
        const playable = renderTrack({...track, encrypted:null, src:url, duration:0});
        article.replaceWith(playable);
        const audio = playable.querySelector('audio');
        if (!previous) audio.focus();
        startTrack(audio, previous);
      } catch {
        status.textContent = 'Could not load track. Try again.';
      } finally {
        if (request.signal.aborted) status.textContent = oldStatus;
        control.disabled = false;
        if (pendingLoad === request) pendingLoad = null;
        updateStopButton();
      }
    });
  }
  if (track.src) {
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.setAttribute('controlsList', 'nodownload noplaybackrate');
    audio.preload = 'metadata';
    audio.src = track.src;
    audio.setAttribute('aria-label', 'Play ' + track.title);
    players.push(audio);
    const currentStatus = () => audio.closest('.track').querySelector('.track-status');
    function showDuration() {
      if (Number.isFinite(audio.duration)) currentStatus().textContent = formatDuration(audio.duration);
    }
    audio.addEventListener('loadedmetadata', showDuration);
    audio.addEventListener('pause', updateStopButton);
    audio.addEventListener('ended', () => advance(audio));
    audio.addEventListener('play', () => {
      if (audio.paused) return;
      cancelLoad();
      activePlayer = audio;
      players.forEach(other => { if (other !== audio) other.pause(); });
      showDuration();
      updateStopButton();
    });
    audio.addEventListener('error', () => { currentStatus().textContent = 'Audio unavailable'; });
    const audioRow = document.createElement('div');
    audioRow.className = 'track-audio-row';
    audioRow.append(audio);
    article.append(audioRow);
    const extension = track.src.startsWith('blob:') ? 'mp3' : track.src.split('?')[0].split('.').pop().toLowerCase();
    const downloadName = 'PDOM - ' + track.title.replace(/[\/:*?"<>|]/g, '-') + '.' + extension;
    const link = document.createElement('a');
    link.className = 'track-download';
    link.href = track.src;
    link.download = downloadName;
    link.innerHTML = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 16v5h14v-5"/></svg>';
    link.title = 'Download ' + track.title;
    link.setAttribute('aria-label', 'Download ' + track.title + ' (' + extension.toUpperCase() + ')');
    link.hidden = !downloadsUnlocked;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'track-download track-download-locked';
    button.innerHTML = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M5 16v5h14v-5"/></svg>';
    button.title = 'Download ' + track.title + ' (password required)';
    button.setAttribute('aria-label', 'Unlock download for ' + track.title);
    button.hidden = downloadsUnlocked;
    button.addEventListener('click', () => {
      requestedTrack = null;
      requestedDownload = link;
      downloadReturnFocus = button;
      downloadForm.hidden = false;
      feedback.textContent = '';
      passwordInput.removeAttribute('aria-invalid');
      passwordInput.focus();
    });
    downloadControls.push({button, link});
    audioRow.append(button, link);
  }
  return article;
}
tracks.forEach(track => tracklist.append(renderTrack(track)));

const ticketTrigger = document.querySelector('.ticket-trigger');
const ticketTray = document.querySelector('.ticket-tray');
const ticketScene = document.querySelector('.ticket-scene');

function setTicketMenu(expanded) {
  ticketTrigger.setAttribute('aria-expanded', String(expanded));
  ticketTray.inert = !expanded;
}

ticketTrigger.addEventListener('click', () => setTicketMenu(ticketTray.inert));
ticketScene.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || ticketTray.inert) return;
  event.preventDefault();
  ticketTrigger.focus({ preventScroll: true });
  setTicketMenu(false);
});

document.querySelectorAll('[data-overlay]').forEach(button => {
  const dialog = document.getElementById(button.dataset.overlay + '-overlay');
  button.addEventListener('click', () => {
    dialog.append(stopAudio);
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    document.body.append(stopAudio);
    button.focus({ preventScroll: true });
  });
});
document.querySelectorAll('.site-overlay').forEach(dialog => {
  dialog.querySelector('.overlay-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
  });
});

const demosDialog = document.getElementById('demos-overlay');

function openLinkedDemos() {
  if (location.hash !== '#demos' || demosDialog.open) return;
  const activeDialog = document.querySelector('dialog[open]');
  if (activeDialog) activeDialog.close();
  setTicketMenu(true);
  document.querySelector('[data-overlay="demos"]').click();
}

demosDialog.addEventListener('close', () => {
  if (location.hash === '#demos') {
    history.replaceState(history.state, '', location.pathname + location.search);
  }
});
window.addEventListener('hashchange', openLinkedDemos);
openLinkedDemos();
