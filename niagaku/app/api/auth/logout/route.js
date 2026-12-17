import { NextResponse } from "next/server";
import { buatKlienServer } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await buatKlienServer();
  if (!supabase) {
    return NextResponse.json({ ok: true });
  }

  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
