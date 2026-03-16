// Script compartilhado - lógica específica de cada página está nos scripts inline das HTML

function formatarMoeda(valor) {
  return 'R$ ' + Number(valor).toFixed(2).replace('.', ',');
}

function formatarData(data) {
  if (!data) return '-';
  return new Date(data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}
