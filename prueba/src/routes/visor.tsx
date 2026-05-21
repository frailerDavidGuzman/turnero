import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { store, useStore } from "@/lib/turnos-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Maximize2, Minimize2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/visor")({ component: VisorPage });

function VisorPage() {
  const s = useStore();
  const actual = s.getActual();
  const pendientes = s.getTurnos().filter((t) => t.estado === "pendiente");
  const recientes = s.getTurnos().filter((t) => t.estado === "atendiendo" || t.estado === "atendido")
    .sort((a, b) => (b.atendidoAt ?? 0) - (a.atendidoAt ?? 0)).slice(0, 6);
  const [now, setNow] = useState<Date | null>(null);
  const [fs, setFs] = useState(false);

  useEffect(() => {
    setNow(new Date());
    const i = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(i);
  }, []);

  const toggleFs = () => {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen(); setFs(true); }
    else { document.exitFullscreen(); setFs(false); }
  };

  const repetir = () => {
    if (!actual) return;
    try {
      const u = new SpeechSynthesisUtterance(`${actual.persona.nombre}, pasar a la caja ${actual.cajero}`);
      u.lang = "es-ES";
      window.speechSynthesis.speak(u);
    } catch {}
  };

  return (
    <div className="min-h-[calc(100vh-4rem)]" style={{ background: "var(--gradient-hero)" }}>
      <div className="container mx-auto px-4 py-8 text-primary-foreground">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] opacity-70">Atención al Cliente</p>
            <h1 className="text-2xl font-bold md:text-3xl">Visor de Turnos</h1>
          </div>
          <div className="text-right">
            <p className="text-2xl font-mono font-bold tabular-nums min-h-[2rem]" suppressHydrationWarning>
              {now ? now.toLocaleTimeString("es-CO") : ""}
            </p>
            <p className="text-xs opacity-70" suppressHydrationWarning>
              {now ? now.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" }) : ""}
            </p>
          </div>
        </div>

        <Card className="mb-6 overflow-hidden border-white/10 bg-white/5 backdrop-blur-xl text-primary-foreground animate-scale-in">
          <CardContent className="p-8 md:p-14 text-center">
            {actual ? (
              <div key={actual.id} className="animate-fade-in">
                <p className="text-xs uppercase tracking-[0.4em] opacity-70">Turno actual</p>
                <p className="my-4 text-7xl md:text-[10rem] font-black leading-none tracking-tight" style={{ textShadow: "0 0 60px oklch(0.7 0.18 255 / 0.6)" }}>
                  {actual.codigo}
                </p>
                <p className="mb-6 text-2xl md:text-4xl font-bold tracking-tight">
                  {actual.persona.nombre}
                </p>
                <div className="mx-auto grid max-w-md grid-cols-2 gap-3 md:gap-6">
                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-xs uppercase opacity-70">Caja</p>
                    <p className="text-3xl md:text-5xl font-bold">{actual.cajero}</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-xs uppercase opacity-70">Trámite</p>
                    <p className="text-sm md:text-base font-semibold leading-tight mt-2">{actual.tramiteNombre}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-10 opacity-70">
                <p className="text-xs uppercase tracking-[0.4em]">Esperando</p>
                <p className="mt-4 text-4xl md:text-6xl font-bold">— — —</p>
                <p className="mt-2">Ningún turno en atención</p>
              </div>
            )}
            <div className="mt-6 flex justify-center gap-2">
              {actual && (
                <Button variant="secondary" size="sm" onClick={repetir}>
                  <Volume2 className="mr-2 h-4 w-4" /> Repetir llamado
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={toggleFs}>
                {fs ? <Minimize2 className="mr-2 h-4 w-4" /> : <Maximize2 className="mr-2 h-4 w-4" />}
                {fs ? "Salir" : "Pantalla completa"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-white/10 bg-white/5 backdrop-blur text-primary-foreground">
            <CardHeader><CardTitle className="text-base">Últimos llamados</CardTitle></CardHeader>
            <CardContent>
              {recientes.length ? (
                <ul className="divide-y divide-white/10">
                  {recientes.map((t) => (
                    <li key={t.id} className="flex items-center justify-between py-2.5">
                      <span className="text-xl font-bold">{t.codigo}</span>
                      <span className="text-sm opacity-80">Caja {t.cajero}</span>
                      <span className="text-xs opacity-60">{t.tramiteNombre}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="py-4 text-sm opacity-70">Sin historial.</p>}
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-white/5 backdrop-blur text-primary-foreground">
            <CardHeader><CardTitle className="text-base">En espera ({pendientes.length})</CardTitle></CardHeader>
            <CardContent>
              {pendientes.length ? (
                <div className="flex flex-wrap gap-2">
                  {pendientes.slice(0, 16).map((t) => (
                    <span key={t.id} className="rounded-lg bg-white/10 px-3 py-1.5 text-sm font-semibold">{t.codigo}</span>
                  ))}
                </div>
              ) : <p className="py-4 text-sm opacity-70">No hay turnos en espera.</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
