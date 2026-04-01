// Admin Panel JavaScript - Question Management

// State
let questions = [];
let currentView = 'dashboard';
let editingQuestionId = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadQuestions();
    loadStories(); // NEW
    setupEventListeners();

    // Story Form Listener
    const storyForm = document.getElementById('story-form');
    if (storyForm) storyForm.addEventListener('submit', handleStorySubmit);

    updateDashboard();
    // Start with all categories selected visually
    filterByCategory('');
    switchView('dashboard');
});

// Load questions from API
async function loadQuestions() {
    try {
        const response = await fetch('http://localhost:3001/api/questions');
        if (response.ok) {
            questions = await response.json();
            updateDashboard();
            renderQuestionsList();
            showToast(`✅ ${questions.length} soru yüklendi!`, 'success');
        } else {
            showToast('Sorular yüklenirken hata oluştu', 'error');
        }
    } catch (e) {
        showToast('Sunucu bağlantı hatası! Server çalışıyor mu?', 'error');
        console.error(e);
    }
}

// Save questions to API
async function saveQuestions() {
    try {
        const response = await fetch('http://localhost:3001/api/questions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(questions)
        });

        if (!response.ok) {
            throw new Error('Kaydetme başarısız');
        }
    } catch (e) {
        showToast('Kayıt hatası: ' + e.message, 'error');
    }
}

// Setup event listeners
function setupEventListeners() {
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const view = e.currentTarget.dataset.view;
            switchView(view);
        });
    });

    document.getElementById('question-form').addEventListener('submit', handleFormSubmit);
    document.getElementById('cancel-btn').addEventListener('click', () => {
        switchView('questions');
        resetForm();
    });

    // Image Upload
    const uploadBtn = document.getElementById('upload-btn');
    const fileInput = document.getElementById('image-upload');
    const categorySelect = document.getElementById('question-category');

    uploadBtn.addEventListener('click', () => {
        if (!categorySelect.value) {
            showToast('Lütfen önce bir kategori seçin!', 'info');
            categorySelect.focus();
            return;
        }
        fileInput.click();
    });

    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('image', file);
        formData.append('category', categorySelect.value);

        showToast('Resim yükleniyor...', 'info');
        uploadBtn.disabled = true;
        uploadBtn.textContent = '⏳';

        try {
            const response = await fetch('http://localhost:3001/api/upload', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                document.getElementById('question-image').value = data.imageUrl;
                updateImagePreview(data.imageUrl);
                showToast('Resim yüklendi!', 'success');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            showToast('Yükleme hatası: ' + error.message, 'error');
        } finally {
            uploadBtn.disabled = false;
            uploadBtn.textContent = '📤 Yükle';
            fileInput.value = ''; // Reset
        }
    });

    // Image URL manual input change
    document.getElementById('question-image').addEventListener('input', (e) => {
        updateImagePreview(e.target.value);
    });

    // Search & Filter
    document.getElementById('search-input').addEventListener('input', renderQuestionsList);
    document.getElementById('filter-difficulty').addEventListener('change', renderQuestionsList);

    // Import/Export
    document.getElementById('import-btn').addEventListener('click', () => {
        document.getElementById('import-file').click();
    });

    document.getElementById('import-file').addEventListener('change', handleImport);
    document.getElementById('export-btn').addEventListener('click', handleExport);
}

function updateImagePreview(url) {
    const imagePreview = document.getElementById('image-preview');
    if (!url) {
        imagePreview.innerHTML = '';
        return;
    }
    imagePreview.innerHTML = `<img src="${url}" style="max-width:300px;max-height:200px;border-radius:12px;border:1px solid rgba(255,255,255,0.1);margin-top:10px;" onerror="this.parentElement.innerHTML='⚠️ Resim yüklenemedi'">`;
}

