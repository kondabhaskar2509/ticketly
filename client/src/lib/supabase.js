import { createClient } from "@supabase/supabase-js";

let clientInstance = null;

export const getSupabaseClient = () => {
  if (clientInstance) return clientInstance;

  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  clientInstance = createClient(url, anonKey, {
    auth: {
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });

  return clientInstance;
};

