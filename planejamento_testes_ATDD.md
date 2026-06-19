# Planejamento de Testes Baseado em ATDD — QShift

## 1. Introdução

Este documento apresenta o planejamento de testes baseado em ATDD (*Acceptance Test-Driven Development*) para três histórias de usuário do backlog do projeto QShift.

O objetivo é definir os critérios de aceitação e os testes necessários para verificar se o sistema atende às necessidades do gestor de escalas.

Para cada história são definidos:
- critérios de aceitação
- cenários de teste de aceitação (Given/When/Then)
- testes unitários
- testes de integração
- ferramentas e forma de execução

A estratégia adota a **pirâmide de testes**: maior volume de testes unitários, quantidade intermediária de integração e menor de testes E2E.

---

## 2. Ferramentas Previstas

| Tipo | Ferramenta | Objetivo |
|------|-----------|----------|
| Testes unitários | Vitest + React Testing Library | Validar regras isoladas, funções utilitárias, componentes |
| Integração frontend | Vitest + RTL + MSW | Validar comunicação componentes ↔ API simulada |
| Integração backend | Pytest + FastAPI TestClient | Validar endpoints, regras de negócio, persistência |
| Aceitação / E2E | Cypress | Validar fluxo completo pela perspectiva do gestor |

---

## 3. Estratégia ATDD

Para cada história, os critérios de aceitação são transformados em cenários verificáveis com estrutura:

> **Dado que** [estado inicial]  
> **Quando** [ação do usuário]  
> **Então** [comportamento esperado]

Os cenários principais são automatizados no Cypress. Regras menores são cobertas por testes unitários e de integração.

---

# 4. US-04 — Definir Carga Horária Individual por Funcionário

## História de Usuário

> **Como** gestor de escalas, **eu quero** definir e alterar a carga horária individual de cada funcionário pelo frontend, **para** ajustar jornadas de forma simples e direta.

## Objetivo

Permitir que o gestor registre uma carga horária específica para cada funcionário, evitando que todos sejam tratados com a mesma jornada durante a configuração e geração das escalas.

## Critérios de Aceitação

| ID | Critério |
|----|---------|
| CA-04.1 | O formulário de criação/edição deve possuir campo para carga horária individual |
| CA-04.2 | A carga horária deve aceitar apenas valores numéricos válidos |
| CA-04.3 | O sistema não deve aceitar carga horária negativa ou com caracteres inválidos |
| CA-04.4 | Ao salvar, a carga horária deve ser enviada à API e persistida |
| CA-04.6 | A alteração da carga horária de funcionário existente deve atualizar sem duplicar |
| CA-04.7 | Em caso de erro da API, o sistema deve informar o problema sem perder os dados |

## Cenários de Aceitação

### AT-04.1 — Criar funcionário com carga horária válida

**Dado que** o gestor está na tela de cadastro de funcionário  
**Quando** informa nome, carga horária válida e os demais dados obrigatórios  
**E** confirma o cadastro  
**Então** o sistema deve cadastrar o funcionário  
**E** exibir sua carga horária na lista ou na tela de detalhes

### AT-04.2 — Impedir cadastro com carga horária inválida

**Dado que** o gestor está na tela de edição de funcionário  
**Quando** informa uma carga horária negativa ou com caracteres inválidos  
**E** tenta salvar  
**Então** o sistema não deve concluir o cadastro  
**E** deve exibir mensagem de validação adequada

### AT-04.3 — Editar carga horária de funcionário existente

**Dado que** existe um funcionário cadastrado com carga horária definida  
**Quando** o gestor acessa a edição desse funcionário  
**E** altera sua carga horária e salva  
**Então** a nova carga horária deve ser persistida  
**E** deve ser exibida corretamente ao reabrir o funcionário

## Testes Unitários

