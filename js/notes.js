const lockScreen = document.getElementById('lockScreen');
const noteContent = document.getElementById('noteContent');
const passwordInput = document.getElementById('passwordInput');
const unlockBtn = document.getElementById('unlockBtn');
const setPasswordBtn = document.getElementById('setPasswordBtn');
const lockError = document.getElementById('lockError');
const addNoteBtn = document.getElementById('addNoteBtn');
const lockAgainBtn = document.getElementById('lockAgainBtn');
const noteList = document.getElementById('noteList');
const noteModal = document.getElementById('noteModal');
const modalTitle = document.getElementById('modalTitle');
const editNoteId = document.getElementById('editNoteId');
const noteTitle = document.getElementById('noteTitle');
const noteBody = document.getElementById('noteBody');
const cancelNote = document.getElementById('cancelNote');
const saveNote = document.getElementById('saveNote');
const passwordModal = document.getElementById('passwordModal');
const newPassword = document.getElementById('newPassword');
const confirmPassword = document.getElementById('confirmPassword');
const cancelPassword = document.getElementById('cancelPassword');
const confirmPasswordBtn = document.getElementById('confirmPasswordBtn');
const toast = document.getElementById('toast');

let notes = [];
let masterPassword = '';

async function deriveKey(password, salt) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function encrypt(text, password) {
    const encoder = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(text));
    const result = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
    result.set(salt, 0);
    result.set(iv, salt.length);
    result.set(new Uint8Array(encrypted), salt.length + iv.length);
    return btoa(String.fromCharCode(...result));
}

async function decrypt(base64, password) {
    const data = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    const salt = data.slice(0, 16);
    const iv = data.slice(16, 28);
    const encrypted = data.slice(28);
    const key = await deriveKey(password, salt);
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted);
    return new TextDecoder().decode(decrypted);
}

async function loadNotes() {
    const stored = localStorage.getItem('encryptedNotes');
    if (!stored) {
        notes = [];
        return;
    }
    try {
        const json = await decrypt(stored, masterPassword);
        notes = JSON.parse(json);
    } catch (e) {
        notes = [];
    }
}

async function saveNotes() {
    const json = JSON.stringify(notes);
    const encrypted = await encrypt(json, masterPassword);
    localStorage.setItem('encryptedNotes', encrypted);
}

async function unlock() {
    const pwd = passwordInput.value;
    if (!pwd) return;

    const stored = localStorage.getItem('encryptedNotes');
    if (!stored) {
        masterPassword = pwd;
        notes = [];
        showNotes();
        return;
    }

    try {
        masterPassword = pwd;
        await loadNotes();
        showNotes();
    } catch (e) {
        lockError.style.display = 'block';
        passwordInput.value = '';
    }
}

function showNotes() {
    lockScreen.style.display = 'none';
    noteContent.style.display = 'block';
    renderNotes();
}

function renderNotes() {
    if (notes.length === 0) {
        noteList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📝</div>
                <p>暂无笔记</p>
            </div>`;
        return;
    }

    noteList.innerHTML = notes.map((n, i) => `
        <div class="list-item">
            <div class="list-item-content">
                <div class="list-item-title">${escapeHtml(n.title)}</div>
                <div class="list-item-meta">${escapeHtml(n.body.substring(0, 50))}${n.body.length > 50 ? '...' : ''}</div>
            </div>
            <div class="list-item-actions">
                <button onclick="editNote(${i})" title="编辑">✏️</button>
                <button onclick="deleteNote(${i})" title="删除">🗑️</button>
            </div>
        </div>
    `).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

window.editNote = function(index) {
    const n = notes[index];
    modalTitle.textContent = '编辑笔记';
    editNoteId.value = index;
    noteTitle.value = n.title;
    noteBody.value = n.body;
    noteModal.classList.add('active');
};

window.deleteNote = async function(index) {
    if (confirm('确定删除此笔记？')) {
        notes.splice(index, 1);
        await saveNotes();
        renderNotes();
        showToast('已删除');
    }
};

function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
}

unlockBtn.addEventListener('click', unlock);
passwordInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') unlock(); });

lockAgainBtn.addEventListener('click', () => {
    lockScreen.style.display = 'block';
    noteContent.style.display = 'none';
    passwordInput.value = '';
    lockError.style.display = 'none';
});

addNoteBtn.addEventListener('click', () => {
    modalTitle.textContent = '新建笔记';
    editNoteId.value = '';
    noteTitle.value = '';
    noteBody.value = '';
    noteModal.classList.add('active');
});

saveNote.addEventListener('click', async () => {
    const title = noteTitle.value.trim();
    const body = noteBody.value.trim();
    if (!title) { showToast('请输入标题'); return; }

    const idx = editNoteId.value;
    if (idx !== '') {
        notes[idx] = { title, body };
    } else {
        notes.unshift({ title, body, createdAt: Date.now() });
    }
    await saveNotes();
    renderNotes();
    noteModal.classList.remove('active');
    showToast('已保存');
});

cancelNote.addEventListener('click', () => noteModal.classList.remove('active'));

setPasswordBtn.addEventListener('click', () => passwordModal.classList.add('active'));
cancelPassword.addEventListener('click', () => passwordModal.classList.remove('active'));

confirmPasswordBtn.addEventListener('click', async () => {
    const pwd = newPassword.value;
    const confirm = confirmPassword.value;
    if (!pwd || pwd !== confirm) { showToast('两次密码不一致'); return; }
    if (pwd.length < 4) { showToast('密码至少4位'); return; }

    const oldPwd = masterPassword;
    masterPassword = pwd;
    await saveNotes();
    passwordModal.classList.remove('active');
    showToast('密码已更新');
});

noteModal.addEventListener('click', (e) => { if (e.target === noteModal) noteModal.classList.remove('active'); });
passwordModal.addEventListener('click', (e) => { if (e.target === passwordModal) passwordModal.classList.remove('active'); });
