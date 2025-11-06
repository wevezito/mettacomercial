# Deploy na Hostinger KVM - comercial.mettassessoria.com.br

## Passo 1: Configurar o subdomínio no painel da Hostinger

### 1.1. Descobrir o IP do seu servidor KVM

Primeiro, você precisa descobrir o IP público do seu servidor KVM:

**Opção A - No painel da Hostinger:**
1. Acesse o painel da Hostinger
2. Vá em **VPS** ou **Cloud** (dependendo do tipo de hospedagem)
3. Selecione seu servidor KVM
4. O IP público estará visível na página de detalhes

**Opção B - Via SSH no servidor:**
```bash
# Conecte-se ao servidor e execute:
curl ifconfig.me
# ou
hostname -I
```

### 1.2. Configurar o DNS do subdomínio

1. Acesse o painel da Hostinger
2. Vá em **Domínios** → **Gerenciar** → **mettassessoria.com.br**
3. Clique em **Gerenciar DNS** ou **Zona DNS**
4. Clique em **Adicionar registro** ou **+ Novo registro**
5. Configure o registro DNS:
   - **Tipo:** `A` (ou `AAAA` se for IPv6)
   - **Nome/Host:** `comercial` (apenas o nome do subdomínio, sem o domínio completo)
   - **Valor/IP:** `IP_DO_SEU_KVM` (cole o IP que você descobriu no passo 1.1)
   - **TTL:** `3600` (ou deixe o padrão)
6. Clique em **Salvar** ou **Adicionar**

**Exemplo de configuração:**
```
Tipo: A
Nome: comercial
Valor: 123.456.789.012
TTL: 3600
```

### 1.3. Aguardar propagação DNS

Após salvar, aguarde alguns minutos (geralmente 5-30 minutos) para o DNS propagar. Você pode verificar se está funcionando com:

```bash
# No seu computador local, execute:
ping comercial.mettassessoria.com.br
# ou
nslookup comercial.mettassessoria.com.br
```

Se retornar o IP do seu KVM, está configurado corretamente!

## Passo 2: Conectar ao servidor KVM via SSH

```bash
ssh seu-usuario@ip-do-servidor
```

## Passo 3: Instalar Node.js (se ainda não tiver)

```bash
# Instalar Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verificar instalação
node --version
npm --version
```

## Passo 4: Instalar PM2 (gerenciador de processos)

```bash
sudo npm install -g pm2
```

## Passo 5: Fazer upload dos arquivos

Você tem duas opções: usar FTP/SFTP ou Git diretamente no servidor.

### Opção A: Usar FTP/SFTP

#### 5.1. Credenciais para SFTP

**Você NÃO precisa de credenciais FTP separadas!** Use as mesmas credenciais do SSH:

**Encontrar no painel Hostinger:**
1. Acesse o painel da Hostinger
2. Vá em **VPS** ou **Cloud** → Selecione seu servidor KVM
3. Na seção **Root access**, você verá:
   - **Host/IP:** `72.60.61.1` (seu IP do KVM)
   - **Usuário:** `root`
   - **Senha:** A senha root (pode ser alterada clicando em "Change")
   - **Porta SSH:** `22` (esta é a mesma porta do SFTP!)

**Credenciais para SFTP:**
- **Host:** `72.60.61.1`
- **Protocolo:** `SFTP` (NÃO FTP!)
- **Porta:** `22` (NÃO 21!)
- **Usuário:** `root`
- **Senha:** A mesma senha que você usa para conectar via SSH

#### 5.2. Conectar via SFTP (IMPORTANTE: Use porta 22!)

**⚠️ ATENÇÃO:** Seu servidor KVM bloqueia a porta 21 (FTP tradicional). Use apenas **SFTP na porta 22**!