| ID | Unidade | Cenário | Resultado Esperado |
|----|---------|---------|-------------------|
| UT-04.1 | Validação de carga horária (handleSave) | Valor numérico positivo (ex: 40) | Não retorna erro; fluxo de salvar prossegue |
| UT-04.3 | Validação de carga horária (handleSave) | Valor negativo (-1) | Exibe erro: "Workload must be a number between 0 and 168" |
| UT-04.4 | Validação de carga horária (handleSave) | Texto ou símbolo não numérico | Exibe erro: "Workload must be a valid number" |
| UT-04.5 | Componente AvailabilityPage | Renderização do campo workload | Campo `input[placeholder="No specific workload"]` está presente e com rótulo adequado |
| UT-04.6 | Componente AvailabilityPage | Envio de valor válido | A função de submissão recebe `weekly_workload_hours` correto no payload |
| UT-04.7 | Componente AvailabilityPage | Tentativa de envio com workload > 168 | Não deve chamar `AvailabilityApi.addNewEmployee`; exibe erro de validação |

> **Contexto de implementação:** A validação já existe em `AvailabilityPage.jsx` (linhas 123–125). Os testes unitários isolam essa lógica usando `vi.mock` em `AvailabilityApi` e `StaffApi`.

## Testes de Integração

### Frontend (Vitest + MSW)

| ID | Integração | Cenário | Resultado Esperado |
|----|-----------|---------|-------------------|
| IT-04.1 | Formulário + StaffApi | Cadastro com workload válido (36h) | Requisição POST `/employees` contém `weekly_workload_hours: 36` |
| IT-04.4 | Tela edição + StaffApi | Atualização do workload | PATCH `/employees/:id` enviado sem duplicar registro |
| IT-04.5 | Formulário + erro de API | Falha na rede ao salvar | UI exibe mensagem de erro; dados do formulário não são perdidos |

### Backend (Pytest + FastAPI TestClient)

> **Nota:** Testes já existem em `tests/integration/test_employees.py`. Os cenários abaixo estão cobertos:

| Teste existente | Linha | O que valida |
|----------------|-------|-------------|
| `test_create_employee_with_weekly_workload_hours` | L38 | POST com `weekly_workload_hours: 36` retorna 201 e persiste o valor |
| `test_create_employee_negative_weekly_workload_hours` | L120 | POST com `weekly_workload_hours: -1` retorna 422 |
| `test_update_employee_weekly_workload_hours` | L275 | PATCH atualiza `weekly_workload_hours` sem criar duplicata |
| `test_update_employee_clears_weekly_workload_hours` | L293 | PATCH com `null` limpa o campo corretamente |

## Aplicação dos Testes

1. **Testes unitários** — `vitest run` no diretório `frontend/`. Isolam a lógica de validação de `handleSave` e a renderização do campo de workload via RTL.
2. **Testes de integração frontend** — `vitest run` com handlers MSW que simulam respostas de sucesso e erro da API.
3. **Testes de integração backend** — `pytest -m integration tests/integration/test_employees.py` usando banco de dados de teste (SQLite in-memory via conftest).
4. **E2E Cypress** — `cypress run --spec "cypress/e2e/03_create_employee.cy.js"`. O arquivo já cria funcionários com workload via fixture `mockData.employees[].workload`.

---

# 5. US-XX — Editar Manualmente uma Escala com Funcionários Elegíveis

## História de Usuário

> **Como** gestor de escalas, **eu quero** editar manualmente a escala visualizando apenas os funcionários válidos e disponíveis para o turno escolhido, **para** evitar a alocação de profissionais com choque de horário.

## Contexto

Durante a edição de uma escala já criada (`ScheduleRecordsPage`), o sistema exibe todos os funcionários como opções para um slot de turno. Isso permite alocar funcionários indisponíveis ou com horários conflitantes. A funcionalidade deve filtrar a lista, apresentando apenas funcionários elegíveis para o turno e dia selecionados.

## Critérios de Aceitação

