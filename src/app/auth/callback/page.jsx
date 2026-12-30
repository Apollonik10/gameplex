"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase/client";

// O retorno do login (Google ou link magico) precisa ser tratado no
// navegador: e la que ficam o verificador PKCE e a sessao salva.
// Fazer a troca no servidor perdia a sessao e a pessoa voltava
// para a tela de entrar como se nao tivesse logado.
export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawNext = params.get("next") ?? "/";
    const next =
      rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
    const code = params.get("code");

    const supabase = getSupabase();
    if (!supabase) {
      router.replace("/auth?error=auth_callback_failed");
      return;
    }

    (async () => {
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          router.replace("/auth?error=auth_callback_failed");
          return;
        }
      } else {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          router.replace("/auth?error=auth_callback_failed");
          return;
        }
      }
      router.replace(next);
      router.refresh();
    })();
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
      <p className="text-sm text-zinc-400">Entrando...</p>
    </div>
  );
}
