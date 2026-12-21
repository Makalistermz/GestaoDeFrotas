# Gestão de Frotas

Sistema web full-stack desenvolvido para o controle e acompanhamento da frota de veículos.

A aplicação centraliza o cadastro e monitoramento de **veículos**, **motoristas**, **usuários**, **logs de acesso** e **check-lists veiculares com fotos de avarias**, incluindo geração de QR Code para acesso rápido ao formulário de check-list de cada veículo e limpeza automática de imagens antigas.

---

## Funcionalidades

### Veículos
- Cadastro, listagem, edição e remoção de veículos.
- Controle completo de identificação e documentação (placa, marca, modelo, ano, exercício, renavam, chassi, CRV, secretaria, categoria mínima da CNH).
- Plano de manutenção preventiva com acompanhamento por quilometragem e data (`em_dia`, `atencao`, `vencida`).
- Registro de infrações/multas.
- Contadores e indicadores no painel inicial.
- Exportação de dados em planilha (`.xlsx` via SheetJS).
- Geração de **QR Code** direcionando para o check-list do veículo com a placa preenchida automaticamente.

### Motoristas
- Cadastro, listagem, edição e remoção de motoristas.
- Controle de CNH (número de registro, categoria, validade, primeira habilitação, emissão e situação: `valida`, `atencao`, `vencida`).
- Busca automática do nome do motorista pela matrícula no formulário de check-list.

### Check-list Veicular e Fotos de Avarias
- Formulário de check-list com preenchimento de matrícula, nome (preenchido automaticamente), placa, quilometragem, sinalização de defeito (lista de itens verificáveis) e detalhes.
- Upload de até **3 fotos** de avarias (JPEG, PNG ou WebP, até 2 MB por imagem).
- Compressão automática das imagens para **WebP** no navegador antes do envio (`comprimirParaWebP`).
- Fluxo de **reenvio de fotos** caso o check-list seja salvo mas o upload das imagens falhe, evitando registros duplicados.
- Armazenamento em banco MySQL (`MEDIUMBLOB`) com cache HTTP de 60 dias (`Cache-Control: public, max-age=5184000, immutable`).
- **Limpeza automática agendada** (`@nestjs/schedule`): rotina diária à meia-noite que remove fotos com mais de **60 dias** para controlar o tamanho do banco.

---

## Tecnologias Utilizadas

### Backend (`/backend`)
- **Node.js** & **TypeScript**
- **NestJS 12**
- **Prisma 7** (`@prisma/adapter-mariadb`) com **MySQL / MariaDB**
- **JWT** (`@nestjs/jwt`) e **bcrypt**
- **class-validator** e **class-transformer**
- **Multer** (upload de imagens em memória)
- **@nestjs/schedule** (tarefas agendadas / Cron Jobs)
- **@nestjs/throttler** (rate limiting)
- **Nodemailer** (envio de e-mails de recuperação de senha)
- **ua-parser-js** (identificação de navegador e sistema nos logs)

### Frontend (`/frontend`)
- **React 19** & **TypeScript**
- **Vite 8**
- **React Router 8**
- **qrcode** (geração de QR Codes dos veículos)
- **xlsx** (SheetJS — exportação de planilhas)
- CSS customizado com guia de estilo próprio ([GUIA-DE-ESTILO.md](./frontend/GUIA-DE-ESTILO.md))

---

## Estrutura do Projeto

```text
GestaoDeFrotas/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma       # Modelos do banco de dados (MySQL)
│   └── src/
│       ├── alterar-senha/      # Fluxo de solicitação e troca de senha
│       ├── auth/               # Login, JWT, guards, roles e logs de acesso
│       ├── checklist/          # Envio de check-list, fotos e cron de limpeza
│       ├── email/              # Envio de e-mails via SMTP (Nodemailer)
│       ├── motorista/          # CRUD e busca de motoristas por matrícula
│       ├── prisma/             # Serviço de conexão com o banco
│       ├── users/              # Módulo de usuários
│       ├── veiculos/           # CRUD, status de manutenção e validações
│       ├── app.module.ts
│       └── main.ts
└── frontend/
    └── src/
        ├── assets/             # Imagens e ícones
        ├── components/         # Modais, menus e componentes reutilizáveis
        ├── css/                # Folhas de estilo das páginas
        ├── pages/              # Login, Home, Veículos, Motoristas, Check-list, etc.
        ├── service/            # Cliente HTTP (apiFetch)
        └── utils/              # Compressão de imagem para WebP, máscaras, etc.
```

---

## Pré-requisitos

- **Node.js** `>= 22` (recomendado LTS atual)
- **npm**
- **MySQL** ou **MariaDB** em execução
- Servidor **SMTP** (opcional para desenvolvimento local, necessário para recuperação de senha por e-mail)

---

## Como Instalar e Executar

### 1. Clonar o repositório

```bash
git clone https://github.com/Makalistermz/GestaoDeFrotas.git
cd GestaoDeFrotas
```

### 2. Configurar e iniciar o Backend

```bash
cd backend
npm install
```

Crie ou ajuste os arquivos de variáveis de ambiente em `backend/`:

- **`backend/.env`**
```env
PORT=3000
JWT_SECRET=sua_chave_secreta_jwt
SMTP_HOST=smtp.exemplo.com
SMTP_PORT=587
SMTP_USER=seu_usuario_smtp
SMTP_PASSWORD=sua_senha_smtp
```

- **`backend/.env.local`**
```env
DATABASE_URL="mysql://USUARIO:SENHA@localhost:3306/NOME_DO_BANCO"
FRONTEND_URL="http://localhost:5173"
```

Gere o cliente do Prisma e aplique o schema no banco de dados:

```bash
npx prisma generate
npx prisma db push
```

Inicie o servidor em modo de desenvolvimento:

```bash
npm run start:dev
```

O backend estará disponível em `http://localhost:3000` (ou na porta definida em `PORT`).

> **Nota:** o CORS no `backend/src/main.ts` está configurado por padrão para `http://localhost:5173`. Caso rode o frontend em outra URL, ajuste o `origin` nesse arquivo.

### 3. Configurar e iniciar o Frontend

Em outro terminal, a partir da raiz do projeto:

```bash
cd frontend
npm install
```

Crie ou ajuste o arquivo **`frontend/.env.local`**:

```env
VITE_API_URL=http://localhost:3000
VITE_FRONTEND_URL=http://localhost:5173
```

Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

O frontend estará disponível em `http://localhost:5173`.

---

## Scripts Disponíveis

### Backend (`/backend`)
| Comando | Descrição |
| --- | --- |
| `npm run start:dev` | Inicia a API em modo desenvolvimento (watch) |
| `npm run build` | Compila o projeto NestJS para `dist/` |
| `npm run start:prod` | Executa a versão compilada (`node dist/main`) |
| `npm run lint` | Executa o linter (`oxlint`) |
| `npm run test` | Executa os testes unitários (`jest`) |
| `npm run test:e2e` | Executa os testes ponta a ponta |

### Frontend (`/frontend`)
| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento (Vite) |
| `npm run build` | Valida tipos (`tsc -b`) e gera build de produção |
| `npm run preview` | Visualiza o build de produção localmente |
| `npm run lint` | Executa o linter (`oxlint`) |

---

## Autor

**Makalister Mutz Zager**  
GitHub: [@Makalistermz](https://github.com/Makalistermz)

---

## Licença

Este projeto está licenciado sob a licença **MIT**. Consulte o arquivo [LICENSE](./LICENSE) para mais detalhes.
