// ========================
// Constants & Config
// ========================
const QUEST_ICONS = {
    combat:    'swords',
    social:    'fort',
    adventure: 'local_florist',
    magic:     'auto_fix_high'
};

//  Gemini API Key
const GEMINI_API_KEY = "";

//  Backend API URL
// If your project folder inside WAMP is "medieval_calendar", this is correct.
// Adjust if your folder name is different.
const API_BASE = '/medieval_calendar/api/quests.php';

// ========================
// Application State
// ========================
const state = {
    currentDate:  new Date(),
    selectedDate: new Date(),
    quests:       [],          // Loaded from DB on init
    theme:        localStorage.getItem('theme') || 'dark',
    editingId:    null,
    chatHistory:  [],
    isChatOpen:   false,
    searchQuery:  ''
};