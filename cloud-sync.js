
/* ==========================================================
   AZADIPOUR PERSONAL MANAGEMENT
   SUPABASE CLOUD SYNCHRONIZATION
   ========================================================== */

(() => {
    "use strict";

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

    let supabaseClient = null;
    let userId = null;
    let syncReady = false;
    let applyingCloud = false;
    let statusElement = null;
    let uploadQueue = new Map();
    let uploadTimer = null;
    let reloadTimer = null;
    let sequence = 0;
    let flushing = false;
    let readyResolved = false;
    let resolveReady;

    window.azadipourCloudReady = new Promise(resolve => {
        resolveReady = resolve;
    });

    function finishReady(result) {
        if (readyResolved) return;
        readyResolved = true;
        resolveReady(result);
    }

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

    function parseJSON(raw) {
        try {
            return {
                ok: true,
                value: JSON.parse(raw)
            };
        } catch (error) {
            return {
                ok: false,
                value: null
            };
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

    /* ======================================================
       STATUS DISPLAY
       ====================================================== */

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
                right:12px;
                bottom:12px;
                z-index:9999;
                max-width:calc(100vw - 24px);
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
                color:#fff;
                font-family:Arial,sans-serif;
            }

            #az-cloud-login-card {
                width:min(420px,100%);
                box-sizing:border-box;
                padding:26px;
                background:#111;
                border:1px solid #d4af37;
                border-radius:16px;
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
                color:#fff;
                font-size:16px;
            }

            #az-cloud-login-card button {
                width:100%;
                padding:13px;
                margin-top:15px;
                border:0;
                border-radius:8px;
                background:#fff;
                color:#000;
                font-weight:bold;
                cursor:pointer;
            }

            #az-cloud-login-card button:disabled {
                opacity:.5;
                cursor:not-allowed;
            }

            #az-cloud-login-error {
                color:#ff9999 !important;
                overflow-wrap:anywhere;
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

        setStatus("Cloud: starting", "working");
    }

    function setStatus(message, kind = "normal") {
        if (!statusElement) return;

        statusElement.textContent = message;
        statusElement.dataset.kind = kind;
    }

    /* ======================================================
       LOGIN
       ====================================================== */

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

                        <label for="az-cloud-email">
                            Email address
                        </label>

                        <input
                            id="az-cloud-email"
                            type="email"
                            autocomplete="username"
                            required
                            placeholder="Your email"
                        >

                        <label for="az-cloud-password">
                            Password
                        </label>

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

                    <p id="az-cloud-login-error" role="status"></p>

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
                        await supabaseClient.auth.signInWithPassword({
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

            backdrop
                .querySelector("#az-cloud-reset-button")
                .addEventListener("click", async () => {

                    if (!email.value.trim()) {
                        errorBox.textContent =
                            "Enter your email address first.";
                        return;
                    }

                    try {
                        const { error } =
                            await supabaseClient.auth.resetPasswordForEmail(
                                email.value.trim(),
                                {
                                    redirectTo:
                                        window.location.href.split("#")[0]
                                }
                            );

                        if (error) throw error;

                        errorBox.textContent =
                            "Password reset email sent.";

                    } catch (error) {
                        errorBox.textContent =
                            error.message ||
                            "Could not send reset email.";
                    }
                });

            backdrop
                .querySelector("#az-cloud-local-button")
                .addEventListener("click", () => {
                    backdrop.remove();
                    resolve(null);
                });
        });
    }

    /* ======================================================
       PENDING LOCAL CHANGES
       ====================================================== */

    function readPending() {
        const raw = localStorage.getItem(PENDING_KEY);

        if (!raw) return {};

        const parsed = parseJSON(raw);

        return parsed.ok &&
            parsed.value &&
            typeof parsed.value === "object"
                ? parsed.value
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

    /* ======================================================
       DATABASE UPLOAD
       ====================================================== */

    async function uploadKey(key) {
        if (!userId || !isSyncKey(key)) return;

        const raw = localStorage.getItem(key);

        if (raw === null) {
            const { error } = await supabaseClient
                .from(TABLE)
                .delete()
                .eq("user_id", userId)
                .eq("storage_key", key);

            if (error) throw error;

            return;
        }

        const parsed = parseJSON(raw);

        if (!parsed.ok) {
            throw new Error("Invalid JSON data in " + key);
        }

        const { error } = await supabaseClient
            .from(TABLE)
            .upsert(
                {
                    user_id: userId,
                    storage_key: key,
                    payload: parsed.value,
                    updated_at: new Date().toISOString()
                },
                {
                    onConflict: "user_id,storage_key"
                }
            );

        if (error) throw error;
    }

    /* ======================================================
       INITIAL SYNCHRONIZATION
       ====================================================== */

    async function initialSynchronization() {
        setStatus("Cloud: loading account data", "working");

        const { data, error } = await supabaseClient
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

            // Pending local edit/deletion has priority.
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

            // Existing cloud data is applied to this device.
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

            // First device: upload its existing local data.
            if (localRaw !== null) {
                await uploadKey(key);
            }
        }
    }

    /* ======================================================
       AUTOMATIC STORAGE TRACKING
       ====================================================== */

    function scheduleFlush(delay = 450) {
        clearTimeout(uploadTimer);
        uploadTimer = setTimeout(flushQueue, delay);
    }

    function queueChange(key, action) {
        if (
            !syncReady ||
            applyingCloud ||
            !isSyncKey(key)
        ) {
            return;
        }

        try {
            markPending(key, action);

            uploadQueue.set(key, ++sequence);

            setStatus("Cloud: syncing changes", "working");

            scheduleFlush();

        } catch (error) {
            console.error(
                "[Azadipour Cloud] Could not queue change:",
                error
            );

            setStatus(
                "Cloud: local save only - queue error",
                "error"
            );
        }
    }

    async function flushQueue() {
        if (
            !syncReady ||
            flushing ||
            uploadQueue.size === 0
        ) {
            return;
        }

        flushing = true;
        let failed = false;

        try {
            const entries = [...uploadQueue.entries()];

            for (const [key, version] of entries) {
                if (uploadQueue.get(key) !== version) {
                    continue;
                }

                try {
                    await uploadKey(key);

                    if (uploadQueue.get(key) === version) {
                        uploadQueue.delete(key);
                        clearPending(key);
                    }

                } catch (error) {
                    failed = true;

                    console.error(
                        "[Azadipour Cloud] Upload error:",
                        error
                    );

                    setStatus(
                        "Cloud: upload failed - retrying",
                        "error"
                    );
                }
            }

        } finally {
            flushing = false;

            if (uploadQueue.size > 0) {
                scheduleFlush(failed ? 5000 : 700);
            } else {
                setStatus("Cloud: all changes saved", "ok");
            }
        }
    }

    function installStorageTracking() {
        Storage.prototype.setItem = function(key, value) {
            nativeSetItem.call(this, key, value);

            if (this === localStorage) {
                queueChange(String(key), "upsert");
            }
        };

        Storage.prototype.removeItem = function(key) {
            nativeRemoveItem.call(this, key);

            if (this === localStorage) {
                queueChange(String(key), "delete");
            }
        };
    }

    /* ======================================================
       REMOTE CHANGE HANDLING
       ====================================================== */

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
                    "Cloud: update received - refresh to view",
                    "ok"
                );
                return;
            }

            window.location.reload();

        }, 900);
    }

    function applyRemoteRecord(record, eventType) {
        if (!record || !isSyncKey(record.storage_key)) {
            return;
        }

        const key = record.storage_key;

        if (
            uploadQueue.has(key) ||
            Object.prototype.hasOwnProperty.call(readPending(), key)
        ) {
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

            setStatus("Cloud: deletion received", "ok");

            scheduleSafeReload();
            return;
        }

        const localRaw = localStorage.getItem(key);

        const localParsed = localRaw === null
            ? null
            : parseJSON(localRaw);

        if (
            localParsed &&
            localParsed.ok &&
            stableStringify(localParsed.value) ===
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

        setStatus(
            "Cloud: update received from another device",
            "ok"
        );

        scheduleSafeReload();
    }

    /* ======================================================
       REALTIME SUBSCRIPTION
       ====================================================== */

    function subscribeRealtime() {
        supabaseClient
            .channel("azadipour-user-state-" + userId)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: TABLE,
                    filter: "user_id=eq." + userId
                },
                payload => {
                    const record =
                        payload.eventType === "DELETE"
                            ? payload.old
                            : payload.new;

                    applyRemoteRecord(
                        record,
                        payload.eventType
                    );
                }
            )
            .subscribe(status => {
                if (status === "SUBSCRIBED") {
                    setStatus(
                        "Cloud: connected and synchronized",
                        "ok"
                    );

                } else if (
                    status === "CHANNEL_ERROR" ||
                    status === "TIMED_OUT" ||
                    status === "CLOSED"
                ) {
                    setStatus(
                        "Cloud: live updates unavailable",
                        "error"
                    );
                }
            });
    }

    /* ======================================================
       INITIALIZATION
       ====================================================== */

    async function bootstrap() {
        await waitForDOM();

        installStatus();

        const config = window.AZADIPOUR_SUPABASE_CONFIG;

        if (
            !config ||
            !config.url ||
            !config.anonKey
        ) {
            throw new Error(
                "Supabase configuration is missing."
            );
        }

        if (
            !window.supabase ||
            typeof window.supabase.createClient !== "function"
        ) {
            throw new Error(
                "Supabase library did not load."
            );
        }

        supabaseClient = window.supabase.createClient(
            config.url,
            config.anonKey,
            {
                auth: {
                    persistSession: true,
                    autoRefreshToken: true,
                    detectSessionInUrl: true
                }
            }
        );

        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error) throw error;

        let session = data.session;

        if (!session) {
            session = await showLogin();
        }

        if (!session) {
            setStatus("Cloud: local-only mode", "normal");

            finishReady({
                connected: false,
                reason: "not-signed-in"
            });

            return;
        }

        userId = session.user.id;

        await initialSynchronization();

        installStorageTracking();

        syncReady = true;

        subscribeRealtime();

        finishReady({
            connected: true,
            userId: userId
        });
    }

    window.addEventListener("online", () => {
        if (syncReady && uploadQueue.size) {
            scheduleFlush(300);
        }
    });

    window.addEventListener("pagehide", () => {
        if (syncReady && uploadQueue.size) {
            flushQueue();
        }
    });

    bootstrap().catch(error => {
        console.error(
            "[Azadipour Cloud] Initialization failed:",
            error
        );

        setStatus(
            "Cloud error: " +
            (error.message || "check connection"),
            "error"
        );

        finishReady({
            connected: false,
            error: error.message || String(error)
        });
    });

})();
