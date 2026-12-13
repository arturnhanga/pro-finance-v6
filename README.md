# Pro Finance

**Gestão financeira simples e organizada.**

Aplicação web gratuita para gestão financeira de projetos pessoais, empresariais e organizacionais, com estrutura plana na raiz do projeto (sem subpastas de código), autenticação real, base de dados PostgreSQL, armazenamento privado de documentos, gráficos interativos e exportação para PDF e Excel.

---

## 1. Tecnologias Utilizadas

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, Lucide React, Recharts
- **Tipografia:** Google Fonts (`Poppins` e `JetBrains Mono`)
- **Exportação:** `jspdf`, `jspdf-autotable`, `xlsx`
- **Backend / BaaS:** Supabase Authentication, Supabase PostgreSQL (RLS), Supabase Storage (`@supabase/supabase-js` v2)
- **Hospedagem:** Vercel

---

## 2. Instalar Dependências e Executar Localmente

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Crie um ficheiro `.env` na raiz do projeto (não enviar para o GitHub) a partir de `.env.example`:
   ```env
   VITE_SUPABASE_URL="https://gqzaguqknquypauocsog.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="cole_aqui_a_sua_chave_sb_publishable"
   ```

3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

---

## 3. Configurar o Supabase

Projeto configurado: `gqzaguqknquypauocsog` (`https://gqzaguqknquypauocsog.supabase.co`)

1. Aceda ao **SQL Editor** do seu projeto no painel do Supabase.
2. Copie e execute o conteúdo completo do ficheiro `schema.sql` (na raiz do projeto).
   - O script é **idempotente** (`CREATE TABLE IF NOT EXISTS`) e não duplica tabelas existentes.
   - Cria/valida as tabelas: `profiles`, `projects`, `categories`, `transactions` e `documents`.
   - Ativa **Row Level Security (RLS)** em todas as tabelas, garantindo isolamento total por utilizador e validação de pertença dos projetos nas movimentações e documentos.
   - Cria o trigger automático `on_auth_user_created` para gerar o perfil e as categorias iniciais de receitas e despesas.
   - Configura o bucket privado `project-documents` no **Supabase Storage** com políticas restritas à pasta de cada utilizador.
3. Em **Authentication -> URL Configuration** no painel do Supabase:
   - Defina o **Site URL** com o domínio da sua aplicação na Vercel (ou `http://localhost:3000` em desenvolvimento).
   - Adicione os mesmos endereços em **Redirect URLs** para suportar a confirmação de email e recuperação de palavra-passe.

---

## 4. Publicar na Vercel

1. Envie os ficheiros para um repositório no GitHub (o ficheiro `.gitignore` já impede o envio de `.env*`).
2. Na **Vercel**, importe o repositório e confirme:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Em **Settings -> Environment Variables**, adicione:
   - `VITE_SUPABASE_URL` = `https://gqzaguqknquypauocsog.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = *(a chave `sb_publishable` do proprietário)*
4. O ficheiro `vercel.json` já está incluído para garantir o suporte às rotas da aplicação React.
5. Clique em **Deploy**.

---

## 5. Contacto e Formação

Para receber o curso completo de utilização do Pro Finance, entre em contacto com o administrador através do número **+244 950 786 774** ou via [WhatsApp](https://wa.me/244950786774).

Pro Finance © 2026. Todos os direitos reservados.
