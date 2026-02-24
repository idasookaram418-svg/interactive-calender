#  Medieval Dream Calendar

A fantasy-themed personal calendar and scheduling web app with an AI-powered assistant. Manage your events as **Quests** through a beautiful medieval aesthetic with gold accents, castle backgrounds, and an intelligent Royal Scribe chatbot.

---

##  Features

-  **Full Monthly Calendar** — Navigate months, view and manage quests on any day
-  **Mini Calendar Sidebar** — Quick date navigation and selection
-  **Quest Management** — Add, edit, and delete events with title, date, time, and type
-  **AI Royal Scribe** — Gemini-powered chatbot that creates and reads your schedule via natural language
-  **Dark / Light Mode** — Toggle between two themed backgrounds, saved to localStorage
-  **Responsive Design** — Works on desktop and mobile

---

##  Project Structure

```
medieval-calendar/
├── index.html        ← Main HTML structure
├── README.md         ← You are here
├── css/
│   └── styles.css    ← All styling, themes, and responsive rules
└── js/
    ├── state.js      ← App state, constants, and API key config
    ├── utils.js      ← Pure helper functions (date formatting, calendar grid logic)
    ├── render.js     ← DOM references and all render functions
    ├── modals.js     ← Modal logic, quest CRUD, month/theme event listeners
    └── chatbot.js    ← Gemini AI chatbot logic and event listeners
```

---

##  Getting Started

### 1. Clone or Download

```bash
git clone https://github.com/your-username/medieval-calendar.git
cd medieval-calendar
```

Or simply download the ZIP and extract it.

### 2. Get a Gemini API Key

The AI chatbot requires a free Google Gemini API key.

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Sign in and create a new API key
3. Open `js/state.js` and replace the placeholder:

```js
const GEMINI_API_KEY = "YOUR_API_KEY_HERE";
```

### 3. Open the App

Since this is a pure HTML/CSS/JS project with no build step, just open `index.html` in your browser:

```bash
# Option A: Double-click index.html
# Option B: Use a local server (recommended to avoid CORS issues)
npx serve .
# or
python -m http.server 8000
```

---

##  Quest Types

| Type | Icon | Intended For |
|------|------|--------------|
|  Combat | `swords` | Work, meetings, tasks |
|  Social | `fort` | Parties, gatherings |
|  Adventure | `local_florist` | Travel, outdoor events |
|  Magic | `auto_fix_high` | Creative projects, hobbies |

---

##  Using the Royal Scribe (AI Chatbot)

Click the **chat bubble** in the bottom-right corner to open the Royal Scribe assistant.

**Example commands:**
- `"Create a work schedule for tomorrow 9am to 5pm"`
- `"What quests do I have coming up?"`
- `"Add a team meeting on March 5th at 2pm"`
- `"Plan a full day of events for next Monday"`

When you ask it to create a schedule, it will **automatically add the events to your calendar**.

The chatbot responds with the personality of **Gilbert Bougainvillea** — calm, warm, and thoughtful.

---

##  Configuration

All key settings live in `js/state.js`:

```js
// Your Gemini API key
const GEMINI_API_KEY = "your-key-here";

// Default sample quests (edit or remove these)
state.quests = [ ... ];

// Default theme: 'dark' or 'light'
state.theme = localStorage.getItem('theme') || 'dark';
```

---

##  Built With

- **Vanilla HTML, CSS, JavaScript** — No frameworks or build tools required
- **Google Material Icons** — For quest and UI icons
- **Google Gemini API** (`gemini-2.5-flash`) — Powers the AI chatbot
- **localStorage** — Persists theme preference between sessions

---

##  Themes

| Mode | Background |
|------|-----------|
|  Dark | Dark castle wallpaper with deep navy tones |
|  Light | Bright medieval illustration with warm tones |

---

##  License

This project is open source and free to use for personal and educational purposes.

---

> *"A quest unwritten is a quest forgotten."* — The Royal Scribe