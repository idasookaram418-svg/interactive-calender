// ========================
// DOM Element References
// ========================
const els = {
    themeToggle: document.getElementById('themeToggle'),
    themeIcon: document.getElementById('themeIcon'),
    body: document.body,

    miniGrid: document.getElementById('miniCalendarGrid'),
    miniMonth: document.getElementById('miniCalendarMonth'),
    miniPrev: document.getElementById('miniPrevMonth'),
    miniNext: document.getElementById('miniNextMonth'),

    mainGrid: document.getElementById('mainCalendarGrid'),
    mainMonth: document.getElementById('mainCalendarMonth'),
    mainPrev: document.getElementById('mainPrevMonth'),
    mainNext: document.getElementById('mainNextMonth'),

    upcomingList: document.getElementById('upcomingQuestsList'),

    // Search
    searchInput:   document.getElementById('questSearch'),
    searchClear:   document.getElementById('searchClear'),
    searchDropdown: document.getElementById('searchDropdown'),

    // Quest Modal
    modal: document.getElementById('questModal'),
    addBtn: document.getElementById('addQuestBtn'),
    closeModalBtn: document.getElementById('closeModal'),
    deleteBtn: document.getElementById('deleteQuestBtn'),
    saveBtn: document.getElementById('saveQuestBtn'),
    questForm: document.getElementById('questForm'),
    modalTitle: document.querySelector('#questModal .modal-header h2'),

    // Day Modal
    dayModal: document.getElementById('dayModal'),
    dayModalDate: document.getElementById('dayModalDate'),
    dayModalList: document.getElementById('dayModalList'),
    closeDayModalBtn: document.getElementById('closeDayModal'),
    addQuestFromDayBtn: document.getElementById('addQuestFromDayBtn'),

    inputs: {
        title: document.getElementById('questTitle'),
        date: document.getElementById('questDate'),
        type: document.getElementById('questType'),
        time: document.getElementById('questTime'),
    }
};

// ========================
// Live Search Dropdown
// ========================
function renderSearchDropdown(query) {
    const q = query.trim().toLowerCase();
    const dropdown = els.searchDropdown;

    if (!q) {
        dropdown.style.display = 'none';
        dropdown.innerHTML = '';
        return;
    }

    const results = state.quests
        .filter(quest =>
            quest.title.toLowerCase().includes(q) ||
            quest.type.toLowerCase().includes(q)
        )
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    dropdown.innerHTML = '';

    if (results.length === 0) {
        dropdown.innerHTML = `<div class="search-no-results">No quests found for "<strong>${query}</strong>"</div>`;
    } else {
        results.forEach(quest => {
            const date = new Date(quest.date);
            const item = document.createElement('div');
            item.className = 'search-result-item';
            item.innerHTML = `
                <span class="material-icons" style="font-size:1rem;color:var(--gold);flex-shrink:0;">${QUEST_ICONS[quest.type]}</span>
                <div class="search-result-info">
                    <div class="search-result-title">${highlightMatch(quest.title, query)}</div>
                    <div class="search-result-meta">${date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})} · ${formatTime(quest.time)} · ${quest.type}</div>
                </div>
            `;
            item.addEventListener('mousedown', (e) => {
                e.preventDefault(); // prevent blur firing before click
                closeSearch();
                // Jump to that month and open edit modal
                state.currentDate  = new Date(date.getFullYear(), date.getMonth(), 1);
                state.selectedDate = date;
                render();
                openModal(quest.id);
            });
            dropdown.appendChild(item);
        });

        const count = document.createElement('div');
        count.className = 'search-result-count';
        count.textContent = `${results.length} quest${results.length !== 1 ? 's' : ''} found`;
        dropdown.appendChild(count);
    }

    dropdown.style.display = 'block';
}

function highlightMatch(text, query) {
    if (!query.trim()) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<mark style="background:var(--gold);color:#1a0a2e;border-radius:2px;padding:0 1px;">$1</mark>');
}

function closeSearch() {
    els.searchInput.value = '';
    els.searchClear.style.display = 'none';
    els.searchDropdown.style.display = 'none';
    els.searchDropdown.innerHTML = '';
}

// ── Search Event Listeners ──
els.searchInput.addEventListener('input', () => {
    const val = els.searchInput.value;
    els.searchClear.style.display = val.length > 0 ? 'flex' : 'none';
    renderSearchDropdown(val);
});

els.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSearch();
});

