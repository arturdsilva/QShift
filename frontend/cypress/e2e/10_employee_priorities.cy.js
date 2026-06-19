/**
 * E2E-13 — US-13: Definir Prioridades por Dia para Funcionários
 *
 * Cobre os cenários de aceitação:
 *   AT-13.1 — Definir um dia de prioridade e confirmar persistência
 *   AT-13.2 — Visualizar prioridades previamente cadastradas
 *   AT-13.3 — Alterar dias de prioridade (somente o alterado muda)
 *
 * Critérios de aceitação cobertos:
 *   CA-13.1, CA-13.2, CA-13.4, CA-13.5
 */

describe('US-13 — Prioridades por dia para funcionários', () => {
  let token;
  let employeeId;
  const EMPLOYEE_NAME = 'Funcionário Prioridade E2E';

  before(() => {
    cy.fixture('mockData').then((data) => {
      // Cria o funcionário de teste via API
      cy.request({
        method: 'POST',
        url: `${data.apiBase}/auth/login`,
        body: { email: data.testUser.email, password: data.testUser.password },
      }).then((loginRes) => {
        token = loginRes.body.access_token;
        window.localStorage.setItem('token', token);

        cy.request({
          method: 'POST',
          url: `${data.apiBase}/employees`,
          headers: { Authorization: `Bearer ${token}` },
          body: { name: EMPLOYEE_NAME, active: true },
        }).then((empRes) => {
          employeeId = empRes.body.id;
        });
      });
    });
  });

  beforeEach(() => {
    cy.fixture('mockData').then((data) => {
      cy.loginViaApi(data.testUser.email, data.testUser.password);
    });
  });

  // ── AT-13.1: Definir dia de prioridade e confirmar ────────────────────────

  it('E2E-13.1 — deve salvar prioridade MON e retornar para /staff', () => {
    cy.visit('/staff');

    // Navega para edição do funcionário
    cy.contains(EMPLOYEE_NAME)
      .closest('.mol-employee-card')
      .within(() => {
        cy.get('button').first().click();
      });

    cy.url().should('include', '/availability');

    // Verifica que os botões de dia estão presentes (CA-13.1, CA-13.2)
    cy.get('.mol-employee-profile__weekday-btn').should('have.length', 7);

    // Seleciona segunda-feira (MON)
    cy.contains('button', 'MON').click();
    cy.contains('button', 'MON').should('have.class', 'mol-employee-profile__weekday-btn--selected');

    // Salva (CA-13.4)
    cy.get('button').contains('Save').click();
    cy.url().should('include', '/staff');
  });

  // ── AT-13.2: Visualizar prioridades salvas ao reabrir ─────────────────────

  it('E2E-13.2 — deve exibir prioridade MON previamente salva ao reabrir (CA-13.5)', () => {
    cy.visit('/staff');

    cy.contains(EMPLOYEE_NAME)
      .closest('.mol-employee-card')
      .within(() => {
        cy.get('button').first().click();
      });

    cy.url().should('include', '/availability');

    // MON deve aparecer como selecionado ao reabrir
    cy.contains('button', 'MON').should('have.class', 'mol-employee-profile__weekday-btn--selected');
  });

  // ── AT-13.3: Alterar apenas um dia; demais permanecem ─────────────────────

  it('E2E-13.3 — deve alterar somente WED sem afetar MON (CA-13.2, CA-13.5)', () => {
    cy.visit('/staff');

    cy.contains(EMPLOYEE_NAME)
      .closest('.mol-employee-card')
      .within(() => {
        cy.get('button').first().click();
      });

    cy.url().should('include', '/availability');

    // Adiciona WED como segundo dia de prioridade
    cy.contains('button', 'WED').click();
    cy.contains('button', 'WED').should('have.class', 'mol-employee-profile__weekday-btn--selected');

    // MON continua selecionado
    cy.contains('button', 'MON').should('have.class', 'mol-employee-profile__weekday-btn--selected');

    cy.get('button').contains('Save').click();
    cy.url().should('include', '/staff');

    // Reabre para verificar ambos os dias
    cy.contains(EMPLOYEE_NAME)
      .closest('.mol-employee-card')
      .within(() => {
        cy.get('button').first().click();
      });

    cy.url().should('include', '/availability');
    cy.contains('button', 'MON').should('have.class', 'mol-employee-profile__weekday-btn--selected');
    cy.contains('button', 'WED').should('have.class', 'mol-employee-profile__weekday-btn--selected');

    // TUE, THU, FRI, SAT, SUN não devem estar selecionados
    ['TUE', 'THU', 'FRI', 'SAT', 'SUN'].forEach((day) => {
      cy.contains('button', day).should(
        'not.have.class',
        'mol-employee-profile__weekday-btn--selected',
      );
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
        if (res.status === 200 && employeeId) {
          cy.request({
            method: 'DELETE',
            url: `${data.apiBase}/employees/${employeeId}`,
            headers: { Authorization: `Bearer ${res.body.access_token}` },
            failOnStatusCode: false,
          });
        }
      });
    });
  });
});