**Usando FileZilla (gratuito):**
1. Baixe o [FileZilla](https://filezilla-project.org/)
2. Abra o FileZilla
3. Clique em **Arquivo** → **Gerenciador de Sites**
4. Clique em **Novo Site**
5. Configure **EXATAMENTE** assim:
   - **Host:** `72.60.61.1` (ou `comercial.mettassessoria.com.br` após DNS propagar)
   - **Protocolo:** `SFTP - SSH File Transfer Protocol` ⚠️ **NÃO use FTP!**
   - **Porta:** `22` ⚠️ **NÃO use porta 21!**
   - **Tipo de login:** Normal
   - **Usuário:** `root` (ou seu usuário SSH)
   - **Senha:** Sua senha SSH (a mesma que você usa para conectar via SSH)
6. Clique em **Conectar**
7. Navegue até `/root/` ou `/home/root/` (dependendo da estrutura do servidor)
8. Crie a pasta onde quer colocar o projeto (ex: `/root/comercial` ou `/home/root/public_html/comercial`)
9. Arraste todos os arquivos do projeto para essa pasta

**Por que não funciona com porta 21?**
Seu servidor tem o firewall configurado e bloqueia todas as portas exceto:
- Porta 22 (SSH/SFTP) ✅
- Porta 80 (HTTP) ✅
- Porta 443 (HTTPS) ✅
- Porta 21 (FTP) ❌ BLOQUEADA

**Usando terminal (SFTP):**
```bash
# Conectar via SFTP (use porta 22, que é a padrão)
sftp root@72.60.61.1

# Dentro do SFTP, navegue e faça upload
cd /root
mkdir comercial
cd comercial
put -r /caminho/local/do/projeto/* .
exit
```

**Configuração correta no FileZilla:**
```
Host: 72.60.61.1
Protocolo: SFTP - SSH File Transfer Protocol
Porta: 22
Usuário: root
Senha: [sua senha SSH]
```

### Opção B: Usar Git diretamente no servidor (Recomendado)

#### 5.3. Instalar Git no servidor (se ainda não tiver)

```bash
# Conecte-se ao servidor via SSH
ssh seu-usuario@ip-do-servidor

# Instalar Git
sudo apt update
sudo apt install git -y

# Verificar instalação
git --version
```

#### 5.4. Clonar o repositório no servidor

```bash
# Navegar para o diretório onde quer colocar o projeto
cd /root

# Clonar o repositório (público, não precisa autenticação)
git clone https://github.com/wevezito/mettacomercial.git comercial

# Entrar na pasta
cd comercial
```

**Se o repositório for privado (não é o seu caso, mas fica a dica):**
```bash
# Gerar chave SSH no servidor
ssh-keygen -t ed25519 -C "servidor@mettassessoria.com.br"
# Pressione Enter para aceitar o local padrão
# Pressione Enter para não usar senha (ou defina uma)

# Ver a chave pública
cat ~/.ssh/id_ed25519.pub

# Copie a chave e adicione no GitHub:
# GitHub → Settings → SSH and GPG keys → New SSH key
# Cole o conteúdo da chave pública
```

#### 5.5. Atualizar o código (para futuras atualizações)

```bash
cd /root/comercial
git pull origin main
npm install
npm run build
pm2 restart metta-sistema
```

### Qual opção escolher?

- **Git (Recomendado):** Mais fácil para atualizações futuras, versionamento automático
- **FTP/SFTP:** Útil se você não usa Git ou quer fazer upload manual de arquivos específicos

## Passo 6: Instalar dependências e fazer build

```bash
cd /home/seu-usuario/public_html/comercial
npm install
npm run build
```

## Passo 7: Configurar variáveis de ambiente

Crie o arquivo `.env.local` na raiz do projeto:

```bash
nano .env.local
```

Adicione as variáveis necessárias:
```
NODE_ENV=production
PORT=3000

# Asaas
ASAAS_API_KEY=sua-chave-aqui
ASAAS_WALLET_ID=seu-wallet-id
ASAAS_ENVIRONMENT=production

# Meta Ads
META_APP_ID=seu-app-id
META_APP_SECRET=seu-app-secret
META_ACCESS_TOKEN=seu-token
META_AD_ACCOUNT_ID=seu-account-id
META_BUSINESS_MANAGER_ID=seu-business-manager-id
```

## Passo 8: Iniciar com PM2

```bash
cd /home/seu-usuario/public_html/comercial
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## Passo 9: Configurar Nginx (se disponível)

Se você tiver acesso ao Nginx, crie um arquivo de configuração:

```bash
sudo nano /etc/nginx/sites-available/comercial.mettassessoria.com.br
```

Conteúdo:
```nginx
server {
    listen 80;
    server_name comercial.mettassessoria.com.br;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Ativar o site:
```bash
sudo ln -s /etc/nginx/sites-available/comercial.mettassessoria.com.br /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Passo 10: Configurar SSL (HTTPS)

No painel da Hostinger, ative o SSL gratuito para o subdomínio comercial.mettassessoria.com.br

## Comandos úteis PM2

```bash
# Ver status
pm2 status

# Ver logs
pm2 logs metta-sistema

# Reiniciar
pm2 restart metta-sistema

# Parar
pm2 stop metta-sistema

# Monitorar
pm2 monit
```

## Atualizar o sistema

```bash
cd /home/seu-usuario/public_html/comercial
git pull  # se usar git
npm install
npm run build
pm2 restart metta-sistema
```

## Troubleshooting (Solução de Problemas)

### Problema: "Conexão expirou" ou "Não foi possível conectar" no FileZilla

**Sintomas:**
- FileZilla mostra erro: "Conexão expirou após 20 segundos"
- Mensagem: "A porta selecionada é habitualmente usada por um protocolo diferente"
- Tentando conectar na porta 21

**Solução:**
1. No FileZilla, certifique-se de que está usando:
   - **Protocolo:** `SFTP - SSH File Transfer Protocol` (NÃO FTP!)
   - **Porta:** `22` (NÃO 21!)
   - **Host:** `72.60.61.1` (seu IP do KVM)
   - **Usuário:** `root`
   - **Senha:** A mesma senha do SSH

2. Se ainda não conectar, verifique se consegue conectar via SSH:
   ```bash
   ssh root@72.60.61.1
   ```
   Se o SSH funcionar, o SFTP também deve funcionar (mesma porta 22).

### Problema: DNS não está resolvendo

**Sintomas:**
- `ping comercial.mettassessoria.com.br` não retorna o IP correto
- Navegador não acessa o subdomínio

**Solução:**
1. Verifique se o DNS está configurado corretamente no painel Hostinger
2. Aguarde 5-30 minutos para propagação DNS
3. Teste com: `nslookup comercial.mettassessoria.com.br`
4. Use o IP diretamente (`72.60.61.1`) enquanto o DNS propaga

### Problema: Porta 21 bloqueada

**Sintomas:**
- Tentativa de conexão FTP na porta 21 falha
- Timeout na conexão

**Solução:**
- **NÃO use FTP na porta 21!** Seu servidor bloqueia essa porta
- Use **SFTP na porta 22** (mesma porta do SSH)
- O SFTP é mais seguro e funciona com as mesmas credenciais do SSH

### Problema: "Permission denied" ao fazer upload

**Solução:**
```bash
# Conecte-se via SSH e ajuste as permissões
ssh root@72.60.61.1
chmod 755 /root/comercial  # ou o caminho onde está o projeto
chown -R root:root /root/comercial
```

### Verificar se o servidor está acessível

```bash
# Testar SSH
ssh root@72.60.61.1

# Testar ping
ping 72.60.61.1

# Verificar portas abertas (do seu computador)
telnet 72.60.61.1 22  # Deve conectar (porta SSH/SFTP)
telnet 72.60.61.1 21  # Deve falhar (porta bloqueada)
```

