import { createFileRoute, Link } from "@tanstack/react-router";
import { store, useStore, type Turno } from "@/lib/turnos-store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCheck, UserRound, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { CajaAuthGate } from "@/components/CajaAuthGate";

export const Route = createFileRoute("/cajeros")({ component: CajerosPage });

const CAJAS = [1, 2, 3, 4, 5] as const;

function CajerosPage() {
  return (
    <CajaAuthGate
      scope="panel"
      title="Panel de Cajas"
      description="Acceso restringido. Contraseña por defecto: cajas123"
    >
      <div className="container mx-auto px-4 py-10">
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold tracking-tight">Panel de Cajas</h1>
          <p className="text-muted-foreground">Cada caja llama el siguiente turno desde su tarjeta. Abre la vista individual para ver los datos completos del usuario.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {CAJAS.map((n) => <CajaCard key={n} numero={n} />)}
        </div>
      </div>
    </CajaAuthGate>
  );
}

function CajaCard({ numero }: { numero: number }) {
  const s = useStore();
  const turnos = s.getTurnos();
  const atendiendo = turnos.find((t) => t.cajero === numero && t.estado === "atendiendo");
  const pendientesGen = turnos.filter((t) => t.estado === "pendiente" && !t.codigo.startsWith("P")).length;
  const pendientesPQRS = turnos.filter((t) => t.estado === "pendiente" && t.codigo.startsWith("P")).length;
  const atendidosHoy = turnos.filter((t) => t.cajero === numero && t.estado === "atendido").length;

  const llamar = (cola: "general" | "pqrs") => {
    if (atendiendo) {
      toast.warning("Finaliza el turno actual antes de llamar otro");
      return;
    }
    const t = store.llamarSiguiente(numero, cola);
    if (!t) toast.info(`No hay turnos ${cola === "pqrs" ? "PQRS" : "generales"} pendientes`);
    else toast.success(`Llamando a ${t.persona.nombre}`);
  };

  const finalizar = () => {
    store.finalizarCajero(numero);
    toast.success(`Turno finalizado`);
  };

  return (
    <Card className="overflow-hidden shadow-[var(--shadow-soft)] animate-slide-up">
      <CardHeader className="border-b border-border bg-card">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg" style={{ background: "var(--gradient-primary)" }}>
              <UserRound className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <CardTitle>Caja {numero}</CardTitle>
              <CardDescription>Atendidos hoy: {atendidosHoy}</CardDescription>
            </div>
          </div>
          <EstadoBadge atendiendo={!!atendiendo} />
        </div>
      </CardHeader>
      <CardContent className="p-5">
        <div className="rounded-xl border-2 border-dashed border-border bg-accent/20 p-5 text-center min-h-[140px] flex flex-col justify-center">
          {atendiendo ? (
            <TurnoActual t={atendiendo} />
          ) : (
            <>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Sin turno</p>
              <p className="mt-1 text-4xl font-bold text-muted-foreground/60">— — —</p>
            </>
          )}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button onClick={() => llamar("general")} className="font-semibold" disabled={!!atendiendo}>
            <Bell className="mr-2 h-4 w-4" /> General ({pendientesGen})
          </Button>
          <Button onClick={() => llamar("pqrs")} variant="secondary" disabled={!!atendiendo}>
            <Bell className="mr-2 h-4 w-4" /> PQRS ({pendientesPQRS})
          </Button>
        </div>
        {atendiendo && (
          <Button onClick={finalizar} variant="outline" className="mt-2 w-full">
            <CheckCheck className="mr-2 h-4 w-4" /> Finalizar atención
          </Button>
        )}
        <Link to="/caja/$numero" params={{ numero: String(numero) }} className="mt-2 block">
          <Button variant="ghost" className="w-full text-primary">
            <ExternalLink className="mr-2 h-4 w-4" /> Abrir vista individual
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

function TurnoActual({ t }: { t: Turno }) {
  return (
    <div className="animate-scale-in">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">Atendiendo</p>
      <p className="my-1 text-5xl font-black" style={{ background: "var(--gradient-primary)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
        {t.codigo}
      </p>
      <p className="text-sm font-medium">{t.tramiteNombre}</p>
      <p className="text-xs text-muted-foreground">{t.persona.nombre}</p>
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
