import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { store, useStore, type Persona } from "@/lib/turnos-store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Ticket, CheckCircle2, Clock, Printer, User } from "lucide-react";

export const Route = createFileRoute("/")({ component: RegistroPage });

const schema = z.object({
  nombre: z.string().trim().min(3, "Nombre requerido").max(100),
  identificacion: z.string().trim().min(4, "Identificación requerida").max(20).regex(/^[0-9A-Za-z-]+$/, "Solo letras, números y guiones"),
  celular: z.string().trim().min(7, "Celular requerido").max(15).regex(/^[0-9+\s-]+$/, "Solo números"),
  email: z.string().trim().email("Correo inválido").max(120),
  genero: z.string().min(1, "Selecciona el género"),
  edad: z.string().regex(/^\d+$/, "Edad inválida").refine((v) => +v >= 1 && +v <= 120, "Edad fuera de rango"),
  tramiteId: z.string().min(1, "Selecciona el trámite"),
});
type FormValues = z.infer<typeof schema>;

function RegistroPage() {
  const s = useStore();
  const tramites = s.getTramites();
  const [turnoGenerado, setTurnoGenerado] = useState<ReturnType<typeof store.crearTurno> | null>(null);
  const navigate = useNavigate();

  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { nombre: "", identificacion: "", celular: "", email: "", genero: "", edad: "", tramiteId: "" },
  });

  const onSubmit = (values: FormValues) => {
    const persona: Persona = {
      nombre: values.nombre, identificacion: values.identificacion, celular: values.celular,
      email: values.email, genero: values.genero, edad: values.edad,
    };
    const turno = store.crearTurno(persona, values.tramiteId);
    setTurnoGenerado(turno);
    toast.success(`Turno ${turno.codigo} generado`);
    reset();
  };

  return (
    <div className="container mx-auto px-4 py-10">
      <section className="mb-10 animate-fade-in text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-success animate-pulse" /> Sistema activo
        </div>
        <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
          Sistema de <span className="bg-clip-text text-transparent" style={{ backgroundImage: "var(--gradient-primary)" }}>Turnos Digital</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Registra tus datos y obtén tu turno al instante. Atención profesional y organizada.
        </p>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-[var(--shadow-soft)] animate-slide-up">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><User className="h-5 w-5 text-primary" /> Datos del Solicitante</CardTitle>
            <CardDescription>Completa el formulario para generar tu turno</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2">
              <Field label="Nombre completo" error={errors.nombre?.message}>
                <Input placeholder="Juan Pérez" {...register("nombre")} />
              </Field>
              <Field label="Identificación" error={errors.identificacion?.message}>
                <Input placeholder="1234567890" {...register("identificacion")} />
              </Field>
              <Field label="Celular" error={errors.celular?.message}>
                <Input placeholder="+57 300 000 0000" {...register("celular")} />
              </Field>
              <Field label="Correo electrónico" error={errors.email?.message}>
                <Input type="email" placeholder="correo@ejemplo.com" {...register("email")} />
              </Field>
              <Field label="Género" error={errors.genero?.message}>
                <Select value={watch("genero")} onValueChange={(v) => setValue("genero", v, { shouldValidate: true })}>
                  <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="masculino">Masculino</SelectItem>
                    <SelectItem value="femenino">Femenino</SelectItem>
                    <SelectItem value="otro">Otro</SelectItem>
                    <SelectItem value="prefiero-no-decir">Prefiero no decir</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Edad" error={errors.edad?.message}>
                <Input type="number" min={1} max={120} placeholder="30" {...register("edad")} />
              </Field>
              <div className="md:col-span-2">
                <Field label="Tipo de trámite" error={errors.tramiteId?.message}>
                  <Select value={watch("tramiteId")} onValueChange={(v) => setValue("tramiteId", v, { shouldValidate: true })}>
                    <SelectTrigger><SelectValue placeholder="Selecciona el trámite" /></SelectTrigger>
                    <SelectContent>
                      {tramites.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.nombre} {t.esPQRS && "· Fila independiente"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <div className="md:col-span-2 flex flex-col sm:flex-row gap-3 pt-2">
                <Button type="submit" disabled={isSubmitting} className="flex-1 h-11 text-base font-semibold shadow-[var(--shadow-soft)]">
                  <Ticket className="mr-2 h-5 w-5" /> Generar turno
                </Button>
                <Button type="button" variant="outline" className="h-11" onClick={() => navigate({ to: "/visor" })}>
                  Ver pantalla principal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-[var(--shadow-soft)] animate-slide-up">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5 text-primary" /> En espera</CardTitle>
            <CardDescription>Turnos pendientes de atención</CardDescription>
          </CardHeader>
          <CardContent>
            <PendientesList />
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!turnoGenerado} onOpenChange={(o) => !o && setTurnoGenerado(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-success" /> ¡Turno generado!</DialogTitle>
            <DialogDescription>Guarda tu número y espera a ser llamado.</DialogDescription>
          </DialogHeader>
          {turnoGenerado && (
            <div id="turno-print" className="mt-2 rounded-xl border-2 border-dashed border-primary/40 bg-accent/30 p-6 text-center">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Tu turno</p>
              <p className="my-2 text-6xl font-black tracking-tight" style={{ background: "var(--gradient-primary)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {turnoGenerado.codigo}
              </p>
              <p className="text-sm font-medium">{turnoGenerado.tramiteNombre}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(turnoGenerado.hora).toLocaleString("es-CO")}
              </p>
              <p className="mt-3 text-xs text-muted-foreground">{turnoGenerado.persona.nombre}</p>
            </div>
          )}
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" /> Imprimir
            </Button>
            <Button className="flex-1" onClick={() => setTurnoGenerado(null)}>Listo</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function PendientesList() {
  const s = useStore();
  const pendientes = s.getTurnos().filter((t) => t.estado === "pendiente").slice(0, 8);
  if (!pendientes.length) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No hay turnos pendientes.</p>;
  }
  return (
    <ul className="space-y-2">
      {pendientes.map((t) => (
        <li key={t.id} className="flex items-center justify-between rounded-lg border border-border bg-card/50 p-3 animate-fade-in">
          <div>
            <p className="font-bold text-primary">{t.codigo}</p>
            <p className="text-xs text-muted-foreground line-clamp-1">{t.tramiteNombre}</p>
          </div>
          <span className="text-xs text-muted-foreground">{new Date(t.hora).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</span>
        </li>
      ))}
    </ul>
  );
}
