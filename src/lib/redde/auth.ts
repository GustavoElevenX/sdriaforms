import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "../integrations/supabase";

export type AppRole = "admin" | "sdr" | "viewer";

export type AuthContext = {
  userId: string;
  role: AppRole;
};

export function unauthorized(message = "Usuário não autenticado.") {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbidden(message = "Usuário sem permissão para esta ação.") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export async function requireAuthenticatedUser(request: Request): Promise<AuthContext | NextResponse> {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const admin = getSupabaseAdmin();

  if (!token || !url || !anonKey || !admin) {
    return unauthorized();
  }

  const supabase = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return unauthorized();
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  return {
    userId: data.user.id,
    role: (profile?.role as AppRole | undefined) ?? "viewer",
  };
}

export async function requireRole(request: Request, roles: AppRole[]): Promise<AuthContext | NextResponse> {
  const auth = await requireAuthenticatedUser(request);
  if (auth instanceof NextResponse) return auth;
  if (!roles.includes(auth.role)) return forbidden();
  return auth;
}