| ID | Critério |
|----|---------|
| CA-XX.2 | A lista deve considerar a disponibilidade cadastrada para o dia e horário do turno |
| CA-XX.3 | Apenas funcionários com disponibilidade no horário do turno devem ser exibidos |
| CA-XX.5 | Após selecionar funcionário elegível e salvar, a escala deve apresentar o novo funcionário no slot |
| CA-XX.6 | Caso não existam funcionários elegíveis, o sistema deve informar claramente |
| CA-XX.7 | O sistema não deve permitir salvar alocação inválida mesmo se a validação da interface for contornada |

## Cenários de Aceitação

### AT-XX.1 — Exibir somente funcionários disponíveis

**Dado que** existe uma escala criada com um turno em determinado dia e horário  
**E** existem funcionários com disponibilidades diferentes  
**Quando** o gestor abre a edição daquele slot  
**Então** o sistema deve exibir apenas os funcionários disponíveis naquele horário

### AT-XX.2 — Exibir apenas funcionários disponíveis para o turno

**Dado que** existem funcionários com diferentes disponibilidades cadastradas  
**Quando** o gestor abre a edição de um turno específico  
**Então** o sistema deve exibir apenas os funcionários que possuem disponibilidade para aquele dia e horário

### AT-XX.3 — Salvar edição com funcionário elegível

**Dado que** o gestor abriu a edição de um slot com funcionários disponíveis  
**Quando** seleciona um funcionário elegível e salva  
**Então** o sistema deve atualizar a escala e apresentar o funcionário no slot editado

### AT-XX.4 — Não existir funcionário elegível

**Dado que** todos os funcionários estão indisponíveis ou possuem conflito  
**Quando** o gestor tenta editar o slot  
**Então** o sistema deve informar que não há funcionários elegíveis  
**E** não deve permitir concluir uma alocação inválida

## Testes Unitários

| ID | Unidade | Cenário | Resultado Esperado |
|----|---------|---------|-------------------|
| UT-XX.1 | `getEligibleEmployees` | Funcionário disponível no dia e horário do turno | Retorna funcionário na lista de elegíveis |
| UT-XX.2 | `getEligibleEmployees` | Funcionário indisponível no dia do turno | Não retorna o funcionário |
| UT-XX.5 | `getEligibleEmployees` | Lista mista (disponíveis, indisponíveis, conflitantes) | Retorna apenas os elegíveis |
| UT-XX.6 | Componente de seleção | Nenhum funcionário elegível | Exibe mensagem de estado vazio adequada |
| UT-XX.7 | Componente de seleção | Lista de elegíveis presente | Renderiza apenas os nomes elegíveis |

> **Nota de implementação:** A função `getEligibleEmployees(employees, availabilities, shift)` deve ser criada em `src/utils/` para facilitar isolamento e teste.

## Testes de Integração

### Decisão de Arquitetura

> A melhor abordagem é fazer **uma única requisição** buscando a lista de `availabilities` ao carregar `ScheduleRecordsPage` (ou `GeneratedSchedule`), e tratar a filtragem funcionário-turno **no frontend**, evitando perda de latência em cada clique no slot da escala semanal.

### Frontend (Vitest + MSW)

| ID | Integração | Cenário | Resultado Esperado |
|----|-----------|---------|-------------------|
| IT-XX.1 | ScheduleRecordsPage + GET /employees/:id/availabilities | Carregamento de disponibilidades | Lista de elegíveis calculada corretamente no frontend |
| IT-XX.2 | ObjScheduleTable (editMode) + filtragem | Slot aberto em modo edição | Dropdown exibe somente funcionários elegíveis |
| IT-XX.3 | ScheduleRecordsPage + POST /weeks/:id/schedule | Salvar edição com funcionário elegível | Requisição de atualização enviada sem violação de disponibilidade |

### Backend

> **Validação server-side (CA-XX.7):** O endpoint `POST /weeks/:id/schedule` deve rejeitar alocações de funcionários sem disponibilidade no horário do turno, retornando `422`. Esse teste deve ser adicionado em `tests/integration/test_schedule.py`.

