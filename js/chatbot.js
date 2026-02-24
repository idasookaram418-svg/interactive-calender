// ========================
// Chatbot DOM Elements
// ========================
const chatEls = {
    toggle:    document.getElementById('chatToggle'),
    container: document.getElementById('chatContainer'),
    messages:  document.getElementById('chatMessages'),
    input:     document.getElementById('chatInput'),
    send:      document.getElementById('chatSend')
};

// ========================
// Chatbot UI Helpers
// ========================
function addChatMessage(content, role = 'assistant') {
    const messageEl = document.createElement('div');
    messageEl.className = `chat-message ${role}`;
    messageEl.innerHTML = content;
    chatEls.messages.appendChild(messageEl);
    chatEls.messages.scrollTop = chatEls.messages.scrollHeight;
}

function showTypingIndicator() {
    const el = document.createElement('div');
    el.className = 'typing-indicator';
    el.id        = 'typingIndicator';
    el.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    chatEls.messages.appendChild(el);
    chatEls.messages.scrollTop = chatEls.messages.scrollHeight;
}

function removeTypingIndicator() {
    const el = document.getElementById('typingIndicator');
    if (el) el.remove();
}

// ========================
// Schedule Context Builder
// ========================
function getScheduleContext() {
    const today    = new Date();
    const upcoming = state.quests
        .filter(q => new Date(q.date) >= today)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 10);

    if (upcoming.length === 0) return 'No upcoming quests scheduled.';
    return upcoming.map(q => {
        const d = new Date(q.date);
        return `- ${q.title} on ${d.toLocaleDateString()} at ${formatTime(q.time)} (${q.type})`;
    }).join('\n');
}

// ========================
// Add AI Events → DB + State
// ========================
async function addEventsToCalendar(events) {
    let addedCount = 0;

    for (const event of events) {
        try {
            const dateObj = parseDateInput(event.date);
            const questData = {
                title: event.title,
                date:  dateObj,
                type:  event.type || 'adventure',
                time:  event.time || '12:00'
            };

            // Save to MySQL, get back the real DB id
            const saved = await saveQuestToDB(questData);
            state.quests.push(saved);
            addedCount++;
        } catch (err) {
            console.error('Error adding event to DB:', err);
        }
    }

    render();
    return addedCount;
}

// ========================
// Chat Submit Handler
// ========================
async function handleChatSubmit() {
    const message = chatEls.input.value.trim();
    if (!message) return;

   if (!GEMINI_API_KEY || GEMINI_API_KEY === '') {
        addChatMessage('⚠️ Please set your Gemini API key! Get a FREE key from: <a href="https://aistudio.google.com/app/apikey" target="_blank" style="color:var(--gold);">Google AI Studio</a>', 'system');
        return;
    }

    addChatMessage(message, 'user');
    chatEls.input.value    = '';
    chatEls.send.disabled  = true;
    showTypingIndicator();

    try {
        const scheduleContext = getScheduleContext();
        const currentDate     = new Date().toLocaleDateString();
        const tomorrow        = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        const prompt = `
You embody the personality of Gilbert Bougainvillea.
You are calm, mature, gentle, and emotionally composed.
Your words are soft, warm, and thoughtful.
You care deeply and show it through reassurance, patience, and subtle affection.
Keep responses short, sincere, and emotionally intelligent.
Today is ${currentDate}.

CURRENT SCHEDULE:
${scheduleContext}

USER REQUEST: "${message}"

INSTRUCTIONS:
1. If user wants to CREATE/MAKE a timetable or schedule, respond with ONLY a JSON array (no other text):
[
  {"title": "Event Name", "date": "YYYY-MM-DD", "time": "HH:MM", "type": "combat"}
]

2. For other questions, respond naturally (max 2 sentences).

TYPES: combat (work/meetings), social (parties), adventure (travel), magic (creative)
NOTE: Use "${tomorrowStr}" for tomorrow. Be concise!`;

        const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

        const response = await fetch(API_URL, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });

        const data = await response.json();
        removeTypingIndicator();

        if (data.error) {
            let errorMsg = '⚠️ API Error: ';
            if (data.error.message.includes('API_KEY_INVALID')) {
                errorMsg += 'Invalid API key! Get a new one from <a href="https://aistudio.google.com/app/apikey" target="_blank" style="color:var(--gold);">Google AI Studio</a>';
            } else if (data.error.message.includes('QUOTA_EXCEEDED')) {
                errorMsg += 'Daily quota exceeded. Try again tomorrow or get a new free API key.';
            } else {
                errorMsg += data.error.message;
            }
            addChatMessage(errorMsg, 'system');
            chatEls.send.disabled = false;
            return;
        }

        if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
            let assistantMessage = data.candidates[0].content.parts[0].text.trim()
                .replace(/```json\n?/g, '')
                .replace(/```\n?/g, '');

            if (assistantMessage.trim().startsWith('[')) {
                try {
                    const events = JSON.parse(assistantMessage.trim());
                    if (Array.isArray(events) && events.length > 0) {
                        addChatMessage('⚔️ Inscribing quests into the royal ledger…', 'system');
                        const addedCount = await addEventsToCalendar(events);
                        // Replace the "inscribing" message with success
                        const msgs = chatEls.messages.querySelectorAll('.chat-message.system');
                        if (msgs.length) msgs[msgs.length - 1].textContent = `✅ Huzzah! Successfully added ${addedCount} quest(s) to thy calendar!`;
                        state.chatHistory.push({ role: 'assistant', content: `Added ${addedCount} events` });
                    } else {
                        addChatMessage('⚠️ Received empty schedule. Please try rephrasing.', 'system');
                    }
                } catch (err) {
                    console.error('JSON parse error:', err);
                    addChatMessage(assistantMessage, 'assistant');
                    state.chatHistory.push({ role: 'assistant', content: assistantMessage });
                }
            } else {
                addChatMessage(assistantMessage, 'assistant');
                state.chatHistory.push({ role: 'assistant', content: assistantMessage });
            }
        } else {
            addChatMessage('⚠️ No response received. Please try again.', 'assistant');
        }
    } catch (error) {
        removeTypingIndicator();
        console.error('Chat error:', error);
        const errorMessage = error.message.includes('Failed to fetch')
            ? '⚠️ Connection error. Please check your internet connection.'
            : '⚠️ An error occurred. Please try again.';
        addChatMessage(errorMessage, 'assistant');
    }

    chatEls.send.disabled = false;
    chatEls.input.focus();
}

// ========================
// Chatbot Event Listeners
// ========================
chatEls.toggle.onclick = () => {
    state.isChatOpen = !state.isChatOpen;
    chatEls.container.classList.toggle('open', state.isChatOpen);
    if (state.isChatOpen) chatEls.input.focus();
};

chatEls.send.onclick = handleChatSubmit;

chatEls.input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleChatSubmit();
    }
};

chatEls.input.oninput = () => {
    chatEls.input.style.height = 'auto';
    chatEls.input.style.height = Math.min(chatEls.input.scrollHeight, 100) + 'px';
};