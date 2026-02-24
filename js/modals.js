// ========================
// Quest Modal (Add / Edit)
// ========================

function openModal(questId = null) {
    state.editingId = questId;
    els.modal.classList.add('open');

    if (questId) {
        const quest = state.quests.find(q => q.id === questId);
        if (!quest) return closeModal();

        els.modalTitle.textContent  = 'Edit Quest';
        els.saveBtn.textContent     = 'Update';
        els.deleteBtn.style.display = 'block';

        els.inputs.title.value = quest.title;
        els.inputs.type.value  = quest.type;
        els.inputs.time.value  = quest.time;
        els.inputs.date.value  = formatDateForInput(new Date(quest.date));
    } else {
        els.modalTitle.textContent  = 'Proclaim New Quest';
        els.saveBtn.textContent     = 'Proclaim';
        els.deleteBtn.style.display = 'none';

        els.questForm.reset();
        els.inputs.date.value = formatDateForInput(state.selectedDate);
        els.inputs.time.value = '12:00';
    }
}

function closeModal() {
    els.modal.classList.remove('open');
    els.questForm.reset();
    state.editingId = null;
}

// ========================
// Day View Modal
// ========================

function openDayModal() {
    const dateStr = state.selectedDate.toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    els.dayModalDate.textContent = dateStr;

    const quests = state.quests
        .filter(q => isSameDay(new Date(q.date), state.selectedDate))
        .sort((a, b) => a.time.localeCompare(b.time));

    els.dayModalList.innerHTML = '';

    if (quests.length === 0) {
        els.dayModalList.innerHTML =
            '<div style="text-align:center;padding:30px;opacity:0.6;font-style:italic;">No quests decreed for this day.</div>';
    } else {
        quests.forEach(q => {
            const item = document.createElement('div');
            item.className = 'day-quest-item';
            item.innerHTML = `
                <div style="display:flex;align-items:center;flex:1;">
                    <span class="day-quest-time">${formatTime(q.time)}</span>
                    <div>
                        <div style="font-weight:bold;display:flex;align-items:center;gap:5px;">
                            <span class="material-icons" style="font-size:1rem;color:var(--gold);">${QUEST_ICONS[q.type]}</span>
                            ${q.title}
                        </div>
                        <div style="font-size:0.8rem;opacity:0.7;">${q.type.charAt(0).toUpperCase() + q.type.slice(1)}</div>
                    </div>
                </div>
                <span class="material-icons" style="color:var(--gold);opacity:0.8;">edit</span>
            `;
            item.onclick = () => { closeDayModal(); openModal(q.id); };
            els.dayModalList.appendChild(item);
        });
    }

    els.dayModal.classList.add('open');
}

function closeDayModal() {
    els.dayModal.classList.remove('open');
}

// ========================
// Modal Event Listeners
// ========================

els.addBtn.onclick = () => openModal(null);

els.closeModalBtn.onclick = closeModal;
els.modal.onclick = (e) => { if (e.target === els.modal) closeModal(); };

// ─── Delete quest ────────────────────────────────────
els.deleteBtn.onclick = async () => {
    if (!state.editingId) return;
    if (!confirm('Are you sure you wish to abandon this quest?')) return;

    els.deleteBtn.disabled = true;
    try {
        await deleteQuestFromDB(state.editingId);
        state.quests = state.quests.filter(q => q.id !== state.editingId);
        closeModal();
        render();
    } catch (err) {
        alert('⚠️ Could not delete quest: ' + err.message);
    } finally {
        els.deleteBtn.disabled = false;
    }
};

// ─── Save / Update quest ─────────────────────────────
els.questForm.onsubmit = async (e) => {
    e.preventDefault();

    const dateObj = parseDateInput(els.inputs.date.value);
    const questData = {
        title: els.inputs.title.value,
        date:  dateObj,
        type:  els.inputs.type.value,
        time:  els.inputs.time.value
    };

    els.saveBtn.disabled = true;
    els.saveBtn.textContent = 'Saving…';

    try {
        if (state.editingId) {
            // ── UPDATE ──
            questData.id = state.editingId;
            await updateQuestInDB(questData);

            const index = state.quests.findIndex(q => q.id === state.editingId);
            if (index !== -1) state.quests[index] = { ...state.quests[index], ...questData };

        } else {
            // ── CREATE ──
            const saved = await saveQuestToDB(questData);
            state.quests.push(saved);
        }

        closeModal();
        render();

    } catch (err) {
        alert('⚠️ Could not save quest: ' + err.message);
        els.saveBtn.disabled = false;
        els.saveBtn.textContent = state.editingId ? 'Update' : 'Proclaim';
    }
};

// Day modal buttons
els.closeDayModalBtn.onclick   = closeDayModal;
els.addQuestFromDayBtn.onclick = () => { closeDayModal(); openModal(null); };
els.dayModal.onclick = (e) => { if (e.target === els.dayModal) closeDayModal(); };

// ========================
// Month Navigation
// ========================
function changeMonth(delta) {
    state.currentDate = new Date(
        state.currentDate.getFullYear(),
        state.currentDate.getMonth() + delta,
        1
    );
    render();
}

els.miniPrev.onclick  = () => changeMonth(-1);
els.miniNext.onclick  = () => changeMonth(1);
els.mainPrev.onclick  = () => changeMonth(-1);
els.mainNext.onclick  = () => changeMonth(1);

// ========================
// Theme Toggle
// ========================
els.themeToggle.onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', state.theme);
    renderTheme();
};