## Aplicação dos Testes

1. A regra de filtragem será isolada na função `getEligibleEmployees` (em `src/utils/`), testada com **Vitest**.
2. O componente de edição será testado com **React Testing Library**, verificando as opções do dropdown.
3. Testes de integração frontend usarão **MSW** para simular respostas de disponibilidade da API.
4. **Cypress** automatizará o cenário completo:
   - Criar funcionários com disponibilidades diferentes via API (setup)
   - Criar escala e navegar para `ScheduleRecordsPage`
   - Ativar modo de edição em um slot
   - Verificar que o dropdown exibe apenas funcionários elegíveis
   - Selecionar um funcionário válido e salvar
   - Verificar que o slot foi atualizado

---

# 6. US-13 — Definir Prioridades por Dia para Funcionários

## História de Usuário

> **Como** gestor de escalas, **eu quero** definir prioridades por dia para funcionários específicos, **para** atender necessidades operacionais e preferências individuais.

## Objetivo

Permitir que o gestor registre prioridades associadas a dias específicos para cada funcionário. Essas prioridades devem ser consideradas durante a geração da escala.

## Critérios de Aceitação

| ID | Critério |
|----|---------|
| CA-13.1 | O gestor deve conseguir selecionar um funcionário para configurar prioridades |
| CA-13.2 | O sistema deve permitir definir os dias que ele tem prioridade |
| CA-13.3 | A prioridade escolhida deve pertencer às opções permitidas pelo sistema |
| CA-13.4 | O sistema deve permitir salvar as prioridades configuradas |
| CA-13.5 | Ao reabrir a configuração, as prioridades salvas devem ser exibidas corretamente |
| CA-13.7 | Caso a API retorne erro ao salvar, a interface deve informar o problema |

## Cenários de Aceitação

### AT-13.1 — Definir um dia de prioridade

**Dado que** o gestor acessou a página de edição de um funcionário  
**Quando** seleciona uma prioridade válida para um dia da semana e salva  
**Então** o sistema deve persistir a escolha de dia de prioridade para aquele funcionário

### AT-13.2 — Visualizar prioridades previamente cadastradas

**Dado que** um funcionário possui prioridades definidas  
**Quando** o gestor acessa novamente a tela de prioridades desse funcionário  
**Então** o sistema deve apresentar as prioridades previamente salvas

### AT-13.3 — Alterar dias de prioridade

**Dado que** um funcionário possui prioridades configuradas em vários dias  
**Quando** o gestor altera a prioridade de apenas um dia e salva  
**Então** somente aquela prioridade deve ser modificada; as demais permanecem inalteradas

### AT-13.4 — Tratar falha no salvamento

**Dado que** o gestor alterou prioridades  
**Quando** a API retorna erro durante o salvamento  
**Então** o sistema deve exibir mensagem de erro  
**E** não deve informar falsamente que as alterações foram concluídas

## Testes Unitários

| ID | Unidade | Cenário | Resultado Esperado |
|----|---------|---------|-------------------|
| UT-13.3 | Função de atualização de prioridades | Alterar prioridade de segunda-feira | Atualiza apenas o dia solicitado; demais dias preservados |
| UT-13.4 | Componente de prioridade diária | Renderização | Exibe todos os dias da semana configuráveis |
| UT-13.5 | Componente de prioridade diária | Seleção de prioridade | Atualiza corretamente o estado do dia selecionado |
| UT-13.6 | Componente de prioridade diária | Tentativa de salvar estado inválido | Bloqueia salvamento ou apresenta mensagem de validação |

> **Contexto:** O campo `preferred_weekdays` já existe no modelo de funcionário (backend e frontend).A validação existente em `test_employees.py` (L55–L69) cobre `preferred_weekdays`

## Testes de Integração

### Frontend (Vitest + MSW)

