import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Non autorisé" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Non autorisé" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: profile } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (!profile || profile.role !== "admin") {
      return new Response(JSON.stringify({ error: "Accès refusé - admin uniquement" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { login, password, salon_id, first_name, last_name } = body;

    if (!login || !password || !salon_id || !first_name || !last_name) {
      return new Response(JSON.stringify({ error: "Tous les champs sont requis (identifiant, mot de passe, salon, prénom, nom)" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate login format (alphanumeric, no spaces, 3-30 chars)
    const cleanLogin = String(login).toLowerCase().trim();
    if (!/^[a-z0-9_-]{3,30}$/.test(cleanLogin)) {
      return new Response(JSON.stringify({ error: "L'identifiant doit contenir entre 3 et 30 caractères (lettres, chiffres, tirets, underscores)" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if login is already taken
    const { data: existing } = await adminClient
      .from("profiles")
      .select("id")
      .eq("login", cleanLogin)
      .maybeSingle();

    if (existing) {
      return new Response(JSON.stringify({ error: `L'identifiant "${cleanLogin}" est déjà utilisé` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate a fake email from the login so Supabase Auth works with username
    const fakeEmail = `${cleanLogin}@salon.lissapp`;

    const { data: newAuthUser, error: createErr } = await adminClient.auth.admin.createUser({
      email: fakeEmail,
      password,
      email_confirm: true,
      user_metadata: {},
      app_metadata: {
        role: "salon_manager",
        salon_id,
        first_name,
        last_name,
        login: cleanLogin,
      },
    });

    if (createErr) {
      return new Response(JSON.stringify({ error: createErr.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // The trigger may have created the profile already, but app_metadata
    // might not be available to the trigger at insertion time. Upsert the
    // profile with all values to guarantee correctness.
    const { error: profileErr } = await adminClient
      .from("profiles")
      .upsert({
        id: newAuthUser.user.id,
        role: "salon_manager",
        salon_id,
        first_name,
        last_name,
        login: cleanLogin,
      }, { onConflict: "id" });

    if (profileErr) {
      return new Response(JSON.stringify({ error: `Compte créé mais profil incomplet: ${profileErr.message}` }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      user_id: newAuthUser.user.id,
      login: cleanLogin,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
