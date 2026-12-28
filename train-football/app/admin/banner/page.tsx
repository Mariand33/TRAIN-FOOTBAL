
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../supabase";

type Banner = {
  id: number;
  etiqueta: string | null;
  titulo: string;
  descripcion: string | null;
  boton_texto: string | null;
  boton_url: string | null;
  activo: boolean;
};

export default function BannerAdminPage() {
  const router = useRouter();

  const [banner, setBanner] = useState<Banner | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function iniciar() {
      const { data: sesion } = await supabase.auth.getSession();

      if (!sesion.session) {
        router.replace("/admin/login");
        return;
      }

      const { data, error } = await supabase
        .from("banner_principal")
        .select("*")
        .eq("activo", true)
        .limit(1)
        .maybeSingle();

      if (error) {
        setError("No se pudo cargar el banner: " + error.message);
      } else if (data) {
        setBanner(data as Banner);
      } else {
        setError("No se encontró un banner activo.");
      }

      setCargando(false);
    }

    iniciar();
  }, [router]);

  function actualizar(campo: keyof Banner, valor: string) {
    if (!banner) return;

    setBanner({
      ...banner,
      [campo]: valor,
    });
  }

  async function guardar() {
    if (!banner) return;

    setGuardando(true);
    setMensaje("");
    setError("");

    const { error } = await supabase
      .from("banner_principal")
      .update({
        etiqueta: banner.etiqueta,
        titulo: banner.titulo,
        descripcion: banner.descripcion,
        boton_texto: banner.boton_texto,
        boton_url: banner.boton_url,
        updated_at: new Date().toISOString(),
      })
      .eq("id", banner.id);

    if (error) {
      setError("No se pudieron guardar los cambios: " + error.message);
    } else {
      setMensaje("¡Banner actualizado correctamente!");
    }

    setGuardando(false);
  }

  if (cargando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Cargando banner...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-10 text-white">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin"
          className="mb-8 inline-block text-sm font-semibold text-emerald-400 hover:text-emerald-300"
        >
          ← Volver al panel de administración
        </Link>

        <header className="mb-8">
          <p className="text-sm font-black uppercase tracking-widest text-emerald-400">
            TRAIN Football
          </p>
          <h1 className="mt-2 text-3xl font-black">
            Banner principal
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Editá los textos y el botón que aparecen en la portada.
            El fondo, el botín y las animaciones se mantienen.
          </p>
        </header>

        {banner && (
          <section className="space-y-6 rounded-2xl border border-white/10 bg-slate-900 p-6">
            <div>
              <label className="mb-2 block text-sm font-bold">
                Etiqueta superior
              </label>
              <input
                value={banner.etiqueta ?? ""}
                onChange={(e) => actualizar("etiqueta", e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                placeholder="TRAIN FOOTBALL"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Título principal
              </label>
              <input
                value={banner.titulo}
                onChange={(e) => actualizar("titulo", e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                placeholder="Título del banner"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Descripción
              </label>
              <textarea
                value={banner.descripcion ?? ""}
                onChange={(e) => actualizar("descripcion", e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                placeholder="Descripción del banner"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Texto del botón
              </label>
              <input
                value={banner.boton_texto ?? ""}
                onChange={(e) => actualizar("boton_texto", e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                placeholder="CONOCÉ MÁS"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Enlace del botón
              </label>
              <input
                value={banner.boton_url ?? ""}
                onChange={(e) => actualizar("boton_url", e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                placeholder="/capacitacion"
              />
            </div>

            <button
              onClick={guardar}
              disabled={guardando}
              className="w-full rounded-xl bg-emerald-500 px-6 py-4 font-black text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {guardando ? "GUARDANDO..." : "GUARDAR CAMBIOS"}
            </button>

            {mensaje && (
              <p className="rounded-xl bg-emerald-500/10 p-4 text-center font-semibold text-emerald-400">
                {mensaje}
              </p>
            )}

            {error && (
              <p className="rounded-xl bg-red-500/10 p-4 text-center text-red-400">
                {error}
              </p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