| ID | Integração | Cenário | Resultado Esperado |
|----|-----------|---------|-------------------|
| IT-13.1 | Tela de prioridades + GET /employees/:id | Carregamento da configuração existente | Exibe os dias de prioridades retornadas pela API |
| IT-13.2 | Formulário + PATCH /employees/:id | Salvamento de dias de prioridade válidas | Envia os dados corretos do funcionário e dos dias |
| IT-13.3 | Tela + resposta de sucesso | Alteração concluída | Exibe confirmação e mantém dados atualizados |
| IT-13.4 | Tela + erro da API | Falha ao salvar | Exibe mensagem de erro apropriada |

### Backend (Pytest)

| ID | Integração | Cenário | Resultado Esperado |
|----|-----------|---------|-------------------|
| IT-13.5 | API + banco | PATCH com dias de prioridade em um único dia | Persiste somente a alteração solicitada |
| IT-13.6 | API + banco | PATCH com prioridade inválida | Retorna 422 |
| IT-13.7 | GET /employees/:id | Após PATCH de prioridade | Retorna estrutura de prioridades atualizada |

> **Nota:** Os testes `test_update_employee_preferred_weekdays` e `test_update_employee_clears_preferred_weekdays` em `test_employees.py` (L315–L352) cobrem

## Aplicação dos Testes

1. **Testes unitários** validarão as regras de prioridade e o comportamento isolado dos componentes — `vitest run`.
2. **Testes de integração** usarão **Vitest + RTL + MSW** para simular carregamento e salvamento.
3. **Cypress** realizará o fluxo completo: selecionar funcionário → definir prioridades → salvar → recarregar → verificar persistência.

---

# 7. Plano de Automação no Cypress

Os testes de aceitação serão executados via Cypress. Cada teste cria seus próprios dados ou usa base limpa para evitar dependências entre cenários.

## Arquivos Cypress existentes

| Arquivo | Responsabilidade |
|---------|----------------|
| `01_register.cy.js` | Registro de novo gestor |
| `02_login.cy.js` | Autenticação |
| `03_create_employee.cy.js` | Criação de funcionários com workload e disponibilidade |
| `04_edit_availability.cy.js` | Edição de disponibilidade |
| `05_create_schedule.cy.js` | Criação completa de escala semanal |
| `06_edit_approve_schedule.cy.js` | Edição e aprovação de escala |
| `07_edit_delete_schedule.cy.js` | Edição e exclusão |
| `08_employee_reports.cy.js` | Relatórios de funcionários com validação de dados |

## Fluxos E2E Planejados

| ID | Arquivo sugerido | Fluxo | Status |
|----|-----------------|-------|--------|
| E2E-04.1 | `03_create_employee.cy.js` | Criar funcionário com workload válido e confirmar persistência | ✅ Coberto |
| E2E-04.2 | `03_create_employee.cy.js` (novo it) | Tentar criar com workload inválido e verificar mensagem de validação | 🔲 A implementar |
| E2E-09.1 | `09_employee_priorities.cy.js` (novo) | Configurar o dia de prioridade e confirmar persistência | 🔲 A implementar |
| E2E-09.2 | `09_employee_priorities.cy.js` (novo) | Alterar o dia de prioridade; verificar que demais permanecem | 🔲 A implementar |
| E2E-10.1 | `10_edit_schedule_eligibility.cy.js` (novo) | Abrir edição de slot; verificar que funcionários indisponíveis não aparecem | 🔲 A implementar |
| E2E-10.2 | `10_edit_schedule_eligibility.cy.js` (novo) | Selecionar funcionário elegível, salvar e confirmar atualização da escala | 🔲 A implementar |

## Exemplo de estrutura para E2E-04.2

```javascript
it('deve rejeitar workload inválido e exibir mensagem de erro', () => {
  cy.visit('/availability');
  cy.get('input[placeholder="Enter the name..."]').type('Teste Inválido');
  cy.get('input[placeholder="No specific workload"]').type('-10');
  cy.get('button').contains('Save').click();
  cy.contains('Workload must be a number between 0 and 168').should('be.visible');
  cy.url().should('include', '/availability'); // não navega
});
```

