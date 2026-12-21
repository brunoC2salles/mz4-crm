import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";

let instancia: ReturnType<typeof createBrowserClient> | null = null;

/** Cliente do navegador, único por página. */
export function supabase() {
  if (!instancia) instancia = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return instancia;
}
