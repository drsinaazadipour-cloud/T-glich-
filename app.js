/* =========================================
   DR. SINA AZADIPOUR – CORE DASHBOARD LOGIC
   v2 – Weeks 1–12 FIX
   ========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    if (window.azadipourCloudReady) {
        await window.azadipourCloudReady;
    }

    const CONFIG = {
        HOURLY_RATE: 500,
        CURRENCY: 'EUR',
        VALUE_PER_SECOND: 10000000000,
        SECONDS_PER_DAY: 86400,
        STORAGE_WASTED:   'azadipour_wasted',
        STORAGE_TASKS:    'azadipour_tasks',
        STORAGE_SCHEDULE: 'azadipour_schedule_v2',   // NEUER KEY
        STORAGE_CALENDAR: 'azadipour_calendar_events'
    };

    /* =========================================================
       1. Intro Overlay
       ========================================================= */
    const introOverlay = document.getElementById('intro-overlay');
    if (introOverlay) {
        setTimeout(() => {
            introOverlay.style.opacity = '0';
            introOverlay.style.visibility = 'hidden';
            setTimeout(() => introOverlay.remove(), 2000);
        }, 10000);
    }

    /* =========================================================
       2. Real-Time Time Value
       ========================================================= */
    const timeValueEl   = document.getElementById('timeValue');
    const wastedValueEl = document.getElementById('wastedValue');

    function updateTimeValue() {
        if (!timeValueEl || !wastedValueEl) return;
        const now = new Date();
        const secondsPassed    = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
        const secondsRemaining = CONFIG.SECONDS_PER_DAY - secondsPassed;
        const currentValue     = secondsRemaining * CONFIG.VALUE_PER_SECOND;
        const wastedSeconds    = Math.floor(secondsPassed * 0.2);
        const wastedValue      = wastedSeconds * CONFIG.VALUE_PER_SECOND;

        const format = v => new Intl.NumberFormat('de-DE', {
            style: 'currency', currency: 'USD', maximumFractionDigits: 0
        }).format(v);

        timeValueEl.innerText   = format(currentValue);
        wastedValueEl.innerText = format(wastedValue);
    }
    if (timeValueEl) { setInterval(updateTimeValue, 1000); updateTimeValue(); }

    /* =========================================================
       3. Date Helpers
       ========================================================= */
    function localDateStr(d) {
        const y   = d.getFullYear();
        const m   = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function getWeekDates() {
        const today = new Date();
        const dayOfWeek = today.getDay();
        const distanceToSaturday = (dayOfWeek + 1) % 7;
        const lastSaturday = new Date(today);
        lastSaturday.setDate(today.getDate() - distanceToSaturday);
        const dates = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(lastSaturday);
            d.setDate(lastSaturday.getDate() + i);
            dates.push(localDateStr(d));
        }
        return dates;
    }

    /* =========================================================
       4. Schedule Generator
       ========================================================= */
    const generateDaySchedule = (morningTasks, afternoonTasks, includeWork = true) => {
        const routine = [];
        routine.push({ time: "05:30", task: "Aufstehen / Zimmer aufräumen", type: "routine" });
        routine.push({ time: "05:40", task: "Frühstück", type: "routine" });
        routine.push({ time: "05:50", task: "Sport (Morgenroutine)", type: "sport" });
        routine.push({ time: "06:00", task: "Der Wortschatz und Leiter", type: "study" });

        const morningTimes = ["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00"];
        for (let i = 0; i < 7; i++) {
            const taskText = morningTasks[i] || "Fokus Arbeit / Lesen";
            const taskType = /(deutsch|prüfung|buch|lesen|schreiben|sprechen|hören|c1|testdaf|dsh|lektion|wiederholung|grammatik|wortschatz|finale|simulation|film|recherche)/i.test(taskText)
                ? "study" : "focus";
            routine.push({ time: morningTimes[i], task: taskText, type: taskType });
        }

        routine.push({ time: "13:10", task: "Musik (Entspannung)", type: "routine" });
        routine.push({ time: "13:20", task: "Sport (Aktivierung)", type: "sport" });

        const afternoonTimes = ["13:30", "14:00", "15:00", "16:00", "17:00"];
        for (let i = 0; i < 5; i++) {
            const taskText = afternoonTasks[i] || "Freie Zeit / Vertiefung";
            const taskType = /(deutsch|prüfung|buch|lesen|schreiben|sprechen|hören|c1|testdaf|dsh|lektion|wiederholung|grammatik|wortschatz|finale|simulation|film|recherche)/i.test(taskText)
                ? "study" : "focus";
            routine.push({ time: afternoonTimes[i], task: taskText, type: taskType });
        }

        routine.push({ time: "18:00", task: "Abendessen", type: "routine" });
        routine.push({ time: "18:10", task: "Musik", type: "routine" });
        routine.push({ time: "18:20", task: "Sport", type: "sport" });

        if (includeWork) {
            routine.push({ time: "18:30", task: "Arbeit an der Azadipour Company", type: "business" });
        } else {
            routine.push({ time: "18:30", task: "Deutsch Vertiefung / Selbststudium", type: "study" });
        }
        routine.push({ time: "19:50", task: "Tägliche Performance-Analyse & Zeitmanagement", type: "routine" });
        routine.push({ time: "20:00", task: "Deutsch Review (Sprache intensivieren)", type: "study" });
        routine.push({ time: "22:00", task: "Feierabend / Schlafen", type: "routine" });
        return routine;
    };

    /* =========================================================
       5. Week 1 (mit Arbeit)
       ========================================================= */
    const defaultScheduleData = {
        "1": {
            "Samstag":     generateDaySchedule(
                ["Das Buch B2 Lektion 1","Das Buch B2 Lektion 2","Das Buch B2 Lektion 3","Das Buch B2 Lektion 4","Teil Lesen C1","Gemüse und Obst","Pause"],
                ["Musik","Sport","Überblick Buch mit Test R","Deutsch (Schreiben)","Entspannung"], true),
            "Sonntag":     generateDaySchedule(
                ["Das Buch B2 Lektion 5","Das Buch B2 Lektion 6","Das Buch B2 Lektion 7","Das Buch B2 Lektion 8","Teil Hören C1","Gemüse und Obst","Pause"],
                ["Musik","Sport","Überblick Buch mit Test R","Deutsch (Lesen)","Entspannung"], true),
            "Montag":      generateDaySchedule(
                ["Das Buch B2 Lektion 9","Das Buch B2 Lektion 10","Das Buch B2 Lektion 11","Das Buch B2 Lektion 12","Teil Schreiben C1","Gemüse und Obst","Pause"],
                ["Musik","Sport","Überblick Buch mit Test R","Deutsch (Hören)","Entspannung"], true),
            "Dienstag":    generateDaySchedule(
                ["Das Buch B2 Lektion 1","Das Buch B2 Lektion 2","Das Buch B2 Lektion 3","Das Buch B2 Lektion 4","Teil Sprechen C1","Gemüse und Obst","Pause"],
                ["Musik","Sport","Überblick Buch mit Test R","Deutsch (Sprechen)","Entspannung"], true),
            "Mittwoch":    generateDaySchedule(
                ["Das Buch B2 Lektion 5","Das Buch B2 Lektion 6","Das Buch B2 Lektion 7","Das Buch B2 Lektion 8","Teil Sprechen C1","Gemüse und Obst","Pause"],
                ["Musik","Sport","Überblick Buch mit Test R","Deutsch (Grammatik)","Entspannung"], true),
            "Donnerstag":  generateDaySchedule(
                ["Das Buch B2 Lektion 9","Das Buch B2 Lektion 10","Das Buch B2 Lektion 11","Das Buch B2 Lektion 12","Teil Schreiben C1","Gemüse und Obst","Pause"],
                ["Musik","Sport","Überblick Buch mit Test R","Deutsch (Wortschatz)","Entspannung"], true),
            "Freitag":     generateDaySchedule(
                ["Deutscher Film (C1 Vorbereitung)","Deutscher Film","Deutscher Film","Forschen über Studienkollege","Gemüse und Obst","Überblick Buch mit Test R","Pause"],
                ["Sport","Deutscher Film","Deutsch Review","Wochenplanung","Entspannung"], true)
        }
    };

    /* =========================================================
       5b. Helpers Wochen 2–12
       ========================================================= */
    const W = (level, lessons, skill) => generateDaySchedule(
        [
            `${level} Lektion ${lessons[0]}`,
            `${level} Lektion ${lessons[1]}`,
            `${level} Lektion ${lessons[2]}`,
            `${level} Lektion ${lessons[3]}`,
            `Teil ${skill}`,
            "Gemüse und Obst",
            "Pause"
        ],
        [
            "Musik",
            "Sport",
            `Überblick ${level} mit Test R`,
            `Deutsch (${skill})`,
            "Entspannung"
        ],
        false
    );

    const FILM_DAY = (topic) => generateDaySchedule(
        [
            `Deutscher Film (${topic})`,
            "Deutscher Film",
            "Deutscher Film",
            `Recherche ${topic}`,
            "Gemüse und Obst",
            "Überblick Buch mit Test R",
            "Pause"
        ],
        [
            "Sport",
            "Deutscher Film",
            "Deutsch Review",
            "Wochenplanung",
            "Entspannung"
        ],
        false
    );

    /* =========================================================
       5c. Weeks 2–12 explizit zuweisen (kein Object.assign!)
       ========================================================= */
    defaultScheduleData["2"] = {
        "Samstag":    W("C1 Buch", [1,2,3,4], "Lesen"),
        "Sonntag":    W("C1 Buch", [5,6,7,8], "Hören"),
        "Montag":     W("C1 Buch", [9,10,11,12], "Schreiben"),
        "Dienstag":   W("C1 Buch", [1,2,3,4], "Sprechen"),
        "Mittwoch":   W("C1 Buch", [5,6,7,8], "Grammatik"),
        "Donnerstag": W("C1 Buch", [9,10,11,12], "Wortschatz"),
        "Freitag":    FILM_DAY("C1 Vorbereitung")
    };
    defaultScheduleData["3"] = {
        "Samstag":    W("C1 Wiederholung", [1,2,3,4], "Lesen"),
        "Sonntag":    W("C1 Wiederholung", [5,6,7,8], "Hören"),
        "Montag":     W("C1 Wiederholung", [9,10,11,12], "Schreiben"),
        "Dienstag":   W("C1 Wiederholung", [1,2,3,4], "Sprechen"),
        "Mittwoch":   W("C1 Wiederholung", [5,6,7,8], "Grammatik"),
        "Donnerstag": W("C1 Wiederholung", [9,10,11,12], "Wortschatz"),
        "Freitag":    FILM_DAY("C1 Vertiefung")
    };
    defaultScheduleData["4"] = {
        "Samstag":    W("TestDaF", [1,2,3,4], "Leseverstehen"),
        "Sonntag":    W("TestDaF", [5,6,7,8], "Hörverstehen"),
        "Montag":     W("TestDaF", [9,10,11,12], "Schriftlicher Ausdruck"),
        "Dienstag":   W("TestDaF", [1,2,3,4], "Mündlicher Ausdruck"),
        "Mittwoch":   W("TestDaF", [5,6,7,8], "Wortschatz"),
        "Donnerstag": W("TestDaF", [9,10,11,12], "Grammatik"),
        "Freitag":    FILM_DAY("TestDaF Vorbereitung")
    };
    defaultScheduleData["5"] = {
        "Samstag":    W("TestDaF Intensiv", [1,2,3,4], "Leseverstehen"),
        "Sonntag":    W("TestDaF Intensiv", [5,6,7,8], "Hörverstehen"),
        "Montag":     W("TestDaF Intensiv", [9,10,11,12], "Schriftlicher Ausdruck"),
        "Dienstag":   W("TestDaF Intensiv", [1,2,3,4], "Mündlicher Ausdruck"),
        "Mittwoch":   W("TestDaF Intensiv", [5,6,7,8], "Wortschatz"),
        "Donnerstag": W("TestDaF Intensiv", [9,10,11,12], "Grammatik"),
        "Freitag":    FILM_DAY("TestDaF Simulation")
    };
    defaultScheduleData["6"] = {
        "Samstag":    W("DSH", [1,2,3,4], "Leseverstehen"),
        "Sonntag":    W("DSH", [5,6,7,8], "Hörverstehen"),
        "Montag":     W("DSH", [9,10,11,12], "Textproduktion"),
        "Dienstag":   W("DSH", [1,2,3,4], "Mündliche Prüfung"),
        "Mittwoch":   W("DSH", [5,6,7,8], "Grammatik"),
        "Donnerstag": W("DSH", [9,10,11,12], "Wortschatz"),
        "Freitag":    FILM_DAY("DSH Vorbereitung")
    };
    defaultScheduleData["7"] = {
        "Samstag":    W("DSH Simulation", [1,2,3,4], "Leseverstehen"),
        "Sonntag":    W("DSH Simulation", [5,6,7,8], "Hörverstehen"),
        "Montag":     W("DSH Simulation", [9,10,11,12], "Textproduktion"),
        "Dienstag":   W("DSH Simulation", [1,2,3,4], "Mündliche Prüfung"),
        "Mittwoch":   W("DSH Simulation", [5,6,7,8], "Grammatik"),
        "Donnerstag": W("DSH Simulation", [9,10,11,12], "Wortschatz"),
        "Freitag":    FILM_DAY("DSH Realprüfung")
    };
    defaultScheduleData["8"] = {
        "Samstag":    W("TestDaF Simulation 1", [1,2,3,4], "Leseverstehen"),
        "Sonntag":    W("TestDaF Simulation 1", [5,6,7,8], "Hörverstehen"),
        "Montag":     W("TestDaF Simulation 1", [9,10,11,12], "Schriftlicher Ausdruck"),
        "Dienstag":   W("TestDaF Simulation 1", [1,2,3,4], "Mündlicher Ausdruck"),
        "Mittwoch":   W("TestDaF Simulation 1", [5,6,7,8], "Wortschatz"),
        "Donnerstag": W("TestDaF Simulation 1", [9,10,11,12], "Grammatik"),
        "Freitag":    FILM_DAY("TestDaF Simulation 1")
    };
    defaultScheduleData["9"] = {
        "Samstag":    W("TestDaF Simulation 2", [1,2,3,4], "Leseverstehen"),
        "Sonntag":    W("TestDaF Simulation 2", [5,6,7,8], "Hörverstehen"),
        "Montag":     W("TestDaF Simulation 2", [9,10,11,12], "Schriftlicher Ausdruck"),
        "Dienstag":   W("TestDaF Simulation 2", [1,2,3,4], "Mündlicher Ausdruck"),
        "Mittwoch":   W("TestDaF Simulation 2", [5,6,7,8], "Wortschatz"),
        "Donnerstag": W("TestDaF Simulation 2", [9,10,11,12], "Grammatik"),
        "Freitag":    FILM_DAY("TestDaF Simulation 2")
    };
    defaultScheduleData["10"] = {
        "Samstag":    W("Grammatik intensiv", [1,2,3,4], "Konjunktiv"),
        "Sonntag":    W("Grammatik intensiv", [5,6,7,8], "Passiv"),
        "Montag":     W("Grammatik intensiv", [9,10,11,12], "Satzbau"),
        "Dienstag":   W("Grammatik intensiv", [1,2,3,4], "Präpositionen"),
        "Mittwoch":   W("Grammatik intensiv", [5,6,7,8], "Adjektive"),
        "Donnerstag": W("Grammatik intensiv", [9,10,11,12], "Zeiten"),
        "Freitag":    FILM_DAY("Grammatik Review")
    };
    defaultScheduleData["11"] = {
        "Samstag":    W("Wortschatz + Idiome", [1,2,3,4], "Redewendungen"),
        "Sonntag":    W("Wortschatz + Idiome", [5,6,7,8], "Fachsprache"),
        "Montag":     W("Wortschatz + Idiome", [9,10,11,12], "Synonyme"),
        "Dienstag":   W("Wortschatz + Idiome", [1,2,3,4], "Kollokationen"),
        "Mittwoch":   W("Wortschatz + Idiome", [5,6,7,8], "Wortfamilien"),
        "Donnerstag": W("Wortschatz + Idiome", [9,10,11,12], "Fachvokabular"),
        "Freitag":    FILM_DAY("Wortschatz Review")
    };
    defaultScheduleData["12"] = {
        "Samstag":    W("Finale Prüfung", [1,2,3,4], "Leseverstehen"),
        "Sonntag":    W("Finale Prüfung", [5,6,7,8], "Hörverstehen"),
        "Montag":     W("Finale Prüfung", [9,10,11,12], "Schriftlicher Ausdruck"),
        "Dienstag":   W("Finale Prüfung", [1,2,3,4], "Mündlicher Ausdruck"),
        "Mittwoch":   W("Finale Prüfung", [5,6,7,8], "Wortschatz"),
        "Donnerstag": W("Finale Prüfung", [9,10,11,12], "Grammatik"),
        "Freitag":    FILM_DAY("Finale Prüfungsvorbereitung")
    };

    console.log('[App] defaultScheduleData weeks:', Object.keys(defaultScheduleData));

    /* =========================================================
       6. Charts
       ========================================================= */
    let charts = {};
    const chartConfigBase = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { labels: { color: '#fff', font: { family: 'Montserrat' } } },
            tooltip: { backgroundColor: 'rgba(0,0,0,0.8)', titleColor: '#d4af37', bodyColor: '#fff', borderColor: '#d4af37', borderWidth: 1 }
        },
        scales: {
            y: { ticks: { color: '#888' }, grid: { color: 'rgba(255,255,255,0.05)' } },
            x: { ticks: { color: '#888' }, grid: { color: 'rgba(255,255,255,0.05)' } }
        }
    };

    function initCharts() {
        if (typeof Chart === 'undefined') {
            console.warn('[App] Chart.js nicht geladen – Charts werden übersprungen.');
            return;
        }
        const dailyCanvas   = document.getElementById('dailyChart');
        const weeklyCanvas  = document.getElementById('weeklyChart');
        const monthlyCanvas = document.getElementById('monthlyChart');
        const yearlyCanvas  = document.getElementById('yearlyChart');

        if (dailyCanvas) {
            charts.daily = new Chart(dailyCanvas.getContext('2d'), {
                type: 'bar',
                data: { labels: ['Samstag','Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag'], datasets: [] },
                options: { ...chartConfigBase, scales: {
                    ...chartConfigBase.scales,
                    y: { ...chartConfigBase.scales.y, beginAtZero: true, stacked: true },
                    x: { ...chartConfigBase.scales.x, stacked: true }
                }}
            });
        }
        if (weeklyCanvas) {
            const ctx = weeklyCanvas.getContext('2d');
            const gradient = ctx.createLinearGradient(0, 0, 0, 400);
            gradient.addColorStop(0, 'rgba(212, 175, 55, 0.5)');
            gradient.addColorStop(1, 'rgba(212, 175, 55, 0.0)');
            charts.weekly = new Chart(ctx, {
                type: 'line',
                data: { labels: ['W1','W2','W3','W4','W5','W6','W7','W8','W9','W10','W11','W12'],
                        datasets: [{ label: 'Produktivität (%)', data: Array(12).fill(0), borderColor: '#d4af37',
                                     backgroundColor: gradient, borderWidth: 3, pointBackgroundColor: '#000',
                                     pointBorderColor: '#d4af37', pointBorderWidth: 2, pointRadius: 5, fill: true, tension: 0.4 }] },
                options: { ...chartConfigBase, scales: { ...chartConfigBase.scales, y: { ...chartConfigBase.scales.y, min: 0, max: 100 } } }
            });
        }
        if (monthlyCanvas) {
            charts.monthly = new Chart(monthlyCanvas.getContext('2d'), {
                type: 'doughnut',
                data: { labels: ['Study','Business','Sport','Routine'],
                        datasets: [{ data: [0,0,0,0], backgroundColor: ['#d4af37','#ffffff','#888888','#333333'], borderWidth: 0, hoverOffset: 10 }] },
                options: { responsive: true, maintainAspectRatio: false,
                           plugins: { legend: { position: 'bottom', labels: { color: '#fff', padding: 20 } } }, cutout: '75%' }
            });
        }
        if (yearlyCanvas) {
            charts.yearly = new Chart(yearlyCanvas.getContext('2d'), {
                type: 'bar',
                data: { labels: ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'],
                        datasets: [{ label: 'Monatliche Erfolge', data: Array(12).fill(0),
                                     backgroundColor: 'rgba(212, 175, 55, 0.8)', borderRadius: 4 }] },
                options: chartConfigBase
            });
        }
    }
    initCharts();

    /* =========================================================
       7. Master Sync – DEFENSIVE getSchedule
       ========================================================= */
    function isValidWeek(weekObj) {
        if (!weekObj || typeof weekObj !== 'object') return false;
        // Mindestens 1 Tag mit Aufgaben-Array
        return Object.values(weekObj).some(day => Array.isArray(day) && day.length > 0);
    }

    function getSchedule() {
        // Basis: alle 12 Wochen aus den Defaults
        const merged = JSON.parse(JSON.stringify(defaultScheduleData));

        // Neuen Key probieren, dann alten Key als Fallback
        let saved = localStorage.getItem(CONFIG.STORAGE_SCHEDULE);      // v2
        if (!saved) saved = localStorage.getItem('azadipour_schedule'); // alter Key

        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                Object.keys(parsed).forEach(weekKey => {
                    const savedWeek = parsed[weekKey];
                    if (isValidWeek(savedWeek)) {
                        merged[weekKey] = savedWeek;
                        console.log('[Schedule] Woche', weekKey, 'aus localStorage geladen');
                    } else {
                        console.log('[Schedule] Woche', weekKey, 'in localStorage ungültig → Default verwendet');
                    }
                });
            } catch (e) {
                console.warn('[Schedule] Gespeicherte Daten beschädigt → Defaults verwendet:', e);
            }
        } else {
            console.log('[Schedule] Kein localStorage-Eintrag → alle 12 Wochen aus Defaults');
        }

        return merged;
    }

    function updateAllSystems() {
        const scheduleData = getSchedule();
        const savedTasks   = JSON.parse(localStorage.getItem(CONFIG.STORAGE_TASKS) || '{}');

        let weeklyProd  = Array(12).fill(0).map(() => ({ completed: 0, total: 0 }));
        let monthlyData = { study: 0, business: 0, sport: 0, routine: 0 };
        let yearlyData  = Array(12).fill(0);

        Object.keys(scheduleData).forEach((weekKey, weekIndex) => {
            const week = scheduleData[weekKey];
            Object.keys(week).forEach(day => {
                week[day].forEach((task, idx) => {
                    const taskId = `w${weekKey}-${day}-${idx}`;
                    const state  = savedTasks[taskId];
                    weeklyProd[weekIndex].total++;
                    if (state === 1 || state === true) {
                        weeklyProd[weekIndex].completed++;
                        const monthIndex = Math.floor(weekIndex / 4.33);
                        if (monthIndex < 12) yearlyData[monthIndex]++;
                        if (task.type === 'study') monthlyData.study++;
                        else if (task.type === 'business') monthlyData.business++;
                        else if (task.type === 'sport') monthlyData.sport++;
                        else monthlyData.routine++;
                    }
                });
            });
        });

        if (charts.daily) {
            const currentWeekData = scheduleData["1"] || scheduleData[Object.keys(scheduleData)[0]];
            const days = ['Samstag','Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag'];
            const dailyDone = Array(7).fill(0), dailyFailed = Array(7).fill(0), dailyPending = Array(7).fill(0);
            days.forEach((day, dayIdx) => {
                if (currentWeekData && currentWeekData[day]) {
                    currentWeekData[day].forEach((_, idx) => {
                        const taskId = `w1-${day}-${idx}`;
                        const state = savedTasks[taskId];
                        if (state === 1 || state === true) dailyDone[dayIdx]++;
                        else if (state === 2) dailyFailed[dayIdx]++;
                        else dailyPending[dayIdx]++;
                    });
                }
            });
            charts.daily.data.datasets = [
                { label: 'Erledigt',        data: dailyDone,    backgroundColor: '#00ff00', borderRadius: 4 },
                { label: 'Nicht erledigt',  data: dailyFailed,  backgroundColor: '#ff4444', borderRadius: 4 },
                { label: 'Ausstehend',      data: dailyPending, backgroundColor: '#333333', borderRadius: 4 }
            ];
            charts.daily.update();
        }
        if (charts.weekly) {
            charts.weekly.data.datasets[0].data = weeklyProd.map(w => w.total === 0 ? 0 : Math.round((w.completed / w.total) * 100));
            charts.weekly.update();
        }
        if (charts.monthly) {
            charts.monthly.data.datasets[0].data = [monthlyData.study, monthlyData.business, monthlyData.sport, monthlyData.routine];
            charts.monthly.update();
        }
        if (charts.yearly) {
            charts.yearly.data.datasets[0].data = yearlyData;
            charts.yearly.update();
        }
        if (typeof updateCalendarProgress === 'function') updateCalendarProgress();
    }

    /* =========================================================
       8. Schedule Rendering – mit try/catch
       ========================================================= */
    let currentWeek = "1";

    function renderSchedule(week) {
        console.log('[Render] Woche wird gerendert:', week);
        const container = document.getElementById('scheduleContainer');
        if (!container) {
            console.error('[Render] #scheduleContainer nicht gefunden!');
            return;
        }

        try {
            container.innerHTML = '';
            const schedule = getSchedule();
            console.log('[Render] Verfügbare Wochen:', Object.keys(schedule));
            const weekData = schedule[week];
            if (!weekData) {
                console.warn('[Render] Keine Daten für Woche', week);
                container.innerHTML = `<p style="text-align:center;width:100%;grid-column:1/-1;color:#888;">Keine Daten für Woche ${week} verfügbar.</p>`;
                return;
            }

            const savedTasks = JSON.parse(localStorage.getItem(CONFIG.STORAGE_TASKS) || '{}');
            const fragment = document.createDocumentFragment();
            const weekDates = getWeekDates();
            const dayDateMap = {
                "Samstag": weekDates[0], "Sonntag": weekDates[1], "Montag": weekDates[2],
                "Dienstag": weekDates[3], "Mittwoch": weekDates[4], "Donnerstag": weekDates[5], "Freitag": weekDates[6]
            };

            for (const [day, tasks] of Object.entries(weekData)) {
                if (!Array.isArray(tasks)) {
                    console.warn('[Render] Tag', day, 'hat kein Array – übersprungen');
                    continue;
                }
                const dayCard = document.createElement('div');
                dayCard.className = 'day-card';
                let tasksHTML = '';
                tasks.forEach((t, index) => {
                    const taskId = `w${week}-${day}-${index}`;
                    let state = 0;
                    if (savedTasks[taskId] === true) state = 1;
                    else if (savedTasks[taskId] === 1 || savedTasks[taskId] === 2) state = savedTasks[taskId];
                    tasksHTML += `
                        <div class="task-item">
                            <div class="task-checkbox" data-id="${taskId}" data-date="${dayDateMap[day]}" data-type="${t.type || 'focus'}" data-state="${state}" onclick="toggleTaskState('${week}', '${day}', ${index}, this)"></div>
                            <div class="task-content">
                                <span class="task-time" onclick="editTime('${week}', '${day}', ${index})" style="cursor:pointer;border-bottom:1px dotted #888;">${t.time}</span>
                                <span class="task-name" id="name-${taskId}" onclick="editTask('${week}', '${day}', ${index})" style="cursor:pointer;">${t.task}</span>
                            </div>
                            <button class="edit-btn" onclick="editTask('${week}', '${day}', ${index})" aria-label="Aufgabe bearbeiten">✎</button>
                        </div>`;
                });
                dayCard.innerHTML = `
                    <h3>${day}<span style="font-size:0.8rem;color:#888;display:block;margin-top:5px;">${dayDateMap[day]}</span></h3>
                    ${tasksHTML}`;
                fragment.appendChild(dayCard);
            }
            container.appendChild(fragment);
            updateAllSystems();
        } catch (err) {
            console.error('[Render] Fehler beim Rendern:', err);
            container.innerHTML = `<p style="text-align:center;width:100%;grid-column:1/-1;color:#ff4444;padding:20px;">Fehler beim Laden der Woche ${week}: ${err.message}</p>`;
        }
    }

    window.toggleTaskState = function (week, day, index, element) {
        const currentState = parseInt(element.getAttribute('data-state'));
        const newState = (currentState + 1) % 3;
        element.setAttribute('data-state', newState);
        const taskId = `w${week}-${day}-${index}`;
        const saved = JSON.parse(localStorage.getItem(CONFIG.STORAGE_TASKS) || '{}');
        saved[taskId] = newState;
        localStorage.setItem(CONFIG.STORAGE_TASKS, JSON.stringify(saved));
        updateAllSystems();
    };

    window.editTask = function (week, day, index) {
        const schedule = getSchedule();
        const currentTask = schedule[week][day][index].task;
        const newText = prompt(`Aufgabe bearbeiten (${day} - Woche ${week}):`, currentTask);
        if (newText !== null && newText.trim() !== "") {
            schedule[week][day][index].task = newText;
            localStorage.setItem(CONFIG.STORAGE_SCHEDULE, JSON.stringify(schedule));
            renderSchedule(week);
        }
    };

    window.editTime = function (week, day, index) {
        const schedule = getSchedule();
        const currentTime = schedule[week][day][index].time;
        const newTime = prompt(`Zeit bearbeiten (${day} - Woche ${week}):`, currentTime);
        if (newTime !== null && newTime.trim() !== "") {
            schedule[week][day][index].time = newTime;
            localStorage.setItem(CONFIG.STORAGE_SCHEDULE, JSON.stringify(schedule));
            renderSchedule(week);
        }
    };

    if (document.getElementById('scheduleContainer')) {
        console.log('[App] scheduleContainer gefunden – initialisiere Wochenplan');
        renderSchedule(currentWeek);
        document.querySelectorAll('.week-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                document.querySelectorAll('.week-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                currentWeek = e.target.getAttribute('data-week');
                console.log('[App] Wochen-Button geklickt:', currentWeek);
                renderSchedule(currentWeek);
            });
        });
    }

    /* =========================================================
       9. Calendar
       ========================================================= */
    const calendarEl = document.getElementById('calendar');
    let calendarInstance = null;

    const getDefaultEvents = () => [
        { id: 'whx-2026',    title: 'WHX Dubai 2026',      start: '2026-02-09', end: '2026-02-13', color: '#d4af37', extendedProps: { type: 'static' } },
        { id: 'whx-2027',    title: 'WHX Dubai 2027',      start: '2027-01-25', end: '2027-01-29', color: '#d4af37', extendedProps: { type: 'static' } },
        { id: 'charite-sose',title: 'Charité: Frist SoSe', start: '2026-01-15', color: '#d4af37', extendedProps: { type: 'static' } },
        { id: 'charite-wise',title: 'Charité: Frist WiSe', start: '2026-07-15', color: '#d4af37', extendedProps: { type: 'static' } }
    ];

    function getCustomEvents() {
        const saved = localStorage.getItem(CONFIG.STORAGE_CALENDAR);
        return saved ? JSON.parse(saved) : [];
    }

    function updateCalendarProgress() {
        const scheduleData = getSchedule();
        const savedTasks = JSON.parse(localStorage.getItem(CONFIG.STORAGE_TASKS) || '{}');
        const weekDates  = getWeekDates();
        const todayStr   = localDateStr(new Date());
        const dayDateMap = {
            "Samstag": weekDates[0], "Sonntag": weekDates[1], "Montag": weekDates[2],
            "Dienstag": weekDates[3], "Mittwoch": weekDates[4], "Donnerstag": weekDates[5], "Freitag": weekDates[6]
        };
        let todayTotal = 0, todayCompleted = 0;
        const studyData = {};

        Object.keys(scheduleData).forEach(weekKey => {
            const week = scheduleData[weekKey];
            Object.keys(week).forEach(day => {
                const dateStr = dayDateMap[day];
                if (!dateStr) return;
                if (!studyData[dateStr]) studyData[dateStr] = { total: 0, completed: 0 };
                week[day].forEach((task, idx) => {
                    if (task.type === 'study') {
                        studyData[dateStr].total++;
                        const taskId = `w${weekKey}-${day}-${idx}`;
                        const state  = savedTasks[taskId];
                        if (state === 1 || state === true) {
                            studyData[dateStr].completed++;
                            if (dateStr === todayStr) todayCompleted++;
                        }
                        if (dateStr === todayStr) todayTotal++;
                    }
                });
            });
        });

        const ring = document.getElementById('todayProgressRing');
        const text = document.getElementById('todayProgressText');
        if (ring && text) {
            const pct = todayTotal === 0 ? 0 : Math.round((todayCompleted / todayTotal) * 100);
            text.innerText = `${pct}%`;
            const circumference = 2 * Math.PI * 90;
            ring.style.strokeDashoffset = circumference - (pct / 100) * circumference;
        }

        if (calendarInstance) {
            calendarInstance.getEvents().forEach(ev => {
                if (ev.extendedProps && ev.extendedProps.type === 'progress') ev.remove();
            });
            Object.keys(studyData).forEach(date => {
                const data = studyData[date];
                if (data.total === 0) return;
                const pct = (data.completed / data.total) * 100;
                if (pct > 0) {
                    calendarInstance.addEvent({
                        id: `progress-${date}`, start: date, title: `${Math.round(pct)}% gelernt`, display: 'background',
                        color: pct === 100 ? 'rgba(212, 175, 55, 0.15)' : 'rgba(212, 175, 55, 0.05)',
                        extendedProps: { type: 'progress' }
                    });
                }
            });
        }
    }

    if (calendarEl && typeof FullCalendar !== 'undefined') {
        calendarInstance = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth', locale: 'de',
            headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek' },
            buttonText: { today: 'Heute', month: 'Monat', week: 'Woche' },
            height: 'auto', aspectRatio: 1.5, editable: false, selectable: true,
            events: [...getDefaultEvents(), ...getCustomEvents()],
            dateClick: info => openModal(info.dateStr),
            eventClick: info => { if (info.event.id.startsWith('custom-')) openModal(null, info.event); },
            eventDidMount: info => {
                if (info.event.extendedProps.type !== 'progress') {
                    info.el.style.backgroundColor = 'rgba(15, 15, 15, 0.9)';
                    info.el.style.color = info.event.extendedProps.type === 'static' ? '#d4af37' : '#ffffff';
                    info.el.style.border = info.event.extendedProps.type === 'static' ? '1px solid #d4af37' : '1px solid rgba(255,255,255,0.3)';
                    info.el.style.fontWeight = '600'; info.el.style.fontSize = '0.75rem';
                    info.el.style.borderRadius = '8px'; info.el.style.backdropFilter = 'blur(5px)';
                }
            }
        });
        calendarInstance.render();
        setTimeout(updateCalendarProgress, 500);
    }

    /* =========================================================
       9b. Modal
       ========================================================= */
    const modal         = document.getElementById('eventModal');
    const closeModalBtn = document.querySelector('.close-modal');
    const eventForm     = document.getElementById('eventForm');

    function openModal(dateStr, event) {
        if (!modal) return;
        modal.style.display = 'flex';
        if (event) {
            document.getElementById('modalTitle').innerText = 'Ereignis bearbeiten';
            document.getElementById('eventId').value = event.id;
            document.getElementById('eventTitle').value = event.title;
            document.getElementById('eventDate').value = event.startStr;
            document.getElementById('eventCategory').value = (event.extendedProps && event.extendedProps.category) || 'personal';
        } else {
            document.getElementById('modalTitle').innerText = 'Neues Ereignis';
            document.getElementById('eventId').value = '';
            document.getElementById('eventTitle').value = '';
            document.getElementById('eventDate').value = dateStr || '';
            document.getElementById('eventCategory').value = 'personal';
        }
    }

    if (closeModalBtn) closeModalBtn.addEventListener('click', () => { modal.style.display = 'none'; });
    window.addEventListener('click', e => { if (e.target === modal) modal.style.display = 'none'; });

    if (eventForm) {
        eventForm.addEventListener('submit', e => {
            e.preventDefault();
            const id       = document.getElementById('eventId').value;
            const title    = document.getElementById('eventTitle').value;
            const date     = document.getElementById('eventDate').value;
            const category = document.getElementById('eventCategory').value;
            const customEvents = getCustomEvents();
            const colorMap = { whx: '#d4af37', charite: '#d4af37', business: '#ffffff', personal: '#ffffff' };
            if (id) {
                const idx = customEvents.findIndex(ev => ev.id === id);
                if (idx > -1) customEvents[idx] = { ...customEvents[idx], title, start: date, color: colorMap[category], category };
            } else {
                customEvents.push({ id: 'custom-' + Date.now(), title, start: date, color: colorMap[category], category, allDay: true });
            }
            localStorage.setItem(CONFIG.STORAGE_CALENDAR, JSON.stringify(customEvents));
            modal.style.display = 'none';
            if (calendarInstance) {
                calendarInstance.removeAllEvents();
                calendarInstance.addEventSource([...getDefaultEvents(), ...customEvents]);
                setTimeout(updateCalendarProgress, 100);
            }
        });
    }

    if (document.getElementById('dailyChart')) {
        setTimeout(updateAllSystems, 500);
    }

    /* =========================================================
       10. Wasted Time
       ========================================================= */
    function loadWastedEntries() {
        try {
            const raw = localStorage.getItem(CONFIG.STORAGE_WASTED);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (err) {
            console.error('[Wasted] load failed:', err);
            return [];
        }
    }

    function saveWastedEntries(entries) {
        try {
            localStorage.setItem(CONFIG.STORAGE_WASTED, JSON.stringify(entries));
        } catch (err) {
            console.error('[Wasted] save failed:', err);
        }
    }

    function minutesBetween(startStr, endStr) {
        if (!startStr || !endStr) return 0;
        const parts1 = startStr.split(':').map(Number);
        const parts2 = endStr.split(':').map(Number);
        if (parts1.length < 2 || parts2.length < 2) return 0;
        const sh = parts1[0], sm = parts1[1];
        const eh = parts2[0], em = parts2[1];
        if ([sh, sm, eh, em].some(Number.isNaN)) return 0;
        let start = sh * 60 + sm;
        let end   = eh * 60 + em;
        if (end <= start) end += 24 * 60;
        return end - start;
    }

    function formatMoney(amount) {
        return new Intl.NumberFormat('de-DE', {
            style: 'currency', currency: CONFIG.CURRENCY, maximumFractionDigits: 0
        }).format(amount);
    }

    function formatDuration(minutes) {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        return `${h} h ${m} min`;
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    function renderWastedDebt(entries) {
        const el = document.getElementById('debtValue');
        if (!el) return;
        const totalMinutes = entries.reduce((s, e) => s + (e.minutes || 0), 0);
        const debt = (totalMinutes / 60) * CONFIG.HOURLY_RATE;
        el.textContent = formatMoney(debt);
        el.classList.toggle('danger', debt > 0);
    }

    function renderWastedList(entries) {
        const list = document.getElementById('wastedList');
        if (!list) return;
        list.innerHTML = '';

        if (entries.length === 0) {
            const li = document.createElement('li');
            li.className = 'empty-state';
            li.textContent = 'Noch keine Einträge – Disziplin halten.';
            list.appendChild(li);
            return;
        }

        [...entries].sort((a, b) => b.createdAt - a.createdAt).forEach(entry => {
            const cost = (entry.minutes / 60) * CONFIG.HOURLY_RATE;
            const li = document.createElement('li');
            li.className = 'log-item' + (entry.compensated ? ' compensated' : '');
            li.innerHTML = `
                <div class="log-header">
                    <span>${escapeHtml(entry.start)} – ${escapeHtml(entry.end)} · ${formatDuration(entry.minutes)}</span>
                    <span class="log-cost">${formatMoney(cost)}</span>
                </div>
                <p><strong>Ursache:</strong> ${escapeHtml(entry.reason)}</p>
                <p><strong>Lösung:</strong> ${escapeHtml(entry.solution)}</p>
                ${entry.compensated
                    ? '<span class="compensated-text">✓ Ausgeglichen</span>'
                    : `<button class="compensate-btn" data-id="${entry.id}">Als ausgeglichen markieren</button>`}
            `;
            list.appendChild(li);
        });

        list.querySelectorAll('.compensate-btn').forEach(btn => {
            btn.addEventListener('click', () => compensateWasted(btn.dataset.id));
        });
    }

    function renderWasted() {
        const entries = loadWastedEntries();
        renderWastedDebt(entries);
        renderWastedList(entries);
    }

    function compensateWasted(id) {
        const entries = loadWastedEntries();
        const e = entries.find(x => x.id === id);
        if (e) {
            e.compensated = true;
            saveWastedEntries(entries);
            renderWasted();
        }
    }

    function bindWastedForm() {
        const form = document.getElementById('wastedForm');
        if (!form) return;

        form.addEventListener('submit', ev => {
            ev.preventDefault();
            const start    = document.getElementById('wastedStart').value;
            const end      = document.getElementById('wastedEnd').value;
            const reason   = document.getElementById('wastedReason').value.trim();
            const solution = document.getElementById('wastedSolution').value.trim();

            if (!start || !end || !reason || !solution) {
                alert('Bitte alle Felder ausfüllen.');
                return;
            }

            const minutes = minutesBetween(start, end);
            if (minutes <= 0) {
                alert('Ungültige Zeitangabe.');
                return;
            }

            const entries = loadWastedEntries();
            entries.push({
                id: 'w-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
                start, end, reason, solution, minutes,
                compensated: false,
                createdAt: Date.now()
            });

            saveWastedEntries(entries);
            form.reset();
            renderWasted();
        });
    }

    if (document.getElementById('wastedForm')) {
        bindWastedForm();
        renderWasted();
    }

});