## Exemplo de estrutura para E2E-XX.1

```javascript
it('deve exibir apenas funcionários elegíveis no dropdown de edição', () => {
  // Setup via API: criar funcionários com disponibilidades diferentes
  // Funcionário A: disponível segunda 08:00–12:00
  // Funcionário B: disponível somente terça
  // Criar escala com turno segunda 08:00–12:00

  cy.visit('/schedule-records');
  cy.get('button').contains('Edit').click();
  cy.get('[data-slot="monday-08:00"]').click(); // abre dropdown do slot

  cy.get('[data-employee-option]').should('contain', 'Funcionário A');
  cy.get('[data-employee-option]').should('not.contain', 'Funcionário B');
});
```

---

# 8. Critérios de Conclusão (Definition of Done)

Uma história será considerada pronta para validação quando:

- [ ] Critérios de aceitação definidos e revisados pelo grupo
- [ ] Testes unitários implementados e passando (`vitest run`)
- [ ] Testes de integração backend passando (`pytest -m integration`)
- [ ] Testes de integração frontend passando (`vitest run`)
- [ ] Fluxos principais de aceitação automatizados no Cypress
- [ ] Nenhuma falha conhecida nos critérios de aceitação
- [ ] Código revisado por pelo menos um membro do grupo
- [ ] Funcionalidade integrada e disponível para homologação

---

# 9. Mapeamento Testes × Critérios de Aceitação

| Critério | Teste Unitário | Teste Integração | Cypress E2E |
|---------|---------------|-----------------|-------------|
| CA-04.1 | UT-04.5 | IT-04.1 | E2E-04.1 |
| CA-04.2 | UT-04.1 | IT-04.1 | E2E-04.1 |
| CA-04.3 | UT-04.3, UT-04.4 | — | E2E-04.2 |
| CA-04.4 | UT-04.6 | IT-04.1 | E2E-04.1 |
| CA-04.6 | — | IT-04.4 | — |
| CA-04.7 | UT-04.7 | IT-04.5 | — |
| CA-XX.2 | UT-XX.1, UT-XX.2 | IT-XX.1 | E2E-XX.1 |
| CA-XX.3 | UT-XX.5 | IT-XX.2 | E2E-XX.1 |
| CA-XX.5 | — | IT-XX.3 | E2E-XX.2 |
| CA-XX.6 | UT-XX.6 | — | E2E-XX.1 |
| CA-13.1 | UT-13.4 | IT-13.1 | E2E-13.1 |
| CA-13.2 | UT-13.3 | IT-13.2 | E2E-13.1 |
| CA-13.3 | UT-13.1, UT-13.2 | — | — |
| CA-13.4 | UT-13.6 | IT-13.2 | E2E-13.1 |
| CA-13.5 | — | IT-13.1 | E2E-13.1 |
| CA-13.7 | — | IT-13.4 | — |

---

# 10. Conclusão

O uso de ATDD transforma as necessidades do gestor de escalas em cenários claros e verificáveis antes da finalização das funcionalidades. Os testes deixam de ser uma etapa posterior e passam a **orientar a implementação**.

A combinação de **Vitest + React Testing Library + MSW** (frontend), **Pytest + FastAPI TestClient** (backend) e **Cypress** (E2E) possibilita testar o QShift em todos os níveis da pirâmide:

- **Unitários:** regras isoladas e componentes individuais
- **Integração:** comunicação entre camadas e persistência
- **Aceitação E2E:** fluxos completos executados pelo gestor

Parte significativa dos testes de integração backend já está implementada em `tests/integration/test_employees.py` e `test_availabilities.py`, cobrindo as regras das US-04 e US-13. Os próximos passos são a implementação dos testes unitários frontend e dos novos arquivos Cypress para as histórias US-XX e US-13.
