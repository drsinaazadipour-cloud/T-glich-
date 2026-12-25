
/* ==========================================================
   AZADIPOUR PERSONAL MANAGEMENT
   SUPABASE CLOUD SYNC ENGINE
   VERSION 3.0
   ========================================================== */

(() => {
    "use strict";

    /* --------------------------------------------------------
       1. CONFIGURATION
       -------------------------------------------------------- */

    const TABLE = "user_app_state";

    const SYNC_KEYS = [
        "azadipour_tasks",
        "azadipour_schedule_v2",
        "azadipour_schedule",
        "azadipour_wasted",
        "azadipour_calendar_events",
        "azadipour_ideas_v1"
    ];

    const PENDING_KEY = "azadipour_cloud_pending_v1";

    const nativeSetItem = Storage.prototype.setItem;
    const nativeRemoveItem = Storage.prototype.removeItem;

    let client = null;
    let userId = null;
    let syncReady = false;
    let applyingCloud = false;

    let statusElement = null;
    let realtimeChannel = null;

    let uploadQueue = new Map();
    let uploadTimer = null;
    let reloadTimer = null;
    let sequence = 0;

    /* --------------------------------------------------------
       2. HELPERS
       -------------------------------------------------------- */

    function waitForDOM() {
        if (document.readyState !== "loading") {
            return Promise.resolve();
        }

        return new Promise(resolve => {
            document.addEventListener(
                "DOMContentLoaded",
                resolve,
                { once: true }
            );
        });
    }

    function parseJSON(value) {
        try {
            return JSON.parse(value);
        } catch {
            return null;
        }
    }

    function stableStringify(value) {
        if (Array.isArray(value)) {
            return "[" +
                value.map(stableStringify).join(",") +
                "]";
        }

        if (value && typeof value === "object") {
            return "{" +
                Object.keys(value)
                    .sort()
                    .map(key =>
                        JSON.stringify(key) + ":" +
                        stableStringify(value[key])
                    )
                    .join(",") +
                "}";
        }

        return JSON.stringify(value);
    }

    function isSyncKey(key) {
        return SYNC_KEYS.includes(String(key));
    }

    /* --------------------------------------------------------
       3. STATUS DISPLAY
       -------------------------------------------------------- */

    function installStatus() {
        if (document.getElementById("az-cloud-sync-status")) {
            statusElement =
                document.getElementById("az-cloud-sync-status");
            return;
        }

        const style = document.createElement("style");

        style.textContent = `
            #az-cloud-sync-status {
                position:fixed;
                bottom:12px;
                right:12px;
                z-index:9999;
                padding:9px 14px;
                border:1px solid #777;
                border-radius:30px;
                background:#101010;
                color:#fff;
                font:11px Arial,sans-serif;
                box-shadow:0 5px 25px #0008;
            }

            #az-cloud-sync-status[data-kind="ok"] {
                border-color:#38b879;
            }

            #az-cloud-sync-status[data-kind="working"] {
                border-color:#d4af37;
            }

            #az-cloud-sync-status[data-kind="error"] {
                border-color:#ff5555;
                color:#ffaaaa;
            }

            #az-cloud-login-backdrop {
                position:fixed;
                inset:0;
                z-index:20000;
                display:flex;
                align-items:center;
                justify-content:center;
                padding:18px;
                background:rgba(0,0,0,.94);
                color:white;
                font-family:Arial,sans-serif;
            }

            #az-cloud-login-card {
                width:min(420px,100%);
                padding:26px;
                background:#111;
                border:1px solid #d4af37;
                border-radius:16px;
                box-sizing:border-box;
            }

            #az-cloud-login-card h2 {
                margin-top:0;
                font-size:22px;
            }

            #az-cloud-login-card p {
                color:#aaa;
                font-size:14px;
                line-height:1.6;
            }

            #az-cloud-login-card label {
                display:block;
                margin:16px 0 7px;
                color:#ccc;
                font-size:13px;
            }

            #az-cloud-login-card input {
                box-sizing:border-box;
                width:100%;
                padding:13px;
                border:1px solid #555;
                border-radius:8px;
                background:#080808;
                color:white;
                font-size:16px;
            }

            #az-cloud-login-card button {
                width:100%;
                padding:13px;
                margin-top:15px;
                border:0;
                border-radius:8px;
                background:white;
                color:black;
                font-weight:bold;
                cursor:pointer;
            }

            #az-cloud-login-card button:disabled {
                opacity:.5;
                cursor:not-allowed;
            }

            #az-cloud-login-error {
                color:#ff9999 !important;
            }

            #az-cloud-local-button {
                background:transparent !important;
                border:1px solid #555 !important;
                color:#ddd !important;
            }
        `;

        document.head.appendChild(style);

        statusElement = document.createElement("div");
        statusElement.id = "az-cloud-sync-status";

        document.body.appendChild(statusElement);

        setStatus("Cloud: initializing", "working");
    }

    function setStatus(message, kind = "normal") {
        if (!statusElement) return;

        statusElement.textContent = message;
        statusElement.dataset.kind = kind;
    }

    /* --------------------------------------------------------
       4. LOGIN
       -------------------------------------------------------- */

    function showLogin() {
        return new Promise(resolve => {
            const backdrop = document.createElement("div");

            backdrop.id = "az-cloud-login-backdrop";

            backdrop.innerHTML = `
                <section id="az-cloud-login-card">

                    <h2>Sina Personal Management</h2>

                    <p>
                        Sign in with your personal account
                        to synchronize your devices.
                    </p>

                    <form id="az-cloud-login-form">

                        <label>Email address</label>

                        <input
                            id="az-cloud-email"
                            type="email"
                            autocomplete="username"
                            required
                            placeholder="Your email"
                        >

                        <label>Password</label>

                        <input
                            id="az-cloud-password"
                            type="password"
                            autocomplete="current-password"
                            required
                            placeholder="Your password"
                        >

                        <button
                            id="az-cloud-login-button"
                            type="submit"
                        >
                            Sign in
                        </button>

                    </form>

                    <button
                        id="az-cloud-reset-button"
                        type="button"
                    >
                        Reset password
                    </button>

                    <button
                        id="az-cloud-local-button"
                        type="button"
                    >
                        Continue locally
                    </button>

                    <p id="az-cloud-login-error"></p>

                </section>
            `;

            document.body.appendChild(backdrop);

            const form =
                backdrop.querySelector("#az-cloud-login-form");

            const email =
                backdrop.querySelector("#az-cloud-email");

            const password =
                backdrop.querySelector("#az-cloud-password");

            const loginButton =
                backdrop.querySelector("#az-cloud-login-button");

            const errorBox =
                backdrop.querySelector("#az-cloud-login-error");

            form.addEventListener("submit", async event => {
                event.preventDefault();

                loginButton.disabled = true;
                loginButton.textContent = "Connecting...";
                errorBox.textContent = "";

                try {
                    const { data, error } =
                        await client.auth.signInWithPassword({
                            email: email.value.trim(),
                            password: password.value
                        });

                    if (error) throw error;

                    backdrop.remove();
                    resolve(data.session);

                } catch (error) {
                    errorBox.textContent =
                        error.message || "Login failed.";

                    loginButton.disabled = false;
                    loginButton.textContent = "Sign in";
                }
            });

            backdrop.querySelector("#az-cloud-reset-button")
                .addEventListener("click", async () => {

                    if (!email.value.trim()) {
                        errorBox.textContent =
                            "Enter your email address first.";
                        return;
                    }

                    try {
                        const { error } =
                            await client.auth.resetPasswordForEmail(
                                email.value.trim(),
                                {
                                    redirectTo:
                                        window.location.origin +
                                        window.location.pathname
                                }
                            );

                        if (error) throw error;

                        errorBox.textContent =
                            "Password reset email sent.";

                    } catch (error) {
                        errorBox.textContent = error.message;
                    }
                });

            backdrop.querySelector("#az-cloud-local-button")
                .addEventListener("click", () => {
                    backdrop.remove();
                    resolve(null);
                });
        });
    }

    /* --------------------------------------------------------
       5. PENDING LOCAL CHANGES
       -------------------------------------------------------- */

    function readPending() {
        const raw = localStorage.getItem(PENDING_KEY);

        if (!raw) return {};

        const parsed = parseJSON(raw);

        return parsed && typeof parsed === "object"
            ? parsed
            : {};
    }

    function writePending(pending) {
        nativeSetItem.call(
            localStorage,
            PENDING_KEY,
            JSON.stringify(pending)
        );
    }

    function markPending(key, action) {
        const pending = readPending();

        pending[key] = action;

        writePending(pending);
    }

    function clearPending(key) {
        const pending = readPending();

        delete pending[key];

        writePending(pending);
    }

    /* --------------------------------------------------------
       6. DATABASE UPLOAD
       -------------------------------------------------------- */

    async function uploadKey(key) {
        if (!userId || !isSyncKey(key)) return;

        const raw = localStorage.getItem(key);

        if (raw === null) {
            const { error } = await client
                .from(TABLE)
                .delete()
                .eq("user_id", userId)
                .eq("storage_key", key);

            if (error) throw error;

            return;
        }

        const payload = parseJSON(raw);

        if (payload === null) {
            throw new Error(
                "Invalid JSON data in " + key
            );
        }

        const { error } = await client
            .from(TABLE)
            .upsert(
                {
                    user_id: userId,
                    storage_key: key,
                    payload: payload,
                    updated_at: new Date().toISOString()
                },
                {
                    onConflict: "user_id,storage_key"
                }
            );

        if (error) throw error;
    }

    /* --------------------------------------------------------
       7. FIRST DEVICE / INITIAL MIGRATION
       -------------------------------------------------------- */

    async function initialSynchronization() {
        setStatus("Cloud: loading data", "working");

        const { data, error } = await client
            .from(TABLE)
            .select("storage_key,payload")
            .eq("user_id", userId);

        if (error) throw error;

        const cloudRecords = new Map(
            (data || []).map(record => [
                record.storage_key,
                record.payload
            ])
        );

        const pending = readPending();

        for (const key of SYNC_KEYS) {

            const localRaw = localStorage.getItem(key);

            /*
              Priority 1:
              A pending local change has priority.
              This protects unsent local work.
            */

            if (
                Object.prototype.hasOwnProperty.call(
                    pending,
                    key
                )
            ) {
                await uploadKey(key);
                clearPending(key);
                continue;
            }

            /*
              Priority 2:
              Existing cloud record wins on another device.
            */

            if (cloudRecords.has(key)) {
                applyingCloud = true;

                try {
                    nativeSetItem.call(
                        localStorage,
                        key,
                        JSON.stringify(cloudRecords.get(key))
                    );
                } finally {
                    applyingCloud = false;
                }

                continue;
            }

            /*
              Priority 3:
              If cloud has no record, import local data.
            */

            if (localRaw !== null) {
                await uploadKey(key);
            }
        }

        setStatus("Cloud: initial sync complete", "ok");
    }

    /* --------------------------------------------------------
       8. AUTOMATIC STORAGE MONITOR
       -------------------------------------------------------- */

    function queueUpload(key) {
        if (
            !syncReady ||
            applyingCloud ||
            !isSyncKey(key)
        ) {
            return;
        }

        markPending(key, "upsert");

        uploadQueue.set(key, ++sequence);

        clearTimeout(uploadTimer);

        uploadTimer = setTimeout(
            flushQueue,
            500
        );
    }

    function queueDelete(key) {
        if (
            !syncReady ||
            applyingCloud ||
            !isSyncKey(key)
        ) {
            return;
        }

        markPending(key, "delete");

        uploadQueue.set(key, ++sequence);

        clearTimeout(uploadTimer);

        uploadTimer = setTimeout(
            flushQueue,
            500
        );
    }

    async function flushQueue() {
        if (!syncReady || uploadQueue.size === 0) {
            return;
        }

        const entries = [...uploadQueue.entries()];

        for (const [key, version] of entries) {

            if (uploadQueue.get(key) !== version) {
                continue;
            }

            try {
                await uploadKey(key);

                /*
                  Do not remove a newer change from the queue.
                */

                if (uploadQueue.get(key) === version) {
                    uploadQueue.delete(key);
                    clearPending(key);
                }

            } catch (error) {
                console.error(
                    "[Azadipour Cloud] Upload error:",
                    error
                );

                setStatus("Cloud: retry needed", "error");

                clearTimeout(uploadTimer);

                uploadTimer = setTimeout(
                    flushQueue,
                    5000
                );
            }
        }

        if (uploadQueue.size === 0) {
            setStatus("Cloud: saved", "ok");
        }
    }

    function installStorageTracking() {

        Storage.prototype.setItem = function(key, value) {

            nativeSetItem.call(this, key, value);

            if (this === localStorage) {
                queueUpload(String(key));
            }
        };

        Storage.prototype.removeItem = function(key) {

            nativeRemoveItem.call(this, key);

            if (this === localStorage) {
                queueDelete(String(key));
            }
        };
    }

    /* --------------------------------------------------------
       9. REMOTE CHANGE HANDLING
       -------------------------------------------------------- */

    function scheduleSafeReload() {

        clearTimeout(reloadTimer);

        reloadTimer = setTimeout(() => {

            const active = document.activeElement;

            if (
                active &&
                active.matches &&
                active.matches("input,textarea,select")
            ) {
                setStatus(
                    "Cloud: updated - refresh to view",
                    "ok"
                );
                return;
            }

            window.location.reload();

        }, 800);
    }

    function applyRemoteRecord(record, eventType) {

        if (!record || !isSyncKey(record.storage_key)) {
            return;
        }

        const key = record.storage_key;

        /*
          Do not overwrite local edits waiting to upload.
        */

        if (uploadQueue.has(key)) {
            return;
        }

        if (eventType === "DELETE") {

            if (localStorage.getItem(key) === null) {
                return;
            }

            applyingCloud = true;

            try {
                nativeRemoveItem.call(localStorage, key);
            } finally {
                applyingCloud = false;
            }

            setStatus("Cloud: remote deletion received", "ok");

            scheduleSafeReload();
            return;
        }

        const localRaw = localStorage.getItem(key);

        const localValue = localRaw === null
            ? null
            : parseJSON(localRaw);

        if (
            localRaw !== null &&
            stableStringify(localValue) ===
            stableStringify(record.payload)
        ) {
            return;
        }

        applyingCloud = true;

        try {
            nativeSetItem.call(
                localStorage,
                key,
                JSON.stringify(record.payload)
            );
        } finally {
            applyingCloud = false;
        }

        setStatus("Cloud: updated from another device", "ok");

        scheduleSafeReload();
    }

    /* -------
