"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { ADMIN_EMAIL } from "@/lib/supabase/config";

export default function Login() {
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    const sb = supabase();
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error || !data.user) {
      setErro("E-mail ou senha incorretos.");
      setEnviando(false);
      return;
    }
    if (data.user.email?.toLowerCase() !== ADMIN_EMAIL) {
      await sb.auth.signOut();
      setErro("Este acesso é exclusivo do ateliê.");
      setEnviando(false);
      return;
    }
    window.location.href = "/";
  }

  return (
    <main className="min-h-svh grid place-items-center p-6">
      <form onSubmit={entrar} className="cartao w-full max-w-sm p-8">
        <div className="mb-8 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mz4-claro.png" alt="MZ4 Ateliê" className="h-7 w-auto brightness-[.12]" />
          <span className="titulo text-suave text-lg">CRM</span>
        </div>

        <label className="rotulo" htmlFor="email">E-mail</label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          className="campo mb-4"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label className="rotulo" htmlFor="senha">Senha</label>
        <input
          id="senha"
          type="password"
          autoComplete="current-password"
          className="campo"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
        />

        {erro && <p className="mt-4 text-sm text-alerta">{erro}</p>}

        <button className="botao mt-6 w-full" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
