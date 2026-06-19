/**
 * Testes Unitários — getEligibleEmployees (US-XX)
 *
 * Cobre:
 *  UT-XX.1 — funcionário disponível no dia e horário do turno → retorna na lista
 *  UT-XX.2 — funcionário indisponível no dia do turno → NÃO retorna
 *  UT-XX.5 — lista mista → retorna apenas os elegíveis
 *  UT-XX.6 — lista vazia de elegíveis
 */
import { describe, it, expect } from 'vitest';
import { getEligibleEmployees, timeToMinutes } from './eligibleEmployees.js';

// ── helpers de dados ──────────────────────────────────────────────────────────

const empA = { id: 'emp-a', name: 'Alice' };
const empB = { id: 'emp-b', name: 'Bruno' };
const empC = { id: 'emp-c', name: 'Carlos' };

// Turno de segunda-feira (weekday 0), 08:00–12:00
const shiftMondayMorning = { weekday: 0, start_time: '08:00', end_time: '12:00' };

// Turno de terça-feira (weekday 1), 14:00–18:00
const shiftTuesdayAfternoon = { weekday: 1, start_time: '14:00', end_time: '18:00' };

// ── timeToMinutes ─────────────────────────────────────────────────────────────

describe('timeToMinutes', () => {
  it('converte "08:00" para 480 minutos', () => {
    expect(timeToMinutes('08:00')).toBe(480);
  });

  it('converte "00:00" para 0', () => {
    expect(timeToMinutes('00:00')).toBe(0);
  });

  it('converte "23:59" para 1439', () => {
    expect(timeToMinutes('23:59')).toBe(1439);
  });

  it('converte "HH:MM:SS" ignorando segundos', () => {
    expect(timeToMinutes('09:00:00')).toBe(540);
  });
});

// ── getEligibleEmployees ──────────────────────────────────────────────────────

describe('getEligibleEmployees — UT-XX.1: funcionário disponível no turno', () => {
  it('retorna funcionário cuja disponibilidade cobre exatamente o turno', () => {
    const availabilities = [
      { employee_id: 'emp-a', weekday: 0, start_time: '08:00', end_time: '12:00' },
    ];
    const result = getEligibleEmployees([empA], availabilities, shiftMondayMorning);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('emp-a');
  });

  it('retorna funcionário cuja disponibilidade é mais ampla que o turno', () => {
    const availabilities = [
      { employee_id: 'emp-a', weekday: 0, start_time: '06:00', end_time: '14:00' },
    ];
    const result = getEligibleEmployees([empA], availabilities, shiftMondayMorning);
    expect(result).toHaveLength(1);
  });
});

describe('getEligibleEmployees — UT-XX.2: funcionário indisponível no turno', () => {
  it('não retorna funcionário disponível em dia diferente', () => {
    // empB disponível somente terça, mas turno é segunda
    const availabilities = [
      { employee_id: 'emp-b', weekday: 1, start_time: '08:00', end_time: '12:00' },
    ];
    const result = getEligibleEmployees([empB], availabilities, shiftMondayMorning);
    expect(result).toHaveLength(0);
  });

  it('não retorna funcionário com horário que não cobre o turno', () => {
    // disponível segunda 10:00–12:00, mas turno começa às 08:00
    const availabilities = [
      { employee_id: 'emp-b', weekday: 0, start_time: '10:00', end_time: '12:00' },
    ];
    const result = getEligibleEmployees([empB], availabilities, shiftMondayMorning);
    expect(result).toHaveLength(0);
  });

  it('não retorna funcionário sem nenhuma disponibilidade cadastrada', () => {
    const result = getEligibleEmployees([empB], [], shiftMondayMorning);
    expect(result).toHaveLength(0);
  });
});

describe('getEligibleEmployees — UT-XX.5: lista mista', () => {
  it('retorna apenas os funcionários elegíveis de uma lista mista', () => {
    const availabilities = [
      // empA disponível segunda 08:00–12:00 → elegível
      { employee_id: 'emp-a', weekday: 0, start_time: '07:00', end_time: '13:00' },
      // empB disponível somente terça → inelegível para shiftMondayMorning
      { employee_id: 'emp-b', weekday: 1, start_time: '08:00', end_time: '12:00' },
      // empC disponível segunda mas janela menor → inelegível
      { employee_id: 'emp-c', weekday: 0, start_time: '09:00', end_time: '12:00' },
    ];
    const result = getEligibleEmployees(
      [empA, empB, empC],
      availabilities,
      shiftMondayMorning,
    );
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('emp-a');
  });

  it('retorna múltiplos funcionários quando todos são elegíveis', () => {
    const availabilities = [
      { employee_id: 'emp-a', weekday: 0, start_time: '08:00', end_time: '12:00' },
      { employee_id: 'emp-c', weekday: 0, start_time: '06:00', end_time: '14:00' },
    ];
    const result = getEligibleEmployees(
      [empA, empC],
      availabilities,
      shiftMondayMorning,
    );
    expect(result).toHaveLength(2);
  });
});

describe('getEligibleEmployees — UT-XX.6: nenhum funcionário elegível', () => {
  it('retorna lista vazia quando todos estão indisponíveis', () => {
    const availabilities = [
      { employee_id: 'emp-a', weekday: 1, start_time: '08:00', end_time: '12:00' },
      { employee_id: 'emp-b', weekday: 2, start_time: '08:00', end_time: '12:00' },
    ];
    const result = getEligibleEmployees(
      [empA, empB],
      availabilities,
      shiftMondayMorning,
    );
    expect(result).toHaveLength(0);
    expect(result).toEqual([]);
  });

  it('retorna lista vazia quando employees é vazio', () => {
    const result = getEligibleEmployees([], [], shiftMondayMorning);
    expect(result).toHaveLength(0);
  });
});

describe('getEligibleEmployees — suporte ao sentinel 23:59:59', () => {
  it('trata disponibilidade até "23:59:59" como fim do dia', () => {
    const shiftNight = { weekday: 0, start_time: '20:00', end_time: '23:59' };
    const availabilities = [
      { employee_id: 'emp-a', weekday: 0, start_time: '18:00', end_time: '23:59:59' },
    ];
    const result = getEligibleEmployees([empA], availabilities, shiftNight);
    expect(result).toHaveLength(1);
  });
});

describe('getEligibleEmployees — entradas nulas/inválidas', () => {
  it('retorna [] quando employees é null', () => {
    expect(getEligibleEmployees(null, [], shiftMondayMorning)).toEqual([]);
  });

  it('retorna [] quando availabilities é null', () => {
    expect(getEligibleEmployees([empA], null, shiftMondayMorning)).toEqual([]);
  });

  it('retorna [] quando shift é null', () => {
    expect(getEligibleEmployees([empA], [], null)).toEqual([]);
  });
});
