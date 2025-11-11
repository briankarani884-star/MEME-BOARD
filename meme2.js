
const templates = [
  { id:'tp1', bg:'#f59e0b', emoji:'🐶' },
  { id:'tp2', bg:'#ef4444', emoji:'🔥' },
  { id:'tp3', bg:'#2563eb', emoji:'😎' },
  { id:'tp4', bg:'#10b981', emoji:'🌿' }
];

const captionsByCategory = {
  funny: [
    "That face when the Wi-Fi finally works.",
    "I told myself 'just one episode'... three seasons later.",
    "Me: I'll go to bed early. Also me: scrolls memes."
  ],
  school: [
    "When the teacher says 'this will be on the test' — nightmare fuel.",
    "Group project: 1% work, 99% messaging.",
    "Me studying: 3 pages read. Me during test: blank."
  ],
  animals: [
    "When your dog judges your life choices.",
    "Cats: I knocked the vase down for attention.",
    "Pet: sleeps 20 hours a day, still tired."
  ],
  sports: [
    "When the ref makes a questionable call.",
    "Game plan: run, hope, repeat.",
    "That feeling when your team scores in stoppage time."
  ],
  wholesome: [
    "Small acts of kindness matter a lot.",
    "You are doing better than you think.",
    "A hug and a cup of tea can fix a day."
  ],
  political: [
    "Promises.exe failed to load.",
    "Politics: where words meet drama.",
    "Your vote is your voice — use it."
  ]
};

// Storage 
const STORAGE_KEY = 'meme_board_v1';

// Load existing memes (or empty)
function loadMemes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to load memes', e);
    return [];
  }
}
function saveMemes(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Failed to save memes', e);
  }
}

// State 
let memes = loadMemes(); 
const authorEl = document.getElementById('author');
const categoryEl = document.getElementById('category');
const imageUrlEl = document.getElementById('imageUrl');
const captionEl = document.getElementById('caption');
const postBtn = document.getElementById('postBtn');
const generateBtn = document.getElementById('generateBtn');

const filterEl = document.getElementById('filter');
const clearBtn = document.getElementById('clearBtn');
const resetLikesBtn = document.getElementById('resetLikes');

const boardEl = document.getElementById('board');
const emptyMsg = document.getElementById('emptyMsg');
const countText = document.getElementById('countText');

//  Helpers 
function uid() { return 'm' + Date.now().toString(36) + Math.floor(Math.random()*1000).toString(36); }

function timeString(ts) {
  const d = new Date(ts);
  return d.toLocaleString();
}

// Rendering 
function renderBoard() {
  boardEl.innerHTML = '';
  const filter = filterEl.value;
  const list = memes.slice().reverse(); // newest first

  let shown = 0;
  for (const m of list) {
    if (filter !== 'all' && m.category !== filter) continue;
    shown++;

    const card = document.createElement('div');
    card.className = 'meme card';
    // inner structure
    const img = document.createElement('img');
    img.src = m.image;
    img.alt = m.caption || 'meme';

    const captionDiv = document.createElement('div');
    captionDiv.innerHTML = `<strong style="display:block;margin-bottom:6px">${escapeHtml(m.caption || '')}</strong>`;

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML = `<span class="muted">${escapeHtml(m.author || 'Anonymous')}</span>
                      <span class="muted">${escapeHtml(m.category)} • ${timeString(m.createdAt)}</span>`;

    const actions = document.createElement('div');
    actions.className = 'actions';

    // Like button
    const likeBtn = document.createElement('button');
    likeBtn.className = 'like';
    likeBtn.innerHTML = `❤️ ${m.likes || 0}`;
    likeBtn.addEventListener('click', () => {
      m.likes = (m.likes || 0) + 1;
      saveMemes(memes);
      renderBoard();
    });

    // Share (copy image URL)
    const shareBtn = document.createElement('button');
    shareBtn.className = 'share btn ghost';
    shareBtn.textContent = 'Copy Image URL';
    shareBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(m.image);
        alert('Image URL copied to clipboard.');
      } catch (e) {
        alert('Could not copy. You can right click the image and copy URL.');
      }
    });

    // Delete (only if author matches entered author or if author field is blank)
    const delBtn = document.createElement('button');
    delBtn.className = 'btn';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => {
      const currentUser = (authorEl.value || '').trim();
      // allow delete if same author name or if post author was blank
      if (m.author && currentUser && m.author === currentUser) {
        if (!confirm('Delete this meme?')) return;
      } else {
        if (!confirm('Delete this meme? (Only allowed if you posted it with the same name)')) return;
      }
      memes = memes.filter(x => x.id !== m.id);
      saveMemes(memes);
      renderBoard();
    });

    actions.appendChild(likeBtn);
    actions.appendChild(shareBtn);
    actions.appendChild(delBtn);

    card.appendChild(img);
    card.appendChild(captionDiv);
    card.appendChild(meta);
    card.appendChild(actions);

    boardEl.appendChild(card);
  }

  emptyMsg.style.display = shown ? 'none' : 'block';
  countText.textContent = `${memes.length} memes`;
}

