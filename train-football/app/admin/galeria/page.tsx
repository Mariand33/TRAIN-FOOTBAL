"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../supabase";

type Foto = {
  id: string;
  titulo: string;
  descripcion: string | null;
  imagen_url: string;
  orden: number;
  activo: boolean;
};

export default function GaleriaPage() {
  const router = useRouter();
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  async function cargarFotos() {
    const { data, error } = await supabase
      .from("campus_fotos")
      .select("*")
      .order("orden", { ascending: true });

    if (error) {
      setMensaje(error.message);
      return;
    }

    setFotos((data || []) as Foto[]);
  }

  useEffect(() => {
    async function iniciar() {
      const { data } = await supabase.auth.getSession();

      if (!data.session) {
        router.replace("/admin/login");
        return;
      }

      await cargarFotos();
      setCargando(false);
    }

    iniciar();
  }, [router]);

  async function subirFoto(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!archivo || !titulo.trim()) {
      setMensaje("Ingresá un título y seleccioná una foto.");
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
      setMensaje("Usá una imagen JPG, PNG o WEBP.");
      return;
    }

    setGuardando(true);
    setMensaje("");

    try {
      const { data: sesion } = await supabase.auth.getSession();

      if (!sesion.session) {
        router.replace("/admin/login");
        return;
      }

      const extension = archivo.name.split(".").pop()?.toLowerCase() || "jpg";
      const ruta = `galeria/${crypto.randomUUID()}.${extension}`;

      const { error: subida } = await supabase.storage
        .from("campus-staff")
        .upload(ruta, archivo, {
          contentType: archivo.type,
          upsert: false,
        });

      if (subida) throw subida;

      const { data: url } = supabase.storage
        .from("campus-staff")
        .getPublicUrl(ruta);

      const { error } = await supabase.from("campus_fotos").insert({
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || null,
        imagen_url: url.publicUrl,
        orden: fotos.length + 1,
        activo: true,
        creado_por: sesion.session.user.id,
      });

      if (error) throw error;

      setTitulo("");
      setDescripcion("");
      setArchivo(null);
      e.currentTarget.reset();

      setMensaje("¡Fotografía publicada correctamente!");
      await cargarFotos();
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "Error al subir la foto.");
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(foto: Foto) {
    const { error } = await supabase
      .from("campus_fotos")
      .update({ activo: !foto.activo })
      .eq("id", foto.id);

    if (error) setMensaje(error.message);
    else await cargarFotos();
  }

  async function eliminarFoto(foto: Foto) {
    if (!confirm(`¿Eliminar "${foto.titulo}" de la galería?`)) return;

    const { error } = await supabase
      .from("campus_fotos")
      .delete()
      .eq("id", foto.id);

    if (error) setMensaje(error.message);
    else {
      setMensaje("Registro eliminado. El archivo original se conserva.");
      await cargarFotos();
    }
  }

  if (cargando) {
    return <main className="min-h-screen bg-slate-950 p-10 text-white">Verificando acceso...</main>;
  }

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-10 text-white md:px-10">
      <div className="mx-auto max-w-5xl">
        <button
          onClick={() => router.push("/admin")}
          className="mb-6 text-sm text-violet-300 hover:text-violet-200"
        >
          ← Volver al panel
        </button>

        <h1 className="text-3xl font-black">Galería del Campus</h1>
        <p className="mt-2 text-gray-400">
          Subí fotografías de los entrenamientos y elegí cuáles mostrar en la web.
        </p>

        <form
          onSubmit={subirFoto}
          className="mt-8 space-y-4 rounded-2xl border border-white/10 bg-white/5 p-6"
        >
          <h2 className="text-xl font-bold">Subir nueva fotografía</h2>

          <div>
            <label className="mb-2 block text-sm text-gray-300">Título</label>
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              required
              placeholder="Ej.: Entrenamiento de verano"
              className="w-full rounded-lg border border-white/15 bg-slate-900 px-4 py-3 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Descripción (opcional)
            </label>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              rows={3}
              placeholder="Contanos brevemente qué actividad se realizó."
              className="w-full rounded-lg border border-white/15 bg-slate-900 px-4 py-3 text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">Fotografía</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(e) => setArchivo(e.target.files?.[0] || null)}
              className="block w-full text-sm text-gray-300 file:mr-4 file:rounded-lg file:border-0 file:bg-violet-600 file:px-4 file:py-2 file:font-bold file:text-white"
            />
            <p className="mt-2 text-xs text-gray-500">Formatos permitidos: JPG, PNG y WEBP.</p>
          </div>

          <button
            type="submit"
            disabled={guardando}
            className="rounded-lg bg-violet-600 px-6 py-3 font-bold text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {guardando ? "Subiendo fotografía..." : "Subir y publicar"}
          </button>

          {mensaje && (
            <p className="text-sm text-violet-200">{mensaje}</p>
          )}
        </form>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Fotografías cargadas</h2>
          <p className="mt-1 text-sm text-gray-400">
            Las fotos activas aparecen en la galería pública de la web.
          </p>

          {fotos.length === 0 ? (
            <p className="mt-6 rounded-xl bg-white/5 p-6 text-gray-400">
              Todavía no hay fotografías cargadas.
            </p>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {fotos.map((foto) => (
                <article
                  key={foto.id}
                  className="overflow-hidden rounded-xl border border-white/10 bg-white/5"
                >
                  <img
                    src={foto.imagen_url}
                    alt={foto.titulo}
                    className="h-52 w-full object-cover"
                  />
                  <div className="space-y-3 p-4">
                    <div>
                      <h3 className="font-bold">{foto.titulo}</h3>
                      {foto.descripcion && (
                        <p className="mt-1 text-sm text-gray-400">
                          {foto.descripcion}
                        </p>
                      )}
                    </div>

                    <p className={`text-xs font-bold ${foto.activo ? "text-green-400" : "text-amber-400"}`}>
                      {foto.activo ? "PUBLICADA" : "OCULTA"}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => cambiarEstado(foto)}
                        className="rounded-lg bg-slate-700 px-3 py-2 text-xs font-bold hover:bg-slate-600"
                      >
                        {foto.activo ? "Ocultar" : "Publicar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminarFoto(foto)}
                        className="rounded-lg bg-red-900/70 px-3 py-2 text-xs font-bold hover:bg-red-800"
                      >
                        Eliminar registro
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
