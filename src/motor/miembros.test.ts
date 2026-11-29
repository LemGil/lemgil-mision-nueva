import { describe, expect, it } from 'vitest';
import { PM_DIEZMO, PM_GRUPO } from '../modelo/catalogo';
import type { DatosMinisterio, Paso } from '../modelo/tipos';
import { escaleraDeMiembro, estaEnElPaso, tarjetasDeMiembros } from './miembros';
import { CASO_2026 } from './casos';

const miembro = (id: string) => CASO_2026.miembros.find((m) => m.id === id)!;

describe('la escalera de Miembros (Grupo → Diezmador → Academia → Ministerio → Hermano Mayor → Liderazgo)', () => {
  it('cada paso se cumple desde su fuente viva', () => {
    const esc = escaleraDeMiembro(CASO_2026, miembro('m7'));
    const porNombre = Object.fromEntries(esc.estados.map((e) => [e.paso.nombre, e.cumplido]));
    expect(porNombre).toEqual({
      Grupo: true, // tiene grupo
      Diezmador: false,
      Academia: true, // estudiante activa
      Ministerio: true, // sirve en Alabanza
      'Hermano Mayor': true, // ES la hermana mayor de p4
      Liderazgo: false,
    });
    expect(esc.actual?.id).toBe(PM_DIEZMO); // su primer paso sin cumplir
  });

  it('Diezmador se cumple por su registro activo en Bien Común', () => {
    const esc = escaleraDeMiembro(CASO_2026, miembro('m12'));
    expect(esc.estados.find((e) => e.paso.id === PM_DIEZMO)?.cumplido).toBe(true);
    expect(esc.actual?.id).toBe(PM_GRUPO);
  });

  it('Liderazgo se cumple por su hito en la ficha', () => {
    const esc = escaleraDeMiembro(CASO_2026, miembro('m11'));
    expect(esc.estados.find((e) => e.paso.nombre === 'Liderazgo')?.cumplido).toBe(true);
  });

  it('«Están en:» filtra por el paso CUMPLIDO', () => {
    expect(estaEnElPaso(CASO_2026, miembro('m7'), 'pm-academia')).toBe(true);
    expect(estaEnElPaso(CASO_2026, miembro('m7'), PM_DIEZMO)).toBe(false);
    expect(estaEnElPaso(CASO_2026, miembro('m7'), 'completa')).toBe(false);
  });
});

describe('el paso que se cumple solo al estar en un Oikos (fuente oikos)', () => {
  const pasoOikos: Paso = {
    id: 'pm-oikos', ambito: 'miembros', nombre: 'Comunión-Oikos', emoji: '📌', orden: 1, fuente: 'oikos',
  };
  const datos: DatosMinisterio = {
    personas: [
      { id: 'p1', nombre: 'Ana', apellidos: 'Paz', grupoIds: ['g-oikos'] },
      { id: 'p2', nombre: 'Beto', apellidos: 'Río', grupoIds: ['g-iglesia'] },
    ],
    conversiones: [],
    miembros: [
      { id: 'm1', personaId: 'p1', estado: 'Activo', fechaIngreso: '2026-01-01' },
      { id: 'm2', personaId: 'p2', estado: 'Activo', fechaIngreso: '2026-01-01' },
    ],
    estudiantes: [], diezmadores: [], aportes: [], beneficiarios: [], hitos: [], asignaciones: [],
    grupos: [
      { id: 'g-oikos', nombre: 'OIKOS ALICIA', tipo: 'Oikos' },
      { id: 'g-iglesia', nombre: 'IGLESIA 120 Y 51', tipo: 'Iglesia' },
    ],
    evangelismos: [], colaboradores: [], aportesRed: [], campanas: [], entregas: [], reuniones: [],
    academias: [], encuentros: [], ministerios: [],
    pasos: [pasoOikos],
  };

  it('se enciende al entrar al Oikos y se apaga al salir de él', () => {
    expect(escaleraDeMiembro(datos, datos.miembros[0]).estados[0].cumplido).toBe(true);
    // Beto está en la Iglesia pero en ningún Oikos: no se cumple.
    expect(escaleraDeMiembro(datos, datos.miembros[1]).estados[0].cumplido).toBe(false);
    const fuera: DatosMinisterio = {
      ...datos,
      personas: [{ ...datos.personas[0], grupoIds: [] }, datos.personas[1]],
    };
    expect(escaleraDeMiembro(fuera, fuera.miembros[0]).estados[0].cumplido).toBe(false);
  });
});

describe('las tarjetas de Miembros', () => {
  it('la foto completa: estados + atributos sobre los Activos', () => {
    expect(tarjetasDeMiembros(CASO_2026)).toEqual({
      activos: 3, inactivos: 1, trasladados: 0, fallecidos: 1, disciplinados: 0,
      enGrupo: 1, diezmadores: 1, enAcademia: 1, sirviendo: 1, hermanoMayor: 1, lideres: 1,
    });
  });

  it('con período, la foto es la cohorte que ingresó en ese año', () => {
    expect(tarjetasDeMiembros(CASO_2026, { ano: 2026 })).toEqual({
      activos: 2, inactivos: 0, trasladados: 0, fallecidos: 0, disciplinados: 0,
      enGrupo: 1, diezmadores: 1, enAcademia: 1, sirviendo: 1, hermanoMayor: 1, lideres: 0,
    });
  });
});
