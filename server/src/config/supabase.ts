import { createClient } from "@supabase/supabase-js";

export const TENANT_DOCUMENTS_BUCKET = "tenant-documents";
export const ADMIN_ASSETS_BUCKET =
  process.env.SUPABASE_ADMIN_BUCKET || "admin-assets";
export const COMMUNITY_ASSETS_BUCKET =
  process.env.SUPABASE_COMMUNITY_BUCKET || "community-assets";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

export const getSupabaseAdmin = () => {
  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be configured");
  }

  return createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};
