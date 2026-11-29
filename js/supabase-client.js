/**
 * Supabase client for Student Marketplace
 *
 * Use ONLY the Project URL + anon / publishable key.
 * NEVER put the service_role or sb_secret key in this file.
 */
(function () {
  const SUPABASE_URL = "https://xacuygdkpvmkemyxmnnz.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_mSMP2mgZRbAtTo5zU9GMEA_ORSvW4qU";

  window.SM_CONFIG = {
    supabaseUrl: SUPABASE_URL,
    supabaseAnonKey: SUPABASE_ANON_KEY,
    configured:
      !!SUPABASE_URL &&
      !!SUPABASE_ANON_KEY &&
      SUPABASE_URL.indexOf("YOUR_") === -1 &&
      SUPABASE_ANON_KEY.indexOf("YOUR_") === -1 &&
      SUPABASE_URL.indexOf("https://") === 0
  };

  function createClientOnce() {
    if (!window.SM_CONFIG.configured) return null;
    if (window.smClient) return window.smClient;
    if (!window.supabase || !window.supabase.createClient) {
      console.error("Load @supabase/supabase-js before getSmClient()");
      return null;
    }
    window.smClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    return window.smClient;
  }

  // Canonical name
  window.getSmClient = createClientOnce;
  // Alias used by session.js / seller pages
  window.smGetClient = createClientOnce;
  window.initSupabase = createClientOnce;
})();
