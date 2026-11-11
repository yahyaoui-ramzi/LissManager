import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const jsonResponse = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return jsonResponse({ error: "Non autorisé" }, 401);

    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return jsonResponse({ error: "Non autorisé" }, 401);

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: caller } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (!caller || caller.role !== "admin") {
      return jsonResponse({ error: "Accès refusé - admin uniquement" }, 403);
    }

    const body = await req.json();
    const { user_id, login, password } = body;

    if (!user_id || (!login && !password)) {
      return jsonResponse({ error: "Indiquez un identifiant ou un mot de passe à modifier" }, 400);
    }

    if (password && String(password).length < 6) {
      return jsonResponse({ error: "Le mot de passe doit contenir au moins 6 caractères" }, 400);
    }

    const { data: target } = await adminClient
      .from("profiles")
      .select("role, login")
      .eq("id", user_id)
      .maybeSingle();

    if (!target || target.role === "admin") {
      return jsonResponse({ error: "Compte salon introuvable" }, 404);
    }

    let cleanLogin = target.login as string | null;
    const authAttrs: { email?: string; password?: string; email_confirm?: boolean } = {};

    if (login) {
      cleanLogin = String(login).toLowerCase().trim();
      if (!/^[a-z0-9_-]{3,30}$/.test(cleanLogin)) {
        return jsonResponse({ error: "L'identifiant doit contenir entre 3 et 30 caractères (lettres, chiffres, tirets, underscores)" }, 400);
      }

      const { data: existing } = await adminClient
        .from("profiles")
        .select("id")
        .eq("login", cleanLogin)
        .neq("id", user_id)
        .maybeSingle();

      if (existing) {
        return jsonResponse({ error: `L'identifiant "${cleanLogin}" est déjà utilisé` }, 400);
      }

      authAttrs.email = `${cleanLogin}@salon.lissapp`;
      authAttrs.email_confirm = true;
    }

    if (password) authAttrs.password = password;

    const { error: authErr } = await adminClient.auth.admin.updateUserById(user_id, authAttrs);
    if (authErr) return jsonResponse({ error: authErr.message }, 400);

    if (cleanLogin !== target.login) {
      const { error: profileErr } = await adminClient
        .from("profiles")
        .update({ login: cleanLogin })
        .eq("id", user_id);
      if (profileErr) {
        return jsonResponse({ error: `Accès mis à jour mais identifiant non enregistré: ${profileErr.message}` }, 500);
      }
    }

    return jsonResponse({ success: true, login: cleanLogin }, 200);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Erreur serveur" }, 500);
  }
});
