/* ============================================
   CalorieFlow — Application Logic
   ============================================ */

(function () {
    'use strict';

    // ─── Constants ───────────────────────────────
    const STORAGE_KEYS = {
        ENTRIES: 'calorieflow_entries',
        SETTINGS: 'calorieflow_settings',
    };

    const DEFAULT_SETTINGS = {
        dailyGoal: 2000,
        userName: '',
    };

    const MEAL_EMOJIS = {
        breakfast: '🌅',
        lunch: '☀️',
        dinner: '🌙',
        snack: '🍿',
    };

    // ─── State ───────────────────────────────────
    let currentDate = new Date();
    let selectedMeal = 'breakfast';
    let settings = { ...DEFAULT_SETTINGS };

    // ─── DOM References ──────────────────────────
    const dom = {
        // Date nav
        currentDate: document.getElementById('current-date'),
        currentDateFull: document.getElementById('current-date-full'),
        btnPrevDay: document.getElementById('btn-prev-day'),
        btnNextDay: document.getElementById('btn-next-day'),

        // Stats
        caloriesConsumed: document.getElementById('calories-consumed'),
        caloriesGoal: document.getElementById('calories-goal'),
        statRemaining: document.getElementById('stat-remaining'),
        statMeals: document.getElementById('stat-meals'),
        progressRingFill: document.getElementById('progress-ring-fill'),
        progressRing: document.getElementById('progress-ring'),

        // Form
        foodForm: document.getElementById('food-form'),
        foodName: document.getElementById('food-name'),
        foodCalories: document.getElementById('food-calories'),
        mealBtns: document.querySelectorAll('.meal-btn'),

        // Entries
        foodEntries: document.getElementById('food-entries'),
        emptyState: document.getElementById('empty-state'),
        btnClearAll: document.getElementById('btn-clear-all'),

        // Breakdown
        breakdownBreakfast: document.getElementById('breakdown-breakfast'),
        breakdownLunch: document.getElementById('breakdown-lunch'),
        breakdownDinner: document.getElementById('breakdown-dinner'),
        breakdownSnack: document.getElementById('breakdown-snack'),
        breakdownBreakfastCal: document.getElementById('breakdown-breakfast-cal'),
        breakdownLunchCal: document.getElementById('breakdown-lunch-cal'),
        breakdownDinnerCal: document.getElementById('breakdown-dinner-cal'),
        breakdownSnackCal: document.getElementById('breakdown-snack-cal'),

        // Weekly
        weeklyChart: document.getElementById('weekly-chart'),

        // Settings
        btnSettings: document.getElementById('btn-settings'),
        settingsModal: document.getElementById('settings-modal'),
        btnCloseSettings: document.getElementById('btn-close-settings'),
        btnSaveSettings: document.getElementById('btn-save-settings'),
        settingGoal: document.getElementById('setting-goal'),
        settingName: document.getElementById('setting-name'),

        // Toast
        toastContainer: document.getElementById('toast-container'),
    };

    // ─── SVG Gradient for Progress Ring ──────────
    function injectSVGGradient() {
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        gradient.setAttribute('id', 'ring-gradient');
        gradient.setAttribute('x1', '0%');
        gradient.setAttribute('y1', '0%');
        gradient.setAttribute('x2', '100%');
        gradient.setAttribute('y2', '100%');

        const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop1.setAttribute('offset', '0%');
        stop1.setAttribute('stop-color', '#7c5cfc');

        const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop2.setAttribute('offset', '100%');
        stop2.setAttribute('stop-color', '#5ce0d8');

        gradient.appendChild(stop1);
        gradient.appendChild(stop2);
        defs.appendChild(gradient);
        dom.progressRing.insertBefore(defs, dom.progressRing.firstChild);
    }

    // ─── LocalStorage Helpers ────────────────────
    function loadEntries() {
        try {
            const data = localStorage.getItem(STORAGE_KEYS.ENTRIES);
            return data ? JSON.parse(data) : {};
        } catch {
            return {};
        }
    }

    function saveEntries(entries) {
        localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
    }

    function loadSettings() {
        try {
            const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
            if (data) {
                settings = { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
            }
        } catch {
            settings = { ...DEFAULT_SETTINGS };
        }
    }

    function saveSettings() {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    }

    // ─── Date Helpers ────────────────────────────
    function getDateKey(date) {
        const d = new Date(date);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function isToday(date) {
        const today = new Date();
        return getDateKey(date) === getDateKey(today);
    }

    function isYesterday(date) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        return getDateKey(date) === getDateKey(yesterday);
    }

    function isTomorrow(date) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return getDateKey(date) === getDateKey(tomorrow);
    }

    function formatDateLabel(date) {
        if (isToday(date)) return 'Today';
        if (isYesterday(date)) return 'Yesterday';
        if (isTomorrow(date)) return 'Tomorrow';
        const options = { weekday: 'long' };
        return date.toLocaleDateString('en-US', options);
    }

    function formatDateFull(date) {
        const options = { month: 'long', day: 'numeric', year: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    function formatTime(dateString) {
        const d = new Date(dateString);
        return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    }

    // ─── Get Entries for Date ────────────────────
    function getEntriesForDate(date) {
        const all = loadEntries();
        const key = getDateKey(date);
        return all[key] || [];
    }

    function setEntriesForDate(date, entries) {
        const all = loadEntries();
        const key = getDateKey(date);
        if (entries.length === 0) {
            delete all[key];
        } else {
            all[key] = entries;
        }
        saveEntries(all);
    }

    // ─── Toast Notifications ─────────────────────
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const icons = { success: '✓', error: '✗', info: 'ℹ' };
        toast.innerHTML = `<span>${icons[type] || '✓'}</span><span>${message}</span>`;
        dom.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }

    // ─── Update Date Display ─────────────────────
    function updateDateDisplay() {
        dom.currentDate.textContent = formatDateLabel(currentDate);
        dom.currentDateFull.textContent = formatDateFull(currentDate);

        // Update the section header for log
        const logHeader = dom.foodEntries.closest('.food-log-section').querySelector('.section-header h2');
        logHeader.textContent = isToday(currentDate) ? "Today's Log" : `${formatDateLabel(currentDate)}'s Log`;
    }

    // ─── Update Stats ────────────────────────────
    function updateStats() {
        const entries = getEntriesForDate(currentDate);
        const totalCalories = entries.reduce((sum, e) => sum + e.calories, 0);
        const remaining = Math.max(0, settings.dailyGoal - totalCalories);
        const progress = Math.min(totalCalories / settings.dailyGoal, 1);

        // Animate number
        animateNumber(dom.caloriesConsumed, totalCalories);
        animateNumber(dom.statRemaining, remaining);
        dom.statMeals.textContent = entries.length;
        dom.caloriesGoal.textContent = `of ${settings.dailyGoal.toLocaleString()} kcal`;

        // Progress ring
        const circumference = 2 * Math.PI * 85; // r=85
        const offset = circumference - (progress * circumference);
        dom.progressRingFill.style.strokeDashoffset = offset;

        // Change color if over goal
        if (totalCalories > settings.dailyGoal) {
            dom.progressRingFill.style.stroke = '#f87171';
            dom.progressRingFill.style.filter = 'drop-shadow(0 0 8px rgba(248, 113, 113, 0.4))';
        } else {
            dom.progressRingFill.style.stroke = '';
            dom.progressRingFill.style.filter = '';
        }
    }

    function animateNumber(el, target) {
        const current = parseInt(el.textContent.replace(/,/g, '')) || 0;
        if (current === target) return;

        const duration = 500;
        const startTime = performance.now();

        function step(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
            const value = Math.round(current + (target - current) * eased);
            el.textContent = value.toLocaleString();
            if (progress < 1) requestAnimationFrame(step);
        }

        requestAnimationFrame(step);
    }

    // ─── Render Entries ──────────────────────────
    function renderEntries() {
        const entries = getEntriesForDate(currentDate);
        dom.foodEntries.innerHTML = '';

        if (entries.length === 0) {
            dom.emptyState.classList.remove('hidden');
            dom.btnClearAll.style.display = 'none';
        } else {
            dom.emptyState.classList.add('hidden');
            dom.btnClearAll.style.display = '';
        }

        // Group by meal for ordering
        const mealOrder = ['breakfast', 'lunch', 'dinner', 'snack'];
        const sorted = [...entries].sort((a, b) => {
            const mi = mealOrder.indexOf(a.meal) - mealOrder.indexOf(b.meal);
            if (mi !== 0) return mi;
            return new Date(a.timestamp) - new Date(b.timestamp);
        });

        sorted.forEach((entry) => {
            const el = createEntryElement(entry);
            dom.foodEntries.appendChild(el);
        });
    }

    function createEntryElement(entry) {
        const div = document.createElement('div');
        div.className = 'food-entry';
        div.dataset.id = entry.id;

        div.innerHTML = `
            <div class="entry-meal-indicator ${entry.meal}"></div>
            <div class="entry-info">
                <span class="entry-name">${escapeHtml(entry.name)}</span>
                <span class="entry-meta">${MEAL_EMOJIS[entry.meal]} ${entry.meal} · ${formatTime(entry.timestamp)}</span>
            </div>
            <span class="entry-calories">${entry.calories} kcal</span>
            <button class="entry-delete" aria-label="Delete entry" title="Delete">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
        `;

        div.querySelector('.entry-delete').addEventListener('click', () => deleteEntry(entry.id, div));

        return div;
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ─── Add Entry ───────────────────────────────
    function addEntry(name, calories, meal) {
        const entries = getEntriesForDate(currentDate);
        const entry = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            name: name.trim(),
            calories: parseInt(calories),
            meal,
            timestamp: new Date().toISOString(),
        };
        entries.push(entry);
        setEntriesForDate(currentDate, entries);
        renderEntries();
        updateStats();
        updateBreakdown();
        updateWeeklyChart();
        showToast(`Added ${entry.name} (${entry.calories} kcal)`);
    }

    // ─── Delete Entry ────────────────────────────
    function deleteEntry(id, element) {
        element.classList.add('removing');

        setTimeout(() => {
            let entries = getEntriesForDate(currentDate);
            entries = entries.filter((e) => e.id !== id);
            setEntriesForDate(currentDate, entries);
            renderEntries();
            updateStats();
            updateBreakdown();
            updateWeeklyChart();
            showToast('Entry removed', 'info');
        }, 300);
    }

    // ─── Clear All Entries ───────────────────────
    function clearAllEntries() {
        const entries = getEntriesForDate(currentDate);
        if (entries.length === 0) return;

        if (confirm('Remove all entries for this day?')) {
            setEntriesForDate(currentDate, []);
            renderEntries();
            updateStats();
            updateBreakdown();
            updateWeeklyChart();
            showToast('All entries cleared', 'info');
        }
    }

    // ─── Update Breakdown ────────────────────────
    function updateBreakdown() {
        const entries = getEntriesForDate(currentDate);
        const totals = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
        entries.forEach((e) => {
            totals[e.meal] = (totals[e.meal] || 0) + e.calories;
        });

        const maxCal = Math.max(...Object.values(totals), 1);

        Object.keys(totals).forEach((meal) => {
            const barEl = document.getElementById(`breakdown-${meal}`);
            const calEl = document.getElementById(`breakdown-${meal}-cal`);
            const pct = (totals[meal] / maxCal) * 100;
            barEl.style.width = `${pct}%`;
            calEl.textContent = `${totals[meal]} kcal`;
        });
    }

    // ─── Weekly Chart ────────────────────────────
    function updateWeeklyChart() {
        dom.weeklyChart.innerHTML = '';
        const today = new Date();
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const days = [];

        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const entries = getEntriesForDate(d);
            const total = entries.reduce((sum, e) => sum + e.calories, 0);
            days.push({
                date: d,
                dayName: dayNames[d.getDay()],
                total,
                isToday: i === 0,
            });
        }

        const maxCal = Math.max(...days.map((d) => d.total), settings.dailyGoal, 1);

        days.forEach((day) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'week-bar-wrapper';

            const calLabel = document.createElement('span');
            calLabel.className = 'week-bar-cal';
            calLabel.textContent = day.total > 0 ? day.total.toLocaleString() : '—';

            const container = document.createElement('div');
            container.className = 'week-bar-container';

            const bar = document.createElement('div');
            bar.className = 'week-bar';
            if (day.isToday) bar.classList.add('today');
            if (day.total > settings.dailyGoal) bar.classList.add('over-goal');

            const heightPct = day.total > 0 ? Math.max((day.total / maxCal) * 100, 5) : 3;
            bar.style.height = '0%';

            // Animate bar on load
            requestAnimationFrame(() => {
                setTimeout(() => {
                    bar.style.height = `${heightPct}%`;
                }, 100);
            });

            container.appendChild(bar);

            const dayLabel = document.createElement('span');
            dayLabel.className = `week-bar-day${day.isToday ? ' today-label' : ''}`;
            dayLabel.textContent = day.isToday ? 'Today' : day.dayName;

            wrapper.appendChild(calLabel);
            wrapper.appendChild(container);
            wrapper.appendChild(dayLabel);
            dom.weeklyChart.appendChild(wrapper);
        });
    }

    // ─── Event Listeners ─────────────────────────

    // Date navigation
    dom.btnPrevDay.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() - 1);
        refreshAll();
    });

    dom.btnNextDay.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() + 1);
        refreshAll();
    });

    // Meal selector
    dom.mealBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            dom.mealBtns.forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            selectedMeal = btn.dataset.meal;
        });
    });

    // Food form
    dom.foodForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = dom.foodName.value.trim();
        const calories = dom.foodCalories.value;

        if (!name || !calories || parseInt(calories) <= 0) {
            showToast('Please fill in all fields', 'error');
            return;
        }

        addEntry(name, calories, selectedMeal);

        // Reset form
        dom.foodName.value = '';
        dom.foodCalories.value = '';
        dom.foodName.focus();
    });

    // Clear all
    dom.btnClearAll.addEventListener('click', clearAllEntries);

    // Settings modal
    dom.btnSettings.addEventListener('click', () => {
        dom.settingGoal.value = settings.dailyGoal;
        dom.settingName.value = settings.userName;
        dom.settingsModal.classList.add('active');
        dom.settingsModal.setAttribute('aria-hidden', 'false');
    });

    dom.btnCloseSettings.addEventListener('click', closeSettingsModal);

    dom.settingsModal.addEventListener('click', (e) => {
        if (e.target === dom.settingsModal) closeSettingsModal();
    });

    function closeSettingsModal() {
        dom.settingsModal.classList.remove('active');
        dom.settingsModal.setAttribute('aria-hidden', 'true');
    }

    dom.btnSaveSettings.addEventListener('click', () => {
        const goal = parseInt(dom.settingGoal.value);
        if (!goal || goal < 500 || goal > 10000) {
            showToast('Please enter a valid goal (500–10,000)', 'error');
            return;
        }

        settings.dailyGoal = goal;
        settings.userName = dom.settingName.value.trim();
        saveSettings();
        closeSettingsModal();
        refreshAll();
        showToast('Settings saved!', 'success');
    });

    // Keyboard: Escape to close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && dom.settingsModal.classList.contains('active')) {
            closeSettingsModal();
        }
    });

    // ─── Refresh All ─────────────────────────────
    function refreshAll() {
        updateDateDisplay();
        renderEntries();
        updateStats();
        updateBreakdown();
        updateWeeklyChart();
    }

    // ─── Initialization ──────────────────────────
    function init() {
        loadSettings();
        injectSVGGradient();
        refreshAll();

        // Greeting
        if (settings.userName) {
            showToast(`Welcome back, ${settings.userName}! 👋`, 'info');
        }
    }

    init();
})();
