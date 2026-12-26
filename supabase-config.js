
/* =========================================================
   AZADIPOUR PERSONAL DASHBOARD
   SUPABASE PROJECT CONFIGURATION
   ========================================================= */

(() => {
    "use strict";

    const publishableKey =
        "sb_publishable_EUNW6OY0MshVX-wd60FHdw_MUkg6drs";

    window.AZADIPOUR_SUPABASE_CONFIG = Object.freeze({

        // Correct Supabase Project URL
        url: "https://wsujlqjiatgunumhehxu.supabase.co",

        // Current key used by cloud-sync.js
        anonKey: publishableKey,

        // Explicit publishable key alias
        publishableKey: publishableKey

    });

    console.info(
        "[Azadipour] Supabase configuration loaded."
    );

})();
