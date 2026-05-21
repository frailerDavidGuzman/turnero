import { createFileRoute, Link } from "@tanstack/react-router";
import { store, useStore, type Turno } from "@/lib/turnos-store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCheck, UserRound, ArrowLeft, Volume2, Mail, Phone, IdCard } from "lucide-react";
import { toast } from "sonner";
import { CajaAuthGate } from "@/components/CajaAuthGate";

export const Route = createFileRoute("/caja/$numero")({ component: CajaIndividualWrapper });

function CajaIndividualWrapper() {
  const { numero } = Route.useParams();
  return (
    <CajaAuthGate
      scope={numero}
      title={`Acceso Caja ${numero}`}
      description={`Contraseña por defecto: caja${numero}`}
    >
      <CajaIndividual />
    </CajaAuthGate>
  );
}

function CajaIndividual() {
  const { numero } = Route.useParams();
  const n = Number(numero);
  const s = useStore();

  if (!Number.isFinite(n) || n < 1 || n > 5) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Caja no válida.</p>
        <Link to="/cajeros" className="text-primary underline">Volver al panel</Link>
      </div>
    );
  }

  const turnos = s.getTurnos();
  const atendiendo = turnos.find((t) => t.cajero === n && t.estado === "atendiendo");
  const pendientesGen = turnos.filter((t) => t.estado === "pendiente" && !t.codigo.startsWith("P")).length;
  const pendientesPQRS = turnos.filter((t) => t.estado === "pendiente" && t.codigo.startsWith("P")).length;
  const atendidosHoy = turnos.filter((t) => t.cajero === n && t.estado === "atendido");

  const llamar = (cola: "general" | "pqrs") => {
    if (atendiendo) return toast.warning("Finaliza el turno actual antes de llamar otro");
    const t = store.llamarSiguiente(n, cola);
    if (!t) toast.info(`No hay turnos ${cola === "pqrs" ? "PQRS" : "generales"} pendientes`);
    else toast.success(`Llamando a ${t.persona.nombre}`);
  };

  const finalizar = () => {
    store.finalizarCajero(n);
    toast.success("Turno finalizado");
  };

  const repetir = () => {
    if (!atendiendo) return;
    try {
      const u = new SpeechSynthesisUtterance(`${atendiendo.persona.nombre}, pasar a la caja ${n}`);
      u.lang = "es-ES";
      window.speechSynthesis.speak(u);
    } catch {}
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between animate-fade-in">
        <div className="flex items-center gap-3">
          <Link to="/cajeros">
            <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Vista individual</p>
            <h1 className="text-3xl font-bold tracking-tight">Caja {n}</h1>
          </div>
        </div>
        <EstadoBadge atendiendo={!!atendiendo} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-[var(--shadow-soft)] animate-scale-in">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2"><UserRound className="h-5 w-5 text-primary" /> Usuario en atención</CardTitle>
            <CardDescription>Información del turno actual asignado a esta caja</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {atendiendo ? (
              <UsuarioDetalle t={atendiendo} caja={n} />
            ) : (
              <div className="rounded-xl border-2 border-dashed border-border bg-accent/20 p-12 text-center">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Sin turno asignado</p>
                <p className="mt-2 text-5xl font-bold text-muted-foreground/60">— — —</p>
                <p className="mt-3 text-sm text-muted-foreground">Llama el siguiente turno para comenzar.</p>
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button onClick={() => llamar("general")} className="font-semibold" disabled={!!atendiendo}>
                <Bell className="mr-2 h-4 w-4" /> General ({pendientesGen})
              </Button>
              <Button onClick={() => llamar("pqrs")} variant="secondary" disabled={!!atendiendo}>
                <Bell className="mr-2 h-4 w-4" /> PQRS ({pendientesPQRS})
              </Button>
            </div>
            {atendiendo && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button onClick={repetir} variant="outline">
                  <Volume2 className="mr-2 h-4 w-4" /> Repetir llamado
                </Button>
                <Button onClick={finalizar} variant="default">
                  <CheckCheck className="mr-2 h-4 w-4" /> Finalizar atención
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-[var(--shadow-soft)] animate-slide-up">
          <CardHeader>
            <CardTitle>Mi día</CardTitle>
            <CardDescription>Estadística de esta caja</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl bg-accent/30 p-5 text-center">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Atendidos</p>
              <p className="mt-1 text-5xl font-black text-primary">{atendidosHoy.length}</p>
            </div>
            <div className="mt-4">
              <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Últimos atendidos</p>
              {atendidosHoy.length ? (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {atendidosHoy.slice(-6).reverse().map((t) => (
                    <li key={t.id} className="flex items-center justify-between p-2.5 text-sm">
                      <span className="font-semibold text-primary">{t.codigo}</span>
                      <span className="line-clamp-1 max-w-[60%] text-right text-muted-foreground">{t.persona.nombre}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-4 text-center text-xs text-muted-foreground">Aún sin atenciones.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function UsuarioDetalle({ t, caja }: { t: Turno; caja: number }) {
  return (
    <div className="animate-fade-in">
      <div className="flex flex-col items-center text-center md:flex-row md:items-start md:text-left md:gap-6">
        <div className="rounded-2xl px-6 py-4" style={{ background: "var(--gradient-primary)" }}>
          <p className="text-xs uppercase tracking-wider text-primary-foreground/80">Turno</p>
          <p className="text-5xl font-black text-primary-foreground">{t.codigo}</p>
          <p className="mt-1 text-xs text-primary-foreground/80">Caja {caja}</p>
        </div>
        <div className="mt-4 md:mt-0 flex-1">
          <p className="text-2xl font-bold tracking-tight">{t.persona.nombre}</p>
          <p className="text-sm text-muted-foreground">{t.tramiteNombre}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <InfoRow icon={IdCard} label="Identificación" value={t.persona.identificacion} />
            <InfoRow icon={Phone} label="Celular" value={t.persona.celular} />
            <InfoRow icon={Mail} label="Correo" value={t.persona.email} />
            <InfoRow icon={UserRound} label="Edad / Género" value={`${t.persona.edad} · ${t.persona.genero}`} />
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-border bg-card/50 p-3">
      <Icon className="mt-0.5 h-4 w-4 text-primary" />
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function EstadoBadge({ atendiendo }: { atendiendo: boolean }) {
  return atendiendo ? (
    <Badge className="bg-warning text-foreground"><span className="mr-1.5 h-2 w-2 rounded-full bg-foreground animate-pulse" />Atendiendo</Badge>
  ) : (
    <Badge variant="secondary" className="bg-success/15 text-success border-success/30"><span className="mr-1.5 h-2 w-2 rounded-full bg-success" />Disponible</Badge>
  );
}
