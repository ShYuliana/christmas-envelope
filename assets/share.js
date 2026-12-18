const form = document.querySelector('#create-card');
const message = document.querySelector('#message');
const count = document.querySelector('#count');
const result = document.querySelector('#share-result');
const link = document.querySelector('#share-url');
const openCard = document.querySelector('#open-card');
const copy = document.querySelector('#copy-link');
const status = document.querySelector('#status');
const base = new URL(document.baseURI);
if (base.hostname.endsWith('--preview.chatgpt.site') || base.protocol === 'file:') {
  document.querySelector('#preview-help').hidden = false;
}

function updateCount() {
  count.textContent = message.value.length + '/' + message.maxLength;
}

updateCount();
form.addEventListener('input', () => {
  updateCount();
  message.setCustomValidity('');
  result.hidden = true;
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = message.value.trim();
  if (!text || text.split('\n').length > 6) {
    message.setCustomValidity(text ? 'Use up to six lines so your message fits inside the letter.' : 'Write a message.');
    message.reportValidity();
    return;
  }

  const detectedLanguage = await detectMessageLanguage(text);
  if (message.value.trim() !== text) return;
  const card = new URL(base.protocol === 'file:' ? '../index.html' : '../', base);
  card.hash = new URLSearchParams({note: text, language: detectedLanguage || 'en'}).toString();
  link.value = card.href;
  openCard.href = card.href;
  status.textContent = '';
  result.hidden = false;
  copy.focus();
});

link.addEventListener('focus', () => link.select());
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(link.value);
    status.textContent = 'Link copied.';
  } catch {
    link.focus();
    status.textContent = 'Copy the selected link.';
  }
});