// Switch views
function switchView(view) {
    currentView = view;

    const titles = {
        'dashboard': 'Genel Bakış',
        'questions': 'Soru Listesi',
        'add-question': editingQuestionId ? 'Soruyu Düzenle' : 'Yeni Soru',
        'import-export': 'Veri Yönetimi',
        'stories': 'Hikayeler' // NEW
    };

    document.getElementById('view-subtitle').textContent = titles[view] || 'Yönetici';

    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });

    document.querySelectorAll('.view').forEach(v => {
        v.classList.add('hidden');
        v.classList.remove('active');
    });

    const targetView = document.getElementById(`${view}-view`);
    targetView.classList.remove('hidden');
    targetView.classList.add('active');

    if (view === 'dashboard') {
        updateDashboard();
    } else if (view === 'questions') {
        renderQuestionsList();
    } else if (view === 'add-question') {
        if (!editingQuestionId) {
            resetForm();
        }
    }
}

// Update dashboard stats
function updateDashboard() {
    const stats = {
        turkish: questions.filter(q => q.category === 'turkish').length,
        science: questions.filter(q => q.category === 'science').length,
        social: questions.filter(q => q.category === 'social').length,
        religion: questions.filter(q => q.category === 'religion').length,
        total: questions.length
    };

    document.getElementById('stat-turkish').textContent = stats.turkish;
    document.getElementById('stat-science').textContent = stats.science;
    document.getElementById('stat-social').textContent = stats.social;
    document.getElementById('stat-religion').textContent = stats.religion;
    document.getElementById('stat-total').textContent = stats.total;
}

// Filter by category tab
function filterByCategory(category) {
    document.getElementById('filter-category').value = category;
    document.querySelectorAll('.cat-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.cat === category);
    });
    renderQuestionsList();
}

// Update tab counts
function updateTabCounts() {
    const el = (id) => document.getElementById(id);
    if (el('tab-count-all')) el('tab-count-all').textContent = questions.length;
    if (el('tab-count-turkish')) el('tab-count-turkish').textContent = questions.filter(q => q.category === 'turkish').length;
    if (el('tab-count-science')) el('tab-count-science').textContent = questions.filter(q => q.category === 'science').length;
    if (el('tab-count-social')) el('tab-count-social').textContent = questions.filter(q => q.category === 'social').length;
    if (el('tab-count-religion')) el('tab-count-religion').textContent = questions.filter(q => q.category === 'religion').length;
}

// Rich Text Renderer for Admin List
function renderRichText(text) {
    if (!text) return '';
    // Handle **bold** and _underline_ (from app component logic)
    // Supports **bold**, __underline__, and _underline_
    return text.replace(/\*\*(.*?)\*\*/g, '<strong class="font-black text-slate-900">$1</strong>')
        .replace(/(__|_)(.*?)\1/g, '<u class="decoration-red-500 decoration-[2px] underline-offset-2 font-bold">$2</u>');
}

