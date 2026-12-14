import { supabase } from "@/lib/supabase";
import type { Trip } from "@/shared/types/trip";

// A retry or concurrent tab must address the same copy, even before storage events arrive.
export async function guestCopyId(owner: string, source: string) {
  const bytes = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(JSON.stringify([owner, source])),
    ),
  );
  bytes[6] = (bytes[6] & 15) | 128;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes.slice(0, 16), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export async function copyGuestSaves(
  owner: string,
  places: string[],
  drafts: Trip[],
) {
  const client = supabase;
  if (!client) throw new Error("Account unavailable");
  const copies = await Promise.all(
    drafts.map(async (draft) => ({
      owner,
      source: draft.id,
      copy: await guestCopyId(owner, draft.id),
    })),
  );
  let favorites: string[] | undefined;
  if (places.length) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, error } = await client
        .from("user_data")
        .select("favorites,updated_at")
        .eq("id", owner)
        .maybeSingle();
      if (error) throw error;
      const existing: string[] = data?.favorites ?? [];
      favorites = [...new Set([...existing, ...places])];
      if (places.every((id) => existing.includes(id))) break;
      if (!data) {
        const result = await client
          .from("user_data")
          .insert({ id: owner, favorites });
        if (!result.error) break;
        if (result.error.code !== "23505") throw result.error;
      } else {
        const result = await client
          .from("user_data")
          .update({ favorites, updated_at: new Date().toISOString() })
          .eq("id", owner)
          .eq("updated_at", data.updated_at)
          .select("id");
        if (result.error) throw result.error;
        if (result.data?.length) break;
      }
      if (attempt === 2) throw new Error("Account changed during import");
    }
  }
  if (copies.length) {
    const { error } = await client.from("trips").upsert(
      drafts.map((trip, i) => ({
        id: copies[i].copy,
        user_id: owner,
        title: trip.title,
        start_date: trip.startDate || null,
        end_date: trip.endDate || null,
        status: trip.status,
        stops: trip.stops,
        journal_notes: trip.journalNotes || null,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) throw error;
  }
  return { copies, favorites };
}
