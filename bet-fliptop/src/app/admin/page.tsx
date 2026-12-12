import { redirect } from "next/navigation";
import AdminPanel from "@/components/AdminPanel";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/data";
import type { Battle, Profile } from "@/types";

export default async function AdminPage() {
  const { user, profile } = await getViewer();
  if (!user) redirect("/login?next=/admin");
  if (!profile?.is_admin) redirect("/");

  const supabase = createClient();
  const [battlesRes, usersRes, predsRes] = await Promise.all([
    supabase.from("battles").select("*").order("event_date", { ascending: false }),
    supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("predictions").select("battle_id"),
  ]);

  const counts: Record<string, number> = {};
  ((predsRes.data ?? []) as { battle_id: string }[]).forEach((p) => {
    counts[p.battle_id] = (counts[p.battle_id] ?? 0) + 1;
  });

  return (
    <div className="space-y-6">
      <h1 className="marker text-4xl">Admin</h1>
      <AdminPanel
        battles={(battlesRes.data ?? []) as Battle[]}
        users={(usersRes.data ?? []) as Profile[]}
        predictionCounts={counts}
        currentUserId={user.id}
      />
    </div>
  );
}
