// ========================
// Utility / Helper Functions
// ========================

/** Check if two dates are the same calendar day */
function isSameDay(d1, d2) {
    return (
        d1.getDate()     === d2.getDate()     &&
        d1.getMonth()    === d2.getMonth()    &&
        d1.getFullYear() === d2.getFullYear()
    );
}

/** Format a date to "Month YYYY" string */
function formatDateFull(date) {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/** Format a time string "HH:MM" to "h:MM AM/PM" */
function formatTime(timeStr) {
    return new Date(`2000/01/01 ${timeStr}`).toLocaleTimeString('en-US', {
        hour: 'numeric', minute: '2-digit'
    });
}

/** Format a Date object to "YYYY-MM-DD" for <input type="date"> */
function formatDateForInput(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

/** Parse a "YYYY-MM-DD" string to a local Date object */
function parseDateInput(str) {
    const [y, m, d] = str.split('-');
    return new Date(+y, +m - 1, +d);
}

/** Build the 42-cell grid data for a calendar month */
function getCalendarData(year, month) {
    const firstDay        = new Date(year, month, 1).getDay();
    const daysInMonth     = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const days = [];

    for (let i = firstDay - 1; i >= 0; i--) {
        days.push({ day: daysInPrevMonth - i, month: month - 1, year: month === 0 ? year - 1 : year, currentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
        days.push({ day: i, month, year, currentMonth: true });
    }
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
        days.push({ day: i, month: month + 1, year: month === 11 ? year + 1 : year, currentMonth: false });
    }
    return days;
}

// ========================
// DB API helper — always parses safely
// ========================
async function apiFetch(url, options = {}) {
    const res  = await fetch(url, options);
    const text = await res.text();
    try {
        return { ok: res.ok, status: res.status, data: JSON.parse(text) };
    } catch (e) {
        // PHP returned HTML (error page) — surface it clearly
        const preview = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 300);
        throw new Error('Server returned non-JSON (HTTP ' + res.status + '): ' + preview);
    }
}

// ========================
// Database API Functions
// ========================

/** Fetch all quests from MySQL and populate state.quests */
async function loadQuestsFromDB() {
    try {
        const { data } = await apiFetch(API_BASE);
        if (data.success) {
            state.quests = data.quests.map(q => ({
                ...q,
                id:   +q.id,
                date: parseDateInput(q.date)
            }));
        } else {
            console.error('Failed to load quests:', data.error);
            showDBError(data.error || 'Failed to load quests from database.');
        }
    } catch (err) {
        console.error('Network/parse error loading quests:', err);
        showDBError(err.message);
    }
}

/** Save a new quest to MySQL; returns the saved quest object (with real DB id) */
async function saveQuestToDB(questData) {
    const { data } = await apiFetch(API_BASE, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
            title: questData.title,
            date:  formatDateForInput(new Date(questData.date)),
            time:  questData.time,
            type:  questData.type
        })
    });
    if (!data.success) throw new Error(data.error || 'Failed to save quest');
    return { ...data.quest, date: parseDateInput(data.quest.date), id: +data.quest.id };
}

/** Update an existing quest in MySQL */
async function updateQuestInDB(questData) {
    const { data, status } = await apiFetch(API_BASE, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
            id:    questData.id,
            title: questData.title,
            date:  formatDateForInput(new Date(questData.date)),
            time:  questData.time,
            type:  questData.type
        })
    });
    // rowCount===0 means data was unchanged — not a real error
    if (!data.success && status !== 404) {
        throw new Error(data.error || 'Failed to update quest');
    }
}

/** Delete a quest from MySQL */
async function deleteQuestFromDB(id) {
    const { data } = await apiFetch(API_BASE, {
        method:  'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ id })
    });
    if (!data.success) throw new Error(data.error || 'Failed to delete quest');
}

/** Show a friendly DB error in the chat messages area */
function showDBError(msg) {
    const el = document.getElementById('chatMessages');
    if (!el) return;
    const div = document.createElement('div');
    div.className   = 'chat-message system';
    div.textContent = '⚠️ ' + msg;
    el.appendChild(div);
}
