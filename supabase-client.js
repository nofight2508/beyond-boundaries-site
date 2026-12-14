/**
 * Beyond Boundaries (CUHK) — Supabase Client Module
 * Uses ONLY the public frontend Project URL & Publishable Key.
 * Loaded asynchronously so core page rendering never blocks on external CDNs.
 */

export const SUPABASE_URL = "https://swwcirrozhpbxxyqgwvz.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_UcyQ7-LX05tCfGjSmSAolQ_3Ux6J2nf";

let clientInstance = null;
let clientPromise = null;

export async function getSupabase() {
  if (clientInstance) return clientInstance;
  if (!clientPromise) {
    clientPromise = import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm")
      .then(({ createClient }) => {
        clientInstance = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        });
        return clientInstance;
      })
      .catch((err) => {
        clientPromise = null;
        throw err;
      });
  }
  return clientPromise;
}
