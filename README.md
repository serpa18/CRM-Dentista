# Dra. Israely Borges · CRM Harmonização Orofacial

![PHP](https://img.shields.io/badge/PHP-8%2B-777BB4?style=flat-square&logo=php&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=1A1A1A)
![PWA](https://img.shields.io/badge/PWA-Installable-593825?style=flat-square)
![Google Calendar](https://img.shields.io/badge/Google%20Calendar-OAuth%202.0-4285F4?style=flat-square&logo=googlecalendar&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-BF9F78?style=flat-square)

Sistema web completo de **CRM, prontuário clínico, agenda integrada, gestão de estoque e controle financeiro** desenvolvido sob medida para clínicas de **Harmonização Orofacial**. Projetado com foco em simplicidade operacional, instalação rápida em qualquer hospedagem PHP (sem necessidade de banco de dados externo) e experiência mobile instalável como **PWA**.

---

## Capturas de Tela

> *Todas as imagens abaixo utilizam dados fictícios de demonstração.*

### Painel Hoje (Visão Geral)
![Painel Hoje do CRM](docs/screenshots/02-painel-hoje.png)

| Funil de Leads (Kanban) | Pacientes & Radar de Reativação |
| :---: | :---: |
| ![Funil de Leads](docs/screenshots/03-funil-kanban.png) | ![Pacientes e Reativação](docs/screenshots/04-pacientes.png) |

| Agenda Semanal + Google Calendar | Controle de Estoque |
| :---: | :---: |
| ![Agenda da Clínica](docs/screenshots/05-agenda.png) | ![Controle de Estoque](docs/screenshots/06-estoque.png) |

| Financeiro & Controle de Gastos | Tela de Login |
| :---: | :---: |
| ![Financeiro e Controle de Gastos](docs/screenshots/07-financeiro.png) | ![Tela de Login](docs/screenshots/01-login.png) |

| Orçamento / Plano Personalizado (Público) | Pré-Anamnese Digital (Público) |
| :---: | :---: |
| ![Orçamento Público](docs/screenshots/08-orcamento-publico.png) | ![Pré-Anamnese Digital](docs/screenshots/09-anamnese-publica.png) |

---

## Principais Funcionalidades

- **Painel "Hoje" & Lembretes Inteligentes**
  - Acompanhamento automático de pós-operatório, retornos de revisão, janelas de manutenção/reativação e aniversariantes.
  - Templates personalizáveis de mensagens para WhatsApp com preenchimento dinâmico (`{nome}`, `{procedimento}`, `{data}`, `{hora}`, `{retorno}`, `{link}`).
- **Funil de Leads (Kanban)**
  - 6 etapas de acompanhamento: *Novo Lead*, *Em Conversa*, *Avaliação Agendada*, *Orçamento Enviado*, *Fechado* e *Perdido*.
  - Histórico de notas por lead e conversão direta em paciente.
- **Prontuário de Pacientes & Sessões**
  - Cadastro completo, histórico de procedimentos, valores, datas de revisão/manutenção e notas clínicas.
  - Importação em lote de pacientes e suporte à importação de histórico Clinicorp.
- **Pré-Anamnese Digital Pública (`anamnese.html`)**
  - Link único e tokenizado por paciente para preenchimento direto pelo celular antes da consulta.
- **Orçamentos / Planos Personalizados (`orcamento.html`)**
  - Propostas compartilháveis com detalhamento de procedimentos, condições de pagamento e aprovação pelo paciente.
- **Galeria Clínica (Antes & Depois)**
  - Upload e exibição segura de fotos clínicas através de endpoint autenticado na API.
- **Agenda & Integração Google Calendar**
  - Agendamento interno com sincronização bidirecional via **OAuth 2.0** (`google-callback.php`).
  - Exportação individual de eventos em formato `.ics`.
- **Controle de Estoque de Insumos**
  - Cadastro de produtos/insumos, ajustes de entrada/saída, alertas de estoque baixo e vinculação ao custo dos procedimentos.
- **Gestão Financeira**
  - Registro de receitas de sessões, despesas fixas/variáveis, duplicação mensal de contas recorrentes e cálculo de margem líquida.
- **Multi-usuário & Configurações**
  - Gerenciamento de administradores, troca de senha, personalização da clínica, procedimentos, prazos de retorno e templates.
- **Progressive Web App (PWA)**
  - Manifest e Service Worker (`manifest.json` + `sw.js`) para instalação na tela inicial de smartphones e tablets.

---

## Stack & Arquitetura

- **Backend:** PHP 8+ com persistência em arquivos JSON com lock exclusivo (`LOCK_EX`), sem dependência de MySQL/PostgreSQL.
- **Frontend:** HTML5, CSS3 customizado (design editorial) e JavaScript puro modularizado (`app.js`, `modals.js`, `inventory-finance.js`).
- **Integrações:** Google Calendar API (OAuth 2.0) e geração de links WhatsApp / arquivos `.ics`.
- **Tipografia:** `Cormorant Garamond` e `Plus Jakarta Sans` (Google Fonts).

---

## Estrutura de Pastas

```text
.
├── api.php                    # API REST (autenticação, CRM, agenda, estoque, financeiro e uploads)
├── google-callback.php        # Callback OAuth 2.0 da integração com Google Calendar
├── index.html                 # Aplicação principal (SPA / PWA)
├── anamnese.html              # Formulário público de pré-anamnese digital (tokenizado)
├── orcamento.html             # Visualização pública de orçamento / plano personalizado
├── manifest.json              # Manifesto PWA
├── sw.js                      # Service Worker PWA
├── .htaccess                  # Regras Apache e proteção de diretórios
├── assets/
│   ├── css/styles.css         # Estilos da interface
│   ├── js/app.js              # Core da aplicação, navegação e renderização
│   ├── js/modals.js           # Modais e formulários (leads, pacientes, sessões, agenda)
│   ├── js/inventory-finance.js# Módulos de estoque e financeiro
│   └── img/                   # Logo e ícones do app/PWA
├── data/
│   ├── .htaccess              # Bloqueia acesso HTTP direto aos JSONs
│   ├── admins.example.json    # Modelo de usuários administradores (demo)
│   └── crm.example.json       # Modelo inicial de configurações, procedimentos e templates
└── uploads/
    ├── .htaccess              # Bloqueia execução/listagem direta de arquivos enviados
    └── photos/.gitkeep        # Pasta para fotos clínicas (ignorada pelo Git)
```

---

## Como Rodar Localmente

### Pré-requisitos
- PHP 8.0 ou superior (com extensões `json` e `curl` habilitadas).

### Passo a passo

1. Clone o repositório:
   ```bash
   git clone https://github.com/serpa18/crm-dra-israely.git
   cd crm-dra-israely
   ```

2. Crie os arquivos locais de dados a partir dos modelos:
   ```bash
   cp data/admins.example.json data/admins.json
   cp data/crm.example.json data/crm.json
   ```

3. Inicie o servidor embutido do PHP:
   ```bash
   php -S localhost:8080
   ```

4. Acesse `http://localhost:8080` e entre com as credenciais de demonstração:
   - **Usuário:** `admin`
   - **Senha:** `admin123`

> **Importante:** Altere a senha imediatamente após o primeiro login em **Configurações**.

---

## Deploy em Produção (Apache / cPanel / VPS)

1. Envie os arquivos do projeto para o diretório público da hospedagem (HTTPS obrigatório para PWA e OAuth 2.0).
2. Copie `data/admins.example.json` → `data/admins.json` e `data/crm.example.json` → `data/crm.json` e garanta permissão de escrita do servidor PHP nas pastas `data/` e `uploads/photos/`.
3. Certifique-se de que o servidor respeite os arquivos `.htaccess` (ou replique os bloqueios no Nginx caso não use Apache):
   - Bloqueio de acesso direto a `/data/` e `/uploads/`.
4. Para ativar o **Google Calendar**:
   - No Google Cloud Console, crie uma credencial **OAuth 2.0 Client ID (Aplicativo da Web)** e ative a **Google Calendar API**.
   - Adicione a URI de redirecionamento: `https://seu-dominio.com/google-callback.php`.
   - No CRM, acesse **Configurações → Google Agenda**, informe o *Client ID* e *Client Secret*, salve e clique em conectar.

---

## Segurança & Privacidade (LGPD)

- **Nenhum dado real incluído no repositório:** `data/admins.json`, `data/crm.json`, `data/google_tokens.json` e `uploads/photos/*` estão protegidos no `.gitignore`.
- **Bloqueio de acesso direto:** `.htaccess` impede o download público dos arquivos JSON e fotos.
- **Endpoints protegidos:** sessões PHP configuradas com cookies `HttpOnly`, `SameSite=Lax` e flag `Secure` em HTTPS; senhas armazenadas com `password_hash()` (migração automática de hashes legados `sha256:` no login).
- **Links públicos tokenizados:** formulários externos (`anamnese.html` e `orcamento.html`) expõem apenas o registro correspondente ao token aleatório.

---

## Licença

Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.
