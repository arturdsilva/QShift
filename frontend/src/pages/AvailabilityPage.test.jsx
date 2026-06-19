/**
 * Testes Unitários — AvailabilityPage (US-04)
 *
 * Cobre:
 *  UT-04.1 — valor numérico positivo (ex: 40) → não retorna erro
 *  UT-04.3 — valor negativo (-1) → erro "Workload must be a number between 0 and 168"
 *  UT-04.4 — texto não numérico → erro "Workload must be a valid number"
 *  UT-04.5 — campo workload presente e com placeholder correto
 *  UT-04.6 — submissão envia weekly_workload_hours correto no payload
 *  UT-04.7 — workload > 168 → não chama addNewEmployee; exibe erro de validação
 *
 * Também cobre cenários da US-13 (preferred_weekdays) via MolEmployeeProfile:
 *  UT-13.4 — todos os dias da semana estão presentes
 *  UT-13.5 — seleção de um dia atualiza o estado
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AvailabilityPage from './AvailabilityPage.jsx';

// ── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('../services/api.js', () => ({
  AvailabilityApi: {
    addNewEmployee: vi.fn(),
    getAvailabilityEmployee: vi.fn(),
    replaceAllAvailabilities: vi.fn(),
  },
  StaffApi: {
    updateEmployeeData: vi.fn(),
    deleteEmployee: vi.fn(),
  },
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

import { AvailabilityApi, StaffApi } from '../services/api.js';

// ── Helper ───────────────────────────────────────────────────────────────────

function renderAvailabilityPage({
  selectEditEmployee = null,
  setSelectEditEmployee = vi.fn(),
  isLoading = false,
  setIsLoading = vi.fn(),
} = {}) {
  return render(
    <MemoryRouter>
      <AvailabilityPage
        selectEditEmployee={selectEditEmployee}
        setSelectEditEmployee={setSelectEditEmployee}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
      />
    </MemoryRouter>,
  );
}

// ── UT-04.5: campo workload presente ─────────────────────────────────────────

describe('AvailabilityPage — UT-04.5: campo workload presente', () => {
  it('deve renderizar o campo workload com o placeholder correto', () => {
    renderAvailabilityPage();
    const workloadInput = screen.getByPlaceholderText('No specific workload');
    expect(workloadInput).toBeInTheDocument();
  });

  it('deve renderizar o rótulo "Weekly Workload (hours)"', () => {
    renderAvailabilityPage();
    expect(screen.getByText(/Weekly Workload/i)).toBeInTheDocument();
  });
});

// ── UT-04.1: valor numérico positivo → sem erro ────────────────────────────

describe('AvailabilityPage — UT-04.1: valor numérico positivo válido', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    AvailabilityApi.addNewEmployee.mockResolvedValue({ id: 'new-id' });
    AvailabilityApi.replaceAllAvailabilities.mockResolvedValue([]);
  });

  it('não deve exibir mensagem de erro ao informar workload = 40', async () => {
    renderAvailabilityPage();
    fireEvent.change(screen.getByPlaceholderText('Enter the name...'), {
      target: { value: 'Funcionário Válido' },
    });
    fireEvent.change(screen.getByPlaceholderText('No specific workload'), {
      target: { value: '40' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(
        screen.queryByText(/Workload must be a number between 0 and 168/i),
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/Workload must be a valid number/i)).not.toBeInTheDocument();
    });
  });
});

// ── UT-04.3: valor negativo → erro de range ────────────────────────────────

describe('AvailabilityPage — UT-04.3: valor negativo exibe erro de range', () => {
  it('deve exibir "Workload must be a number between 0 and 168" para workload = -1', async () => {
    renderAvailabilityPage();
    fireEvent.change(screen.getByPlaceholderText('Enter the name...'), {
      target: { value: 'Funcionário X' },
    });
    fireEvent.change(screen.getByPlaceholderText('No specific workload'), {
      target: { value: '-1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Workload must be a number between 0 and 168'),
      ).toBeInTheDocument();
    });
  });
});

// ── UT-04.4: texto não numérico → erro ────────────────────────────────────

describe('AvailabilityPage — UT-04.4: texto não numérico exibe erro', () => {
  it('deve exibir "Workload must be a valid number" para texto "abc"', async () => {
    renderAvailabilityPage();
    fireEvent.change(screen.getByPlaceholderText('Enter the name...'), {
      target: { value: 'Funcionário Y' },
    });
    fireEvent.change(screen.getByPlaceholderText('No specific workload'), {
      target: { value: 'abc' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(screen.getByText('Workload must be a valid number')).toBeInTheDocument();
    });
  });
});

// ── UT-04.7: workload > 168 → não chama API ──────────────────────────────

describe('AvailabilityPage — UT-04.7: workload > 168 bloqueia API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('não deve chamar AvailabilityApi.addNewEmployee quando workload = 200', async () => {
    renderAvailabilityPage();
    fireEvent.change(screen.getByPlaceholderText('Enter the name...'), {
      target: { value: 'Funcionário Z' },
    });
    fireEvent.change(screen.getByPlaceholderText('No specific workload'), {
      target: { value: '200' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(AvailabilityApi.addNewEmployee).not.toHaveBeenCalled();
    });
    expect(
      screen.getByText('Workload must be a number between 0 and 168'),
    ).toBeInTheDocument();
  });
});

// ── UT-04.6: payload correto com weekly_workload_hours ────────────────────

describe('AvailabilityPage — UT-04.6: payload enviado com weekly_workload_hours correto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    AvailabilityApi.addNewEmployee.mockResolvedValue({ id: 'created-id' });
    AvailabilityApi.replaceAllAvailabilities.mockResolvedValue([]);
  });

  it('deve enviar weekly_workload_hours = 36 no payload de criação', async () => {
    renderAvailabilityPage();
    fireEvent.change(screen.getByPlaceholderText('Enter the name...'), {
      target: { value: 'Funcionário 36h' },
    });
    fireEvent.change(screen.getByPlaceholderText('No specific workload'), {
      target: { value: '36' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(AvailabilityApi.addNewEmployee).toHaveBeenCalledWith(
        expect.objectContaining({ weekly_workload_hours: 36 }),
      );
    });
  });
});

// ── US-13 / UT-13.4: todos os dias da semana presentes ───────────────────

describe('AvailabilityPage — UT-13.4: dias da semana configuráveis', () => {
  it('deve renderizar botões para todos os 7 dias da semana', () => {
    renderAvailabilityPage();
    const dayLabels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    dayLabels.forEach((label) => {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    });
  });
});

// ── US-13 / UT-13.5: seleção de dia atualiza estado ─────────────────────

describe('AvailabilityPage — UT-13.5: seleção de dia de prioridade', () => {
  it('deve marcar o dia MON ao clicar no botão correspondente', () => {
    renderAvailabilityPage();
    const monBtn = screen.getByRole('button', { name: 'MON' });
    fireEvent.click(monBtn);
    expect(monBtn).toHaveClass('mol-employee-profile__weekday-btn--selected');
  });

  it('deve desmarcar o dia MON ao clicar duas vezes', () => {
    renderAvailabilityPage();
    const monBtn = screen.getByRole('button', { name: 'MON' });
    fireEvent.click(monBtn);
    fireEvent.click(monBtn);
    expect(monBtn).not.toHaveClass('mol-employee-profile__weekday-btn--selected');
  });
});