els.searchInput.addEventListener('blur', () => {
    // Small delay so mousedown on result fires first
    setTimeout(() => {
        els.searchDropdown.style.display = 'none';
    }, 150);
});

els.searchInput.addEventListener('focus', () => {
    if (els.searchInput.value.trim()) {
        renderSearchDropdown(els.searchInput.value);
    }
});

els.searchClear.addEventListener('click', () => {
    closeSearch();
    els.searchInput.focus();
});

// ========================
// Master Render
// ========================
function render() {
    renderTheme();
    renderMiniCalendar();
    renderMainCalendar();
    renderUpcomingQuests();
}

// ========================
// Theme
// ========================
function renderTheme() {
    if (state.theme === 'light') {
        els.body.classList.add('light-mode');
        els.themeIcon.textContent = 'dark_mode';
    } else {
        els.body.classList.remove('light-mode');
        els.themeIcon.textContent = 'light_mode';
    }
}

// ========================
// Mini Calendar
// ========================
function renderMiniCalendar() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();

    els.miniMonth.textContent = formatDateFull(state.currentDate);
    els.miniGrid.innerHTML = '';

    // Weekday labels
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach(d => {
        const el = document.createElement('div');
        el.className = 'mini-day-label';
        el.textContent = d;
        els.miniGrid.appendChild(el);
    });

    const days = getCalendarData(year, month);
    const today = new Date();

    days.forEach(d => {
        const el = document.createElement('div');
        const dateObj = new Date(d.year, d.month, d.day);

        el.className = 'mini-day';
        if (!d.currentMonth) {
            el.classList.add('empty');
        } else {
            el.textContent = d.day;
        }

        if (isSameDay(dateObj, today)) el.classList.add('today');
        if (isSameDay(dateObj, state.selectedDate)) el.classList.add('selected');

        if (d.currentMonth) {
            el.onclick = () => {
                state.selectedDate = dateObj;
                render();
            };
        }

        els.miniGrid.appendChild(el);
    });
}

// ========================
// Main Calendar
// ========================
function renderMainCalendar() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();

    els.mainMonth.textContent = formatDateFull(state.currentDate);
    els.mainGrid.innerHTML = '';

    const days = getCalendarData(year, month);
    const today = new Date();

    days.forEach(d => {
        const dateObj = new Date(d.year, d.month, d.day);
        const dayQuests = state.quests.filter(q => isSameDay(new Date(q.date), dateObj));

        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day';
        if (!d.currentMonth) dayEl.classList.add('other-month');
        if (isSameDay(dateObj, today)) dayEl.classList.add('today');
        if (isSameDay(dateObj, state.selectedDate)) dayEl.classList.add('selected');

        dayEl.onclick = () => {
            state.selectedDate = dateObj;
            if (d.month !== month) {
                state.currentDate = new Date(d.year, d.month, 1);
            }
            render();
            openDayModal();
        };

        const numberEl = document.createElement('div');
        numberEl.className = 'day-number';
        numberEl.textContent = d.day;
        dayEl.appendChild(numberEl);

        dayQuests.forEach(q => {
            const eventEl = document.createElement('div');
            eventEl.className = 'day-event';
            eventEl.innerHTML = `<span class="material-icons">${QUEST_ICONS[q.type]}</span>${q.title}`;
            eventEl.onclick = (e) => {
                e.stopPropagation();
                openModal(q.id);
            };
            dayEl.appendChild(eventEl);
        });

        els.mainGrid.appendChild(dayEl);
    });
}

// ========================
// Upcoming Quests (Sidebar)
// ========================
function renderUpcomingQuests() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = state.quests
        .filter(q => new Date(q.date) >= today)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 3);

    els.upcomingList.innerHTML = '';

    if (upcoming.length === 0) {
        els.upcomingList.innerHTML = '<div style="text-align:center; opacity:0.6; padding:20px;">No quests on the horizon...</div>';
        return;
    }

    upcoming.forEach(q => {
        const date = new Date(q.date);
        const card = document.createElement('div');
        card.className = 'quest-card';
        card.innerHTML = `
            <div class="quest-title">
                <span class="material-icons quest-icon">${QUEST_ICONS[q.type]}</span>
                ${q.title}
            </div>
            <div class="quest-details">${date.toLocaleDateString()} at ${formatTime(q.time)}</div>
        `;
        card.onclick = () => openModal(q.id);
        els.upcomingList.appendChild(card);
    });
}