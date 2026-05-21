import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { store, useStore } from "@/lib/turnos-store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Lock, Plus, RotateCcw, Trash2, BarChart3, Search } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";

export const Route = createFileRoute("/admin")({ component: AdminPage });

const ADMIN_PASS = "admin123";

function AdminPage() {
  const [auth, setAuth] = useState(false);
  const [pass, setPass] = useState("");

  if (!auth) {
    return (
      <div className="container mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4">
        <Card className="w-full shadow-[var(--shadow-elegant)] animate-scale-in">
          <CardHeader className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <CardTitle>Panel Administrativo</CardTitle>
            <CardDescription>Acceso restringido. Contraseña por defecto: <code className="rounded bg-muted px-1.5 py-0.5">admin123</code></CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); if (pass === ADMIN_PASS) setAuth(true); else toast.error("Contraseña incorrecta"); }} className="space-y-3">
              <Label>Contraseña</Label>
              <Input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" />
              <Button type="submit" className="w-full">Ingresar</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <AdminContent />;
}

function AdminContent() {
  const s = useStore();
  const tramites = s.getTramites();
  const turnos = s.getTurnos();
  const [nuevo, setNuevo] = useState("");
  const [esPQRS, setEsPQRS] = useState(false);
  const [q, setQ] = useState("");

  const stats = useMemo(() => {
    const atendidos = turnos.filter((t) => t.estado === "atendido");
    const porCajero = [1, 2, 3, 4, 5].map((n) => ({
      cajero: `Caja ${n}`,
      atendidos: atendidos.filter((t) => t.cajero === n).length,
    }));
    return {
      total: turnos.length,
      atendidos: atendidos.length,
      pendientes: turnos.filter((t) => t.estado === "pendiente").length,
      enCurso: turnos.filter((t) => t.estado === "atendiendo").length,
      porCajero,
    };
  }, [turnos]);

  const historial = turnos
    .filter((t) => {
      if (!q) return true;
      const k = q.toLowerCase();
      return t.codigo.toLowerCase().includes(k) || t.persona.nombre.toLowerCase().includes(k) || t.persona.identificacion.toLowerCase().includes(k);
    })
    .sort((a, b) => b.hora - a.hora);

  const agregar = () => {
    if (nuevo.trim().length < 3) return toast.error("Nombre muy corto");
    store.addTramite(nuevo.trim(), esPQRS);
    setNuevo(""); setEsPQRS(false);
    toast.success("Trámite agregado");
  };

  const reiniciar = () => {
    if (!confirm("¿Reiniciar todos los turnos del día? Esta acción no se puede deshacer.")) return;
    store.reiniciar();
    toast.success("Turnos reiniciados");
  };

  return (
    <div className="container mx-auto px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Panel Administrativo</h1>
          <p className="text-muted-foreground">Gestiona trámites, turnos y estadísticas.</p>
        </div>
        <Button variant="destructive" onClick={reiniciar}>
          <RotateCcw className="mr-2 h-4 w-4" /> Reiniciar día
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total turnos" value={stats.total} />
        <Stat label="Atendidos" value={stats.atendidos} accent="success" />
        <Stat label="En atención" value={stats.enCurso} accent="warning" />
        <Stat label="En espera" value={stats.pendientes} accent="primary" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="shadow-[var(--shadow-soft)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5 text-primary" /> Atendidos por caja</CardTitle>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.porCajero}>
                <XAxis dataKey="cajero" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Bar dataKey="atendidos" fill="var(--primary)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-[var(--shadow-soft)]">
          <CardHeader>
            <CardTitle>Tipos de trámite</CardTitle>
            <CardDescription>Agrega o elimina trámites del sistema.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <Input placeholder="Nuevo trámite" value={nuevo} onChange={(e) => setNuevo(e.target.value)} />
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={esPQRS} onCheckedChange={setEsPQRS} /> Fila PQRS
              </label>
              <Button onClick={agregar}><Plus className="mr-2 h-4 w-4" /> Agregar</Button>
            </div>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {tramites.map((t) => (
                <li key={t.id} className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{t.nombre}</span>
                    {t.esPQRS && <Badge variant="secondary">PQRS</Badge>}
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => { store.removeTramite(t.id); toast.success("Eliminado"); }}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-[var(--shadow-soft)]">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Historial de atención</CardTitle>
              <CardDescription>Todos los turnos del día.</CardDescription>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9 w-64" placeholder="Buscar nombre, ID, turno..." value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Turno</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Identificación</TableHead>
                <TableHead>Trámite</TableHead>
                <TableHead>Caja</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Hora</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {historial.length ? historial.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-bold text-primary">{t.codigo}</TableCell>
                  <TableCell>{t.persona.nombre}</TableCell>
                  <TableCell className="text-muted-foreground">{t.persona.identificacion}</TableCell>
                  <TableCell>{t.tramiteNombre}</TableCell>
                  <TableCell>{t.cajero ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={t.estado === "atendido" ? "secondary" : t.estado === "atendiendo" ? "default" : "outline"}>
                      {t.estado}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">{new Date(t.hora).toLocaleTimeString("es-CO")}</TableCell>
                </TableRow>
              )) : (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Sin registros.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: "primary" | "success" | "warning" }) {
  const color = accent === "success" ? "text-success" : accent === "warning" ? "text-warning" : accent === "primary" ? "text-primary" : "text-foreground";
  return (
    <Card className="shadow-[var(--shadow-soft)] animate-scale-in">
      <CardContent className="p-5">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className={`mt-2 text-4xl font-bold tabular-nums ${color}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
