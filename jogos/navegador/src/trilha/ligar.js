import { ligar } from './trilha.js'
ligar(location.pathname.split('/').pop().replace('.html', '') || 'index')
