/**
 * URL e chave pública (anon) do Supabase. A chave anon é pública por natureza:
 * quem protege os dados são as políticas de RLS, que só liberam o e-mail do admin.
 * As variáveis de ambiente, se existirem, têm prioridade.
 */
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://xohqlemnpgaxehlnjhar.supabase.co";

export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhvaHFsZW1ucGdheGVobG5qaGFyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4Nzg4NTQsImV4cCI6MjExMzQ1NDg1NH0.jbLublmGzDPpRLI_m_OGbdx52XrVtkPGeg5M6NxNaSA";

export const ADMIN_EMAIL = "atelie@mz4atelie.com.br";
