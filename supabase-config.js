/* AZADIPOUR — SUPABASE CONFIGURATION */

window.AZADIPOUR_SUPABASE_CONFIG = Object.freeze({
    url: "https://wsujlqjiatgunumhehxu.supabase.co",

    publishableKey: "sb_publishable_EUNW6OY0MshVX-wd60FHdw_MUkg6drs"
});

/* Initialize Supabase Client */

if (!window.supabase?.createClient) {
    console.error("Supabase JS library is not loaded.");
} else {
    window.azadipourSupabase = window.supabase.createClient(
        window.AZADIPOUR_SUPABASE_CONFIG.url,
        window.AZADIPOUR_SUPABASE_CONFIG.publishableKey
    );

    console.info("Azadipour Supabase client initialized.");
}