// Render questions list
function renderQuestionsList() {
    const filterCategory = document.getElementById('filter-category').value;
    const filterDifficulty = document.getElementById('filter-difficulty').value;
    const searchText = document.getElementById('search-input').value.toLowerCase();
    const container = document.getElementById('questions-container');

    updateTabCounts();

    let filtered = questions;

    if (filterCategory) {
        filtered = filtered.filter(q => q.category === filterCategory);
    }

    if (filterDifficulty) {
        filtered = filtered.filter(q => (q.difficulty || 'medium') === filterDifficulty);
    }

    if (searchText) {
        filtered = filtered.filter(q =>
            q.text.toLowerCase().includes(searchText) ||
            (q.explanation && q.explanation.toLowerCase().includes(searchText))
        );
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="py-12 text-center space-y-2 grayscale opacity-50">
                <div class="text-4xl">🔍</div>
                <p class="text-xs font-black text-slate-400 uppercase tracking-widest">
                    ${searchText ? 'Eşleşen sonuç yok' : 'Soru bulunmuyor'}
                </p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map((q, idx) => {
        const imgDisplay = q.image
            ? `<div class="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 border border-slate-100 bg-slate-50">
                   <img src="${q.image}" class="w-full h-full object-cover" onerror="this.parentElement.style.display='none'">
               </div>`
            : '';

        return `
            <div class="bg-white p-4 rounded-[28px] border border-slate-100 shadow-sm flex flex-col gap-3 group animate-in slide-in-from-bottom-2 duration-300">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex-1 flex gap-3">
                        ${imgDisplay}
                        <div class="flex-1 space-y-1">
                            <div class="flex items-center gap-2">
                                <span class="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${getCategoryClass(q.category)}">
                                    ${getCategoryName(q.category)}
                                </span>
                                <span class="text-[9px] font-black uppercase tracking-widest text-slate-300">#${q.id}</span>
                            </div>
                            <p class="text-sm font-bold text-slate-700 leading-snug break-words">${renderRichText(q.text)}</p>
                        </div>
                    </div>
                </div>

                <div class="h-px bg-slate-50 mx-2"></div>

                <div class="flex items-center justify-between">
                    <div class="flex gap-1">
                         <span class="text-[9px] font-black uppercase tracking-widest py-1 px-3 rounded-full bg-slate-100 text-slate-400">
                            ${getDifficultyName(q.difficulty || 'medium')}
                        </span>
                    </div>
                    <div class="flex gap-2">
                        <button onclick="editQuestion('${q.id}')" class="w-9 h-9 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center hover:bg-slate-900 hover:text-white transition-all active:scale-95">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button onclick="deleteQuestion('${q.id}')" class="w-9 h-9 rounded-xl bg-red-50 text-red-400 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all active:scale-95">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                        </button>
                    </div>
                </div>
            </div>`;
    }).join('');
}

function getCategoryClass(cat) {
    const classes = {
        turkish: 'bg-orange-50 text-orange-500',
        science: 'bg-cyan-50 text-cyan-500',
        social: 'bg-blue-50 text-blue-500',
        religion: 'bg-amber-50 text-amber-500'
    };
    return classes[cat] || 'bg-slate-50 text-slate-400';
}

// Handle form submit
async function handleFormSubmit(e) {
    e.preventDefault();

    const imageInput = document.getElementById('question-image');
    const imageVal = imageInput ? imageInput.value.trim() : '';

    const question = {
        id: editingQuestionId || Date.now(),
        category: document.getElementById('question-category').value,
        text: document.getElementById('question-text').value.trim(),
        options: [
            document.getElementById('option-0').value.trim(),
            document.getElementById('option-1').value.trim(),
            document.getElementById('option-2').value.trim(),
            document.getElementById('option-3').value.trim(),
            document.getElementById('option-4').value.trim()
        ].filter(o => o !== ''),
        correctOption: parseInt(document.getElementById('correct-option').value),
        explanation: document.getElementById('question-explanation').value.trim(),
        difficulty: document.getElementById('question-difficulty').value
    };

    if (imageVal) question.image = imageVal;

    if (editingQuestionId) {
        const index = questions.findIndex(q => String(q.id) === String(editingQuestionId));
        if (index >= 0) {
            if (!imageVal && questions[index].image) {
                question.image = questions[index].image;
            }
            questions[index] = question;
            showToast('Soru başarıyla güncellendi', 'success');
        }
    } else {
        questions.push(question);
        showToast('Yeni soru başarıyla eklendi', 'success');
    }

    await saveQuestions(); // Use await for API call
    updateDashboard();

    // Determine which category to view
    const filterCat = document.getElementById('filter-category').value;
    // Visually update tabs to match current filter
    document.querySelectorAll('.cat-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.cat === filterCat);
    });

    renderQuestionsList();

    switchView('questions');
    resetForm();
}

// Edit question
function editQuestion(id) {
    const question = questions.find(q => String(q.id) === String(id));
    if (!question) return;

    editingQuestionId = question.id;
    const formTitle = document.getElementById('form-title');
    if (formTitle) formTitle.textContent = 'Soruyu Düzenle';

    if (document.getElementById('question-category')) document.getElementById('question-category').value = question.category;
    if (document.getElementById('question-text')) document.getElementById('question-text').value = question.text;
    if (document.getElementById('option-0')) document.getElementById('option-0').value = question.options[0] || '';
    if (document.getElementById('option-1')) document.getElementById('option-1').value = question.options[1] || '';
    if (document.getElementById('option-2')) document.getElementById('option-2').value = question.options[2] || '';
    if (document.getElementById('option-3')) document.getElementById('option-3').value = question.options[3] || '';
    if (document.getElementById('option-4')) document.getElementById('option-4').value = question.options[4] || '';
    if (document.getElementById('correct-option')) document.getElementById('correct-option').value = question.correctOption;
    if (document.getElementById('question-explanation')) document.getElementById('question-explanation').value = question.explanation || '';
    if (document.getElementById('question-difficulty')) document.getElementById('question-difficulty').value = question.difficulty || 'medium';

    const imageInput = document.getElementById('question-image');
    if (imageInput) imageInput.value = question.image || '';
    updateImagePreview(question.image);

    switchView('add-question');
}

