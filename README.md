# Marmitaria - Sistema de Gestão de Pedidos

Sistema web para gestão de pedidos de uma marmitaria, funcionando como um "mini iFood interno" para uso no balcão.

## Como rodar

1. Instale o Node.js (se ainda não tiver).
2. No terminal, na pasta do projeto:
   ```bash
   npm install
   npm start
   ```
3. Acesse no navegador: **http://localhost:3000**

## Estrutura

- **Novo Pedido** (`index.html`) – Registrar pedidos, adicionar itens, finalizar e imprimir comanda.
- **Cardápio** (`cardapio.html`) – Cadastrar e editar produtos (nome, preço, categoria, disponível).
- **Cozinha** (`cozinha.html`) – Painel em tempo real com status: Recebido → Em preparo → Pronto → Finalizado.
- **Pedidos** (`pedidos.html`) – Histórico, relatório do dia (total vendido, quantidade, ticket médio), ver pedido e reimprimir comanda.

## Atalhos (tela Novo Pedido)

- **Enter** no campo quantidade → adiciona o item.
- **Ctrl+Enter** → finaliza o pedido.

## Impressão

Ao finalizar o pedido, abre-se a comanda em nova janela e é disparada a impressão (`window.print()`). Funciona com impressora térmica 58mm ou impressora comum.

## Banco de dados

SQLite em `database/db.sqlite`. Tabelas: `produtos`, `pedidos`, `itens_pedido`. Os produtos iniciais (Marmita P/M/G, Refrigerante, Suco) são criados na primeira execução.
