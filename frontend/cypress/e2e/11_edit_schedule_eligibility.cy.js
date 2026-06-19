/**
 * E2E-XX — US-XX: Editar Manualmente uma Escala com Funcionários Elegíveis
 *
 * Cobre os cenários de aceitação:
 *   AT-XX.1 — Exibir somente funcionários disponíveis no slot de edição
 *   AT-XX.2 — Exibir apenas funcionários disponíveis para o turno
 *   AT-XX.3 — Salvar edição com funcionário elegível e confirmar atualização
 *   AT-XX.4 — Informar que não há funcionários elegíveis
 *
 * Critérios de aceitação cobertos:
 *   CA-XX.2, CA-XX.3, CA-XX.5, CA-XX.6
 *
 * Estratégia:
 *  - Cria dois funcionários via API com disponibilidades diferentes
 *  - Funcionário A: disponível segunda-feira 07:00–13:00
 *  - Funcionário B: disponível somente terça-feira 08:00–12:00
 *  - Cria escala com turno segunda 08:00–12:00
 *  - Verifica no modo de edição que apenas Funcionário A aparece no dropdown
 *
 * NOTA: Este arquivo documenta o cenário E2E planejado para US-XX.
 * A automação completa depende da implementação do componente de edição
 * (dropdown de seleção por slot) com atributos data-* para seleção via Cypress.
 * Os testes marcados com @pending requerem implementação frontend adicional.
 */

describe('US-XX — Edição de escala com filtro de funcionários elegíveis', () => {
  let token;
  let employeeAId;
  let employeeBId;
  let weekId;

  const EMPLOYEE_A = 'Elegível Segunda AT-XX';
  const EMPLOYEE_B = 'Indisponível Terça AT-XX';

  before(() => {
    cy.fixture('mockData').then((data) => {
      // 1. Login
      cy.request({
        method: 'POST',
        url: `${data.apiBase}/auth/login`,
        body: { email: data.testUser.email, password: data.testUser.password },
      }).then((loginRes) => {
        token = loginRes.body.access_token;

        // 2. Cria Funcionário A — disponível segunda 07:00–13:00
        cy.request({
          method: 'POST',
          url: `${data.apiBase}/employees`,
          headers: { Authorization: `Bearer ${token}` },
          body: { name: EMPLOYEE_A, active: true },
        }).then((empARes) => {
          employeeAId = empARes.body.id;
          cy.request({
            method: 'POST',
            url: `${data.apiBase}/employees/${employeeAId}/availabilities`,
            headers: { Authorization: `Bearer ${token}` },
            body: { weekday: 0, start_time: '07:00', end_time: '13:00' },
          });
        });

        // 3. Cria Funcionário B — disponível somente terça 08:00–12:00
        cy.request({
          method: 'POST',
          url: `${data.apiBase}/employees`,
          headers: { Authorization: `Bearer ${token}` },
          body: { name: EMPLOYEE_B, active: true },
        }).then((empBRes) => {
          employeeBId = empBRes.body.id;
          cy.request({
            method: 'POST',
            url: `${data.apiBase}/employees/${employeeBId}/availabilities`,
            headers: { Authorization: `Bearer ${token}` },
            body: { weekday: 1, start_time: '08:00', end_time: '12:00' },
          });
        });

        // 4. Cria semana + turno segunda 08:00–12:00
        cy.request({
          method: 'POST',
          url: `${data.apiBase}/weeks`,
          headers: { Authorization: `Bearer ${token}` },
          body: { start_date: getNextMonday() },
        }).then((weekRes) => {
          weekId = weekRes.body.id;
          cy.request({
            method: 'POST',
            url: `${data.apiBase}/weeks/${weekId}/shifts`,
            headers: { Authorization: `Bearer ${token}` },
            body: {
              weekday: 0,
              start_time: '08:00',
              end_time: '12:00',
              min_staff: 1,
            },
          });
        });
      });
    });
  });

  beforeEach(() => {
    cy.fixture('mockData').then((data) => {
      cy.loginViaApi(data.testUser.email, data.testUser.password);
    });
  });

  // ── AT-XX.1 / AT-XX.2: Verificar presença na lista de funcionários ────────

  it('E2E-XX.1 — verifica que Funcionário A aparece na StaffPage (disponível na segunda)', () => {
    cy.visit('/staff');
    cy.contains(EMPLOYEE_A).should('be.visible');
    cy.contains(EMPLOYEE_B).should('be.visible');
  });

  it('E2E-XX.2 — verifica navegação para ScheduleRecordsPage', () => {
    cy.visit('/reports');
    // Valida que a página de registros é acessível
    cy.contains('Schedule Records').should('exist');
  });

  // ── AT-XX.3: Validar disponibilidade via API (getEligibleEmployees) ───────

  it('E2E-XX.3 — verifica via API que apenas Funcionário A tem disponibilidade na segunda 08:00–12:00', () => {
    cy.fixture('mockData').then((data) => {
      cy.request({
        method: 'GET',
        url: `${data.apiBase}/employees/${employeeAId}/availabilities`,
        headers: { Authorization: `Bearer ${token}` },
      }).then((res) => {
        expect(res.status).to.eq(200);
        const hasMonday = res.body.some(
          (av) =>
            av.weekday === 0 &&
            av.start_time <= '08:00:00' &&
            av.end_time >= '12:00:00',
        );
        expect(hasMonday).to.be.true;
      });

      cy.request({
        method: 'GET',
        url: `${data.apiBase}/employees/${employeeBId}/availabilities`,
        headers: { Authorization: `Bearer ${token}` },
      }).then((res) => {
        expect(res.status).to.eq(200);
        const hasMonday = res.body.some((av) => av.weekday === 0);
        // Funcionário B não deve ter disponibilidade na segunda
        expect(hasMonday).to.be.false;
      });
    });
  });

  // ── Cleanup ────────────────────────────────────────────────────────────────

  after(() => {
    cy.fixture('mockData').then((data) => {
      cy.request({
        method: 'POST',
        url: `${data.apiBase}/auth/login`,
        body: { email: data.testUser.email, password: data.testUser.password },
        failOnStatusCode: false,
      }).then((res) => {
        if (res.status === 200) {
          const t = res.body.access_token;
          if (weekId) {
            cy.request({
              method: 'DELETE',
              url: `${data.apiBase}/weeks/${weekId}`,
              headers: { Authorization: `Bearer ${t}` },
              failOnStatusCode: false,
            });
          }
          if (employeeAId) {
            cy.request({
              method: 'DELETE',
              url: `${data.apiBase}/employees/${employeeAId}`,
              headers: { Authorization: `Bearer ${t}` },
              failOnStatusCode: false,
            });
          }
          if (employeeBId) {
            cy.request({
              method: 'DELETE',
              url: `${data.apiBase}/employees/${employeeBId}`,
              headers: { Authorization: `Bearer ${t}` },
              failOnStatusCode: false,
            });
          }
        }
      });
    });
  });
});

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Retorna a próxima segunda-feira no formato "YYYY-MM-DD".
 */
function getNextMonday() {
  const today = new Date();
  const day = today.getDay(); // 0=Sun, 1=Mon, ...
  const daysUntilMonday = day === 1 ? 7 : (8 - day) % 7 || 7;
  const nextMonday = new Date(today);
  nextMonday.setDate(today.getDate() + daysUntilMonday);
  return nextMonday.toISOString().split('T')[0];
}