// Delete question
async function deleteQuestion(id) { // Make async
    showConfirm('Silme Onayı', 'Bu soruyu silmek istediğinizden emin misiniz?', async () => { // Make callback async
        questions = questions.filter(q => String(q.id) !== String(id));
        await saveQuestions(); // Use await for API call
        updateDashboard();
        renderQuestionsList();
        showToast('Soru silindi', 'success');
    });
}

// Reset form
function resetForm() {
    editingQuestionId = null;
    const formTitle = document.getElementById('form-title');
    if (formTitle) formTitle.textContent = 'Yeni Soru Ekle';
    const form = document.getElementById('question-form');
    if (form) form.reset();

    // Auto-select category if filtering
    const filterCat = document.getElementById('filter-category').value;
    if (filterCat) {
        document.getElementById('question-category').value = filterCat;
    }

    const preview = document.getElementById('image-preview');
    if (preview) preview.innerHTML = '';
}

// Import questions
async function handleImport(e) { // Make async
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => { // Make onload async
        try {
            const imported = JSON.parse(event.target.result);

            if (!Array.isArray(imported)) {
                showToast('Geçersiz dosya formatı!', 'error');
                return;
            }

            imported.forEach(q => {
                const existingIndex = questions.findIndex(existing => String(existing.id) === String(q.id));
                if (existingIndex >= 0) {
                    questions[existingIndex] = q;
                } else {
                    questions.push(q);
                }
            });

            await saveQuestions(); // Use await for API call
            updateDashboard();
            showToast(`${imported.length} soru başarıyla yüklendi!`, 'success');
            switchView('dashboard');
        } catch (error) {
            showToast('Dosya okuma hatası: ' + error.message, 'error');
        }
    };

    reader.readAsText(file);
    e.target.value = '';
}

