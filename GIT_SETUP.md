# Guia Rápido: Enviar para GitHub e Clonar no Servidor

## Parte 1: Enviar arquivos do seu computador para o GitHub

Execute estes comandos na pasta do seu projeto (onde está o `package.json`):

```bash
# 1. Verificar status atual
git status

# 2. Verificar qual remote está configurado
git remote -v

# 3. Trocar o remote para o novo repositório
git remote set-url origin https://github.com/wevezito/mettacomercial.git

# Verificar se mudou:
git remote -v
# Deve mostrar: origin https://github.com/wevezito/mettacomercial.git

# 4. Adicionar todos os arquivos (exceto os ignorados pelo .gitignore)
git add .

# 5. Fazer commit das mudanças
git commit -m "Initial commit - Sistema Metta Comercial"

# 6. Verificar se está na branch main
git branch

# Se não estiver na main, renomeie:
# git branch -M main

# 7. Enviar para o GitHub
git push -u origin main
```

**Se der erro de autenticação:**
- Se pedir usuário/senha, use um **Personal Access Token** do GitHub
- Crie em: GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
- Ou use: `gh auth login` (se tiver GitHub CLI instalado)

## Parte 2: Clonar no servidor KVM

Depois de enviar para o GitHub, conecte-se ao servidor e execute:

```bash
# 1. Conectar ao servidor
ssh root@72.60.61.1

# 2. Navegar para onde quer colocar o projeto
cd /root

# 3. Clonar o repositório (é público, então não precisa autenticação)
git clone https://github.com/wevezito/mettacomercial.git comercial

# 4. Entrar na pasta
cd comercial

# 5. Instalar dependências e fazer build
npm install
npm run build

# 6. Configurar variáveis de ambiente
nano .env.local
# (Cole as variáveis de ambiente necessárias)

# 7. Iniciar com PM2
pm2 start ecosystem.config.js
pm2 save
```

## Comandos úteis para atualizações futuras

### No seu computador (após fazer mudanças):

```bash
# Adicionar mudanças
git add .

# Fazer commit
git commit -m "Descrição das mudanças"

# Enviar para GitHub
git push origin main
```

### No servidor (para atualizar):

```bash
# Conectar ao servidor
ssh root@72.60.61.1

# Ir para a pasta do projeto
cd /root/comercial

# Baixar atualizações
git pull origin main

# Instalar novas dependências (se houver)
npm install

# Fazer build
npm run build

# Reiniciar aplicação
pm2 restart metta-sistema
```

## Verificar se está tudo certo

```bash
# Ver status do git (no seu computador)
git status

# Ver commits enviados
git log --oneline

# Ver se o repositório remoto está configurado
git remote -v
```

