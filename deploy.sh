#!/bin/bash

# Script de Deploy para Hostinger KVM
# Execute este script no servidor após fazer upload dos arquivos

echo "🚀 Iniciando deploy na Hostinger..."

# 1. Limpar builds anteriores
echo "📦 Limpando builds anteriores..."
rm -rf .next
rm -rf out
rm -rf node_modules/.cache

# 2. Instalar dependências
echo "📥 Instalando dependências..."
npm install

# 3. Criar diretório para banco de dados
echo "🗄️ Criando diretório para banco de dados..."
mkdir -p data
chmod 755 data

# 4. Build do projeto
echo "🔨 Fazendo build do projeto..."
npm run build

# 5. Verificar se o build foi bem-sucedido
if [ ! -d ".next" ]; then
    echo "❌ Erro: Build falhou!"
    exit 1
fi

echo "✅ Build concluído com sucesso!"
echo ""
echo "📋 Próximo passo:"
echo "Execute: pm2 start ecosystem.config.js"
echo ""
echo "⚠️  Lembre-se de:"
echo "1. Configurar o arquivo .env.local com as variáveis de ambiente"
echo "2. Ajustar o caminho 'cwd' no ecosystem.config.js"
echo "3. Configurar o subdomínio comercial.mettassessoria.com.br no painel Hostinger"

