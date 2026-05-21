import { useEffect, useState, type ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Lock, LogOut } from "lucide-react";
import { toast } from "sonner";

// Contraseñas por caja (caja 0 = panel general). Se pueden ajustar aquí.
const PASSWORDS: Record<string, string> = {
  panel: "cajas123",
  "1": "caja1",
  "2": "caja2",
  "3": "caja3",
  "4": "caja4",
  "5": "caja5",
};

const STORAGE_PREFIX = "turnero_caja_auth_v1:";

export function CajaAuthGate({
  scope,
  title,
  description,
  children,
}: {
  scope: string; // "panel" | "1".."5"
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [pass, setPass] = useState("");

  useEffect(() => {
    try {
      setAuthed(sessionStorage.getItem(STORAGE_PREFIX + scope) === "1");
    } catch {}
    setReady(true);
  }, [scope]);

  const logout = () => {
    try { sessionStorage.removeItem(STORAGE_PREFIX + scope); } catch {}
    setAuthed(false);
    setPass("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pass === PASSWORDS[scope]) {
      try { sessionStorage.setItem(STORAGE_PREFIX + scope, "1"); } catch {}
      setAuthed(true);
      toast.success("Acceso autorizado");
    } else {
      toast.error("Contraseña incorrecta");
    }
  };

  if (!ready) return null;

  if (!authed) {
    return (
      <div className="container mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4">
        <Card className="w-full shadow-[var(--shadow-elegant)] animate-scale-in">
          <CardHeader className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-3">
              <Label>Contraseña</Label>
              <Input type="password" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" />
              <Button type="submit" className="w-full">Ingresar</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <div className="container mx-auto flex justify-end px-4 pt-4">
        <Button variant="ghost" size="sm" onClick={logout}>
          <LogOut className="mr-2 h-4 w-4" /> Cerrar sesión
        </Button>
      </div>
      {children}
    </>
  );
}
