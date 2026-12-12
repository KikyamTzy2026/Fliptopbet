import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";

export async function getViewer(): Promise<{ user: User | null; profile: Profile | null }> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { user: null, profile: null };
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    return { user, profile: (data as Profile | null) ?? null };
  } catch {
    return { user: null, profile: null };
  }
}