// Escape simple HTML to avoid injection when showing captions/authors
function escapeHtml(s) {
  if (!s) return '';
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ---------- Create / Generate ----------

// Create a meme object and save
function createMeme({ image, caption, category, author }) {
  const meme = {
    id: uid(),
    image,
    caption: caption || '',
    category: category || 'funny',
    author: author || 'Anonymous',
    likes: 0,
    createdAt: Date.now()
  };
  memes.push(meme);
  saveMemes(memes);
  renderBoard();
}

// Basic function that builds a generated meme image 
function buildGeneratedImage(template, captionText) {
  // create 800x800 canvas, fill with template color and put emoji center, then overlay caption
  const size = 800;
  const cvs = document.createElement('canvas');
  cvs.width = size; cvs.height = size;
  const ctx = cvs.getContext('2d');

  // background color
  ctx.fillStyle = template.bg;
  ctx.fillRect(0,0,size,size);

  // emoji big center
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.floor(size*0.35)}px serif`;
  ctx.fillText(template.emoji, size/2, size/2);
  ctx.restore();

  // caption text near bottom (simple wrap)
  if (captionText) {
    const fontSize = 40;
    ctx.font = `700 ${fontSize}px Impact, Arial Black, sans-serif`;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'black';

    const maxWidth = size - 80;
    const words = captionText.split(' ');
    let line = '', lines = [];
    for (let i=0;i<words.length;i++) {
      const test = line ? (line + ' ' + words[i]) : words[i];
      if (ctx.measureText(test).width > maxWidth) {
        if (line) lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);

    let startY = size - (lines.length * (fontSize*1.05)) - 40;
    for (let i=0;i<lines.length;i++){
      const y = startY + i * (fontSize * 1.05);
      ctx.strokeText(lines[i].toUpperCase(), size/2, y);
      ctx.fillText(lines[i].toUpperCase(), size/2, y);
    }
  }

  return cvs.toDataURL('image/png');
}

// When "Generate Meme" clicked: pick a random template and caption for the chosen category, build image and create post
generateBtn.addEventListener('click', () => {
  const cat = categoryEl.value;
  const template = templates[Math.floor(Math.random()*templates.length)];
  const pool = captionsByCategory[cat] || ['Generated meme'];
  const captionText = pool[Math.floor(Math.random()*pool.length)];
  const imageData = buildGeneratedImage(template, captionText);
  const author = (authorEl.value || 'Anonymous').trim();
  createMeme({ image: imageData, caption: captionText, category: cat, author });
});


// Post meme from chosen file
postBtn.addEventListener('click', () => {
  const fileInput = document.getElementById('imageFile');
  const file = fileInput.files[0];

  if (!file) {
    alert('Please choose an image first!');
    return;
  }

  const reader = new FileReader();
  reader.onload = function (event) {
    const imageData = event.target.result; // base64 image
    const caption = captionEl.value.trim();
    const category = categoryEl.value;
    const author = (authorEl.value || 'Anonymous').trim();

    createMeme({ image: imageData, caption, category, author });
    fileInput.value = '';
    captionEl.value = '';
  };
  reader.readAsDataURL(file);
});


// Other controls 
filterEl.addEventListener('change', renderBoard);

// Clear board (dangerous)
clearBtn.addEventListener('click', () => {
  if (!confirm('Clear all memes from this browser? This cannot be undone.')) return;
  memes = [];
  saveMemes(memes);
  renderBoard();
});

// Reset only likes to zero
resetLikesBtn.addEventListener('click', () => {
  for (const m of memes) m.likes = 0;
  saveMemes(memes);
  renderBoard();
});

// Initial render 
renderBoard();