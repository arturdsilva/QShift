/**
 * E2E-04.2 — US-04: Rejeitar workload inválido
 *
 * Cenário adicionado ao fluxo de criação de funcionários (03_create_employee.cy.js)
 * Corresponde a AT-04.2 do planejamento ATDD.
 *
 * Testa os critérios de aceitação:
 *   CA-04.3 — sistema não aceita carga horária negativa ou com caracteres inválidos
 */

describe('US-04 — Validação de workload inválido na criação de funcionário', () => {
  beforeEach(() => {
    cy.fixture('mockData').then((data) => {
      cy.loginViaApi(data.testUser.email, data.testUser.password);
    });
  });

  // ── AT-04.2: workload negativo → exibe mensagem de validação ─────────────

  it('E2E-04.2a — deve rejeitar workload negativo e exibir mensagem de validação', () => {
    cy.visit('/availability');

    // Preenche um nome válido
    cy.get('input[placeholder="Enter the name..."]').type('Funcionário Inválido');

    // Informa workload negativo
    cy.get('input[placeholder="No specific workload"]').type('-10');

    // Tenta salvar
    cy.get('button').contains('Save').click();

    // Deve exibir a mensagem de erro de validação
    cy.contains('Workload must be a number between 0 and 168').should('be.visible');

    // Não deve navegar para outra rota
    cy.url().should('include', '/availability');
  });

  // ── AT-04.2: workload com texto → exibe mensagem de validação ─────────────

  it('E2E-04.2b — deve rejeitar workload com texto não numérico', () => {
    cy.visit('/availability');

    cy.get('input[placeholder="Enter the name..."]').type('Funcionário Texto');
    cy.get('input[placeholder="No specific workload"]').type('abc');

    cy.get('button').contains('Save').click();

    cy.contains('Workload must be a valid number').should('be.visible');
    cy.url().should('include', '/availability');
  });

  // ── CA-04.2: workload > 168 → exibe mensagem de validação ─────────────────

  it('E2E-04.2c — deve rejeitar workload acima de 168 horas', () => {
    cy.visit('/availability');

    cy.get('input[placeholder="Enter the name..."]').type('Funcionário 200h');
    cy.get('input[placeholder="No specific workload"]').type('200');

    cy.get('button').contains('Save').click();

    cy.contains('Workload must be a number between 0 and 168').should('be.visible');
    cy.url().should('include', '/availability');
  });

  // ── CA-04.2: workload = 0 deve ser aceito (valor limite) ──────────────────

  it('E2E-04.2d — deve aceitar workload = 0 como válido', () => {
    cy.visit('/availability');

    cy.get('input[placeholder="Enter the name..."]').type('Funcionário Zero');
    cy.get('input[placeholder="No specific workload"]').type('0');

    cy.get('button').contains('Save').click();

    // Não deve exibir erro de validação de workload
    cy.contains('Workload must be a number between 0 and 168').should('not.exist');
    cy.contains('Workload must be a valid number').should('not.exist');

    // Confirma que navegou (criação bem-sucedida)
    cy.url().should('include', '/staff');

    // Cleanup: remove o funcionário criado
    cy.fixture('mockData').then((data) => {
      cy.request({
        method: 'POST',
        url: `${data.apiBase}/auth/login`,
        body: { email: data.testUser.email, password: data.testUser.password },
        failOnStatusCode: false,
      }).then((res) => {
        if (res.status === 200) {
          cy.deleteEmployeeByNameViaApi('Funcionário Zero', res.body.access_token);
        }
      });
    });
  });
});
