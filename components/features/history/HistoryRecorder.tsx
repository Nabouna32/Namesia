"use client";

import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const supabase = createSupabaseBrowserClient();

export function HistoryRecorder({ nameId }: { nameId: string }) {
  useEffect(() => {
    let active = true;
    const recordedUsers = new Set<string>();

    async function record(userId: string) {
      if (!active || recordedUsers.has(userId)) return;
      recordedUsers.add(userId);
      const { error } = await supabase.rpc("record_name_visit", { p_name_id: nameId });
      if (error) {
        recordedUsers.delete(userId);
        throw error;
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") recordedUsers.clear();
      if (event === "SIGNED_IN" && session) {
        void record(session.user.id).catch((error: unknown) => {
          console.error("Impossible d’enregistrer cette consultation dans l’historique Namesia :", error);
        });
      }
    });

    void supabase.auth.getUser().then(({ data, error }) => {
      if (error) throw error;
      if (data.user) return record(data.user.id);
    }).catch((error: unknown) => {
      console.error("Impossible de vérifier la session pour l’historique Namesia :", error);
    });

    return () => {
      active = false;
      recordedUsers.clear();
      subscription.unsubscribe();
    };
  }, [nameId]);

  return null;
}
