// Configuração PM2 para produção na Hostinger
// ATENÇÃO: Altere o caminho 'cwd' para o caminho real do seu projeto no servidor
module.exports = {
  apps: [{
    name: 'metta-sistema',
    script: 'npm',
    args: 'start',
    cwd: '/home/seu-usuario/public_html/comercial',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true
  }]
};

