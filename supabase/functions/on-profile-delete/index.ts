import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { isServiceRoleRequest } from "../_shared/auth.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL") || Deno.env.get("URL") || "http://127.0.0.1:54321";
const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SERVICE_ROLE_KEY") || "";

/** Buckets whose objects are stored under `<user id>/...`. */
const USER_BUCKETS = ["avatars", "messageImages", "buzinessImages", "requests", "comments"];

type Admin = ReturnType<typeof createClient>;

/**
 * Every object path under `prefix`, folders included: storage `list` is one
 * level deep, and biznisz, request and comment pictures sit two levels down.
 */
async function listAll(admin: Admin, bucket: string, prefix: string, depth = 0): Promise<string[]> {
  if (depth > 4) return [];
  const paths: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw error;
    if (!data || data.length === 0) break;
    for (const entry of data) {
      const path = `${prefix}/${entry.name}`;
      // Folders come back with no id.
      if (entry.id === null) paths.push(...(await listAll(admin, bucket, path, depth + 1)));
      else paths.push(path);
    }
    if (data.length < 1000) break;
  }
  return paths;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (!supabaseServiceRoleKey) {
    console.error("Missing SUPABASE_SERVICE_ROLE_KEY");
    return new Response(JSON.stringify({ error: "Server configuration error" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }

  // The user id comes from the request body and drives a storage delete, so only
  // the database webhook (which posts with the service role key) may call this.
  // The anon key is public; without this check anyone could wipe any user's avatars.
  if (!isServiceRoleRequest(req, supabaseServiceRoleKey)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 401,
    });
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);

  try {
    const payload = await req.json().catch(() => ({}));
    // For DELETE events, record may be null and old_record contains the deleted row
    const oldRecord = payload?.old_record || payload?.record;
    const userId = oldRecord?.id;

    // A user id, and nothing that could reach outside its own folder.
    if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId)) {
      console.warn("No user id in webhook payload", payload);
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Everything the user uploaded lives under their id in these buckets:
    // avatars, chat pictures, biznisz media, request and comment pictures.
    // Leaving it behind would keep a deleted account's photos online.
    for (const bucket of USER_BUCKETS) {
      try {
        const paths = await listAll(supabaseAdmin, bucket, userId);
        for (let i = 0; i < paths.length; i += 100) {
          const { error: removeError } = await supabaseAdmin.storage
            .from(bucket)
            .remove(paths.slice(i, i + 100));
          if (removeError) console.error(`Error removing ${bucket} files:`, removeError);
        }
      } catch (err) {
        console.error(`Error cleaning ${bucket}:`, err);
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Unexpected error in on-profile-delete:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