// Export questions
function handleExport() {
    if (questions.length === 0) {
        showToast('Dışa aktarılacak soru bulunmuyor!', 'error');
        return;
    }

    const dataStr = JSON.stringify(questions, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `catli_questions_${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    URL.revokeObjectURL(url);
    showToast('Sorular indirildi', 'success');
}

// Toast Notification
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '❌';

    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;

    container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Confirmation Modal
function showConfirm(title, message, onConfirm) {
    const modal = document.getElementById('confirm-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const confirmBtn = document.getElementById('modal-confirm');
    const cancelBtn = document.getElementById('modal-cancel');

    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modal.classList.add('active');

    const closeModal = () => {
        modal.classList.remove('active');
        confirmBtn.onclick = null;
        cancelBtn.onclick = null;
    };

    confirmBtn.onclick = () => {
        onConfirm();
        closeModal();
    };

    cancelBtn.onclick = closeModal;
}

// Helper functions
function getCategoryName(category) {
    const names = {
        turkish: 'Türkçe',
        science: 'Fen Bilimleri',
        social: 'Sosyal Bilgiler',
        religion: 'Din Kültürü'
    };
    return names[category] || category;
}

function getDifficultyName(difficulty) {
    const names = {
        easy: 'Kolay',
        medium: 'Orta',
        hard: 'Zor'
    };
    return names[difficulty] || difficulty;
}

function truncate(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

// --- STORY MANAGEMENT LOGIC ---
let stories = [];

const STORY_COLORS = [
    'from-pink-500 via-red-500 to-yellow-500', // Instagram
    'from-blue-400 via-indigo-500 to-purple-500', // Cool
    'from-emerald-400 via-teal-500 to-cyan-500', // Nature
    'from-orange-400 via-amber-500 to-yellow-400', // Warm
    'from-rose-400 via-fuchsia-500 to-indigo-500', // Vibrant
    'from-slate-900 via-purple-900 to-slate-900', // Dark
    'from-cyan-400 via-blue-500 to-indigo-500', // Ocean
    'from-red-500 via-orange-500 to-amber-500'  // Fire
];

function loadStories() {
    try {
        const saved = localStorage.getItem('app_stories');
        if (saved) {
            stories = JSON.parse(saved);
            renderStoriesList();
        }
        renderColorOptions(); // Initialize colors
    } catch (e) { console.error('Error loading stories', e); }
}

function renderColorOptions() {
    const container = document.getElementById('color-options');
    if (!container) return;

    const currentVal = document.getElementById('story-color').value;

    container.innerHTML = STORY_COLORS.map(color => `
        <div class="color-option w-10 h-10 rounded-full bg-gradient-to-tr ${color} cursor-pointer hover:scale-110 transition-transform ${currentVal === color ? 'ring-2 ring-offset-2 ring-slate-900' : ''}"
             onclick="selectColor('${color}')">
             ${currentVal === color ? '<div class="w-full h-full flex items-center justify-center text-white"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></div>' : ''}
        </div>
    `).join('');
}

window.selectColor = function (color) {
    document.getElementById('story-color').value = color;
    renderColorOptions(); // Re-render to show selection
}

function renderStoriesList() {
    const container = document.getElementById('stories-list');
    if (!container) return;

    if (stories.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 opacity-50">
                <div class="text-3xl mb-2">📭</div>
                <p class="text-[10px] font-bold text-slate-400 uppercase">Hikaye bulunmuyor</p>
            </div>
        `;
        return;
    }

    container.innerHTML = stories.map(s => `
        <div class="bg-white p-3 rounded-2xl border border-slate-100 flex items-center gap-3 shadow-sm animate-in slide-in-from-bottom-2">
            <div class="w-12 h-12 rounded-full p-[2px] bg-gradient-to-tr ${s.color || 'from-pink-500 to-yellow-500'}">
                <img src="${s.thumbnail}" class="w-full h-full rounded-full object-cover border-2 border-white" onerror="this.src='https://ui-avatars.com/api/?name=Story'">
            </div>
            <div class="flex-1 min-w-0">
                <h4 class="font-bold text-slate-900 text-sm truncate">${s.title}</h4>
                <p class="text-[10px] font-bold text-slate-400 truncate">${s.text || 'Görsel içeriği'}</p>
                <div class="flex items-center gap-2 mt-0.5">
                    <span class="text-[9px] font-bold text-slate-300">
                        ${new Date(s.date).toLocaleDateString()}
                    </span>
                    <span class="text-[9px] font-bold ${s.viewed ? 'text-slate-300' : 'text-green-500'}">
                        ${s.viewed ? 'İzlenmiş' : 'Yeni'}
                    </span>
                </div>
            </div>
            <button onclick="deleteStory('${s.id}')" class="w-8 h-8 rounded-xl bg-red-50 text-red-400 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all active:scale-95">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
            </button>
        </div>
    `).join('');
}

function handleStorySubmit(e) {
    e.preventDefault();

    const titleBtn = document.getElementById('story-title');
    const imageBtn = document.getElementById('story-image');
    const textBtn = document.getElementById('story-text');
    const colorInput = document.getElementById('story-color');

    const title = titleBtn.value.trim();
    const image = imageBtn.value.trim();
    const text = textBtn.value.trim();
    const color = colorInput.value;

    if (!title || !image) {
        showToast('Başlık ve Görsel zorunludur', 'error');
        return;
    }

    const newStory = {
        id: Date.now().toString(),
        title,
        thumbnail: image,
        contentImage: image,
        text,
        color: color || 'from-pink-500 via-red-500 to-yellow-500',
        date: new Date().toISOString(),
        viewed: false
    };

    stories.unshift(newStory); // Add to top
    localStorage.setItem('app_stories', JSON.stringify(stories));

    showToast('Hikaye paylaşıldı! 📸', 'success');
    e.target.reset();

    // Reset color to default manually
    colorInput.value = STORY_COLORS[0];
    renderColorOptions();

    renderStoriesList();
}


function deleteStory(id) {
    if (confirm('Hikayeyi silmek istediğine emin misin?')) {
        stories = stories.filter(s => String(s.id) !== String(id));
        localStorage.setItem('app_stories', JSON.stringify(stories));
        renderStoriesList();
        showToast('Hikaye silindi', 'success');
    }
}

