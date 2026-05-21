// Turnero store: persists turnos and config in localStorage.
// Emits a custom event so all open tabs/components stay in sync.

import { useEffect, useState } from "react";

export type Tramite = { id: string; nombre: string; esPQRS?: boolean };

export type Persona = {
  nombre: string;
  identificacion: string;
  celular: string;
  email: string;
  genero: string;
  edad: string;
};

export type Turno = {
  id: string;
  codigo: string; // A001, P001
  tramiteId: string;
  tramiteNombre: string;
  persona: Persona;
  hora: number;
  estado: "pendiente" | "atendiendo" | "atendido";
  cajero?: number;
  atendidoAt?: number;
};

const KEY_TURNOS = "turnero_turnos_v1";
const KEY_TRAMITES = "turnero_tramites_v1";
const KEY_COUNTERS = "turnero_counters_v1";
const KEY_CURRENT = "turnero_actual_v1";
const EVT = "turnero:update";

const DEFAULT_TRAMITES: Tramite[] = [
  { id: "runt", nombre: "Inscripción RUNT" },
  { id: "lic-primera", nombre: "Licencia por primera vez" },
  { id: "lic-renov", nombre: "Renovación de licencia" },
  { id: "traspaso", nombre: "Traspaso" },
  { id: "dup-placa", nombre: "Duplicado de placa" },
  { id: "dup-lic", nombre: "Duplicado de licencia" },
  { id: "pqrs", nombre: "PQRS", esPQRS: true },
];

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent(EVT));
}

export const store = {
  getTramites(): Tramite[] {
    const t = read<Tramite[]>(KEY_TRAMITES, DEFAULT_TRAMITES);
    if (!t.length) {
      write(KEY_TRAMITES, DEFAULT_TRAMITES);
      return DEFAULT_TRAMITES;
    }
    return t;
  },
  addTramite(nombre: string, esPQRS = false) {
    const list = store.getTramites();
    const id = nombre.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now();
    list.push({ id, nombre, esPQRS });
    write(KEY_TRAMITES, list);
  },
  removeTramite(id: string) {
    const list = store.getTramites().filter((t) => t.id !== id);
    write(KEY_TRAMITES, list);
  },
  getTurnos(): Turno[] {
    return read<Turno[]>(KEY_TURNOS, []);
  },
  getActual(): Turno | null {
    return read<Turno | null>(KEY_CURRENT, null);
  },
  crearTurno(persona: Persona, tramiteId: string): Turno {
    const tramite = store.getTramites().find((t) => t.id === tramiteId);
    if (!tramite) throw new Error("Trámite no encontrado");
    const counters = read<{ A: number; P: number }>(KEY_COUNTERS, { A: 0, P: 0 });
    const isPQRS = !!tramite.esPQRS;
    const prefix = isPQRS ? "P" : "A";
    const next = (isPQRS ? counters.P : counters.A) + 1;
    if (isPQRS) counters.P = next;
    else counters.A = next;
    write(KEY_COUNTERS, counters);
    const codigo = `${prefix}${String(next).padStart(3, "0")}`;
    const turno: Turno = {
      id: crypto.randomUUID(),
      codigo,
      tramiteId,
      tramiteNombre: tramite.nombre,
      persona,
      hora: Date.now(),
      estado: "pendiente",
    };
    const turnos = store.getTurnos();
    turnos.push(turno);
    write(KEY_TURNOS, turnos);
    return turno;
  },
  llamarSiguiente(cajero: number, cola: "general" | "pqrs"): Turno | null {
    const turnos = store.getTurnos();
    const idx = turnos.findIndex((t) => {
      if (t.estado !== "pendiente") return false;
      const isPQRS = t.codigo.startsWith("P");
      return cola === "pqrs" ? isPQRS : !isPQRS;
    });
    if (idx === -1) return null;
    const turno = turnos[idx];
    turno.estado = "atendiendo";
    turno.cajero = cajero;
    turno.atendidoAt = Date.now();
    write(KEY_TURNOS, turnos);
    write(KEY_CURRENT, turno);
    // play voice
    try {
      const u = new SpeechSynthesisUtterance(
        `${turno.persona.nombre}, pasar a la caja ${cajero}`,
      );
      u.lang = "es-ES";
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch {}
    return turno;
  },
  finalizarCajero(cajero: number) {
    const turnos = store.getTurnos();
    const t = turnos.find((x) => x.cajero === cajero && x.estado === "atendiendo");
    if (t) {
      t.estado = "atendido";
      write(KEY_TURNOS, turnos);
    }
  },
  reiniciar() {
    write(KEY_TURNOS, []);
    write(KEY_COUNTERS, { A: 0, P: 0 });
    write(KEY_CURRENT, null);
  },
  subscribe(cb: () => void) {
    const handler = () => cb();
    window.addEventListener(EVT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(EVT, handler);
      window.removeEventListener("storage", handler);
    };
  },
};

export function useStore() {
  const [, setTick] = useState(0);
  useEffect(() => store.subscribe(() => setTick((t) => t + 1)), []);
  return store;
}
