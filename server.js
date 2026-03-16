const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const dbPath = path.join(__dirname, 'database', 'db.sqlite');
const db = new sqlite3.Database(dbPath);

// Criar tabelas
const schema = `
  CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    preco REAL NOT NULL,
    categoria TEXT NOT NULL,
    ativo INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente TEXT NOT NULL,
    telefone TEXT,
    endereco TEXT,
    tipo TEXT NOT NULL,
    pagamento TEXT NOT NULL,
    observacao TEXT,
    total REAL NOT NULL,
    status TEXT DEFAULT 'Recebido',
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS itens_pedido (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    produto TEXT NOT NULL,
    quantidade INTEGER NOT NULL,
    preco REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
  );

  CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    telefone TEXT,
    endereco TEXT,
    email TEXT,
    observacao TEXT
  );
`;

db.exec(schema, (err) => {
  if (err) {
    console.error('Erro ao criar tabelas:', err.message);
    return;
  }
  db.get('SELECT COUNT(*) as total FROM produtos', [], (err, row) => {
    if (err) {
      console.error('Erro ao contar produtos:', err.message);
      return;
    }
    if (row && row.total === 0) {
      const produtosIniciais = [
        ['Marmita Pequena', 15.00, 'Marmita', 1],
        ['Marmita Média', 18.00, 'Marmita', 1],
        ['Marmita Grande', 22.00, 'Marmita', 1],
        ['Refrigerante', 4.00, 'Bebida', 1],
        ['Suco', 5.00, 'Bebida', 1]
      ];
      db.serialize(() => {
        produtosIniciais.forEach((p) => {
          db.run('INSERT INTO produtos (nome, preco, categoria, ativo) VALUES (?, ?, ?, ?)', p, (runErr) => {
            if (runErr) console.error('Erro ao inserir produto:', runErr.message);
          });
        });
      });
    }
  });
});

// ========== API PRODUTOS ==========
app.get('/api/produtos', (req, res) => {
  const ativo = req.query.ativo;
  let sql = 'SELECT * FROM produtos';
  const params = [];
  if (ativo !== undefined) {
    sql += ' WHERE ativo = ?';
    params.push(ativo === 'true' ? 1 : 0);
  }
  sql += ' ORDER BY categoria, nome';
  db.all(sql, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows || []);
  });
});

app.post('/api/produtos', (req, res) => {
  try {
    const { nome, preco, categoria, ativo } = req.body;
    db.run(
      'INSERT INTO produtos (nome, preco, categoria, ativo) VALUES (?, ?, ?, ?)',
      [nome, preco, categoria, ativo !== undefined ? (ativo ? 1 : 0) : 1],
      function (err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.status(201).json({ id: this.lastID, nome, preco, categoria, ativo: 1 });
      }
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/produtos/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { nome, preco, categoria, ativo } = req.body;
    db.run(
      'UPDATE produtos SET nome = ?, preco = ?, categoria = ?, ativo = ? WHERE id = ?',
      [nome, preco, categoria, ativo ? 1 : 0, id],
      (err) => {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ ok: true });
      }
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/produtos/:id', (req, res) => {
  db.run('DELETE FROM produtos WHERE id = ?', [req.params.id], (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ ok: true });
  });
});

// ========== API CLIENTES ==========
app.get('/api/clientes', (req, res) => {
  const q = req.query.q;
  let sql = 'SELECT * FROM clientes';
  const params = [];
  if (q && q.trim()) {
    sql += ' WHERE nome LIKE ? OR telefone LIKE ? OR endereco LIKE ? OR email LIKE ?';
    const term = '%' + q.trim() + '%';
    params.push(term, term, term, term);
  }
  sql += ' ORDER BY nome';
  db.all(sql, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows || []);
  });
});

app.post('/api/clientes', (req, res) => {
  try {
    const { nome, telefone, endereco, email, observacao } = req.body;
    db.run(
      'INSERT INTO clientes (nome, telefone, endereco, email, observacao) VALUES (?, ?, ?, ?, ?)',
      [nome || '', telefone || '', endereco || '', email || '', observacao || ''],
      function (err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.status(201).json({
          id: this.lastID,
          nome: nome || '',
          telefone: telefone || '',
          endereco: endereco || '',
          email: email || '',
          observacao: observacao || ''
        });
      }
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/clientes/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { nome, telefone, endereco, email, observacao } = req.body;
    db.run(
      'UPDATE clientes SET nome = ?, telefone = ?, endereco = ?, email = ?, observacao = ? WHERE id = ?',
      [nome || '', telefone || '', endereco || '', email || '', observacao || '', id],
      (err) => {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ ok: true });
      }
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/clientes/:id', (req, res) => {
  db.run('DELETE FROM clientes WHERE id = ?', [req.params.id], (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ ok: true });
  });
});

// ========== API PEDIDOS ==========
app.get('/api/pedidos', (req, res) => {
  const dia = req.query.dia;
  let sql = 'SELECT * FROM pedidos';
  const params = [];
  if (dia) {
    sql += ' WHERE date(data) = ?';
    params.push(dia);
  }
  sql += ' ORDER BY id DESC';
  db.all(sql, params, (err, pedidos) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    const lista = pedidos || [];
    if (lista.length === 0) {
      res.json([]);
      return;
    }
    const ids = lista.map((p) => p.id);
    const placeholders = ids.map(() => '?').join(',');
    db.all(
      'SELECT * FROM itens_pedido WHERE pedido_id IN (' + placeholders + ')',
      ids,
      (err2, itens) => {
        if (err2) {
          res.status(500).json({ error: err2.message });
          return;
        }
        const itensPorPedido = {};
        (itens || []).forEach((i) => {
          if (!itensPorPedido[i.pedido_id]) itensPorPedido[i.pedido_id] = [];
          itensPorPedido[i.pedido_id].push(i);
        });
        const pedidosComItens = lista.map((p) => ({
          ...p,
          itens: itensPorPedido[p.id] || []
        }));
        res.json(pedidosComItens);
      }
    );
  });
});

app.get('/api/pedidos/:id', (req, res) => {
  db.get('SELECT * FROM pedidos WHERE id = ?', [req.params.id], (err, pedido) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!pedido) {
      return res.status(404).json({ erro: 'Pedido não encontrado' });
    }
    db.all('SELECT * FROM itens_pedido WHERE pedido_id = ?', [pedido.id], (err2, itens) => {
      if (err2) {
        res.status(500).json({ error: err2.message });
        return;
      }
      res.json({ ...pedido, itens: itens || [] });
    });
  });
});

app.post('/api/pedidos', (req, res) => {
  try {
    const { cliente, telefone, endereco, tipo, pagamento, observacao, total, itens } = req.body;
    const data = new Date().toISOString();
    db.run(
      'INSERT INTO pedidos (cliente, telefone, endereco, tipo, pagamento, observacao, total, status, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [cliente, telefone || '', endereco || '', tipo, pagamento, observacao || '', total, 'Recebido', data],
      function (err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        const pedidoId = this.lastID;
        const itensList = itens || [];
        if (itensList.length === 0) {
          db.get('SELECT * FROM pedidos WHERE id = ?', [pedidoId], (errGet, pedido) => {
            if (errGet) {
              res.status(500).json({ error: errGet.message });
              return;
            }
            res.status(201).json({ ...pedido, itens: [] });
          });
          return;
        }
        let inseridos = 0;
        itensList.forEach((item, index) => {
          db.run(
            'INSERT INTO itens_pedido (pedido_id, produto, quantidade, preco, subtotal) VALUES (?, ?, ?, ?, ?)',
            [pedidoId, item.produto, item.quantidade, item.preco, item.subtotal],
            (errItem) => {
              if (errItem) {
                res.status(500).json({ error: errItem.message });
                return;
              }
              inseridos++;
              if (inseridos === itensList.length) {
                db.get('SELECT * FROM pedidos WHERE id = ?', [pedidoId], (errGet, pedido) => {
                  if (errGet) {
                    res.status(500).json({ error: errGet.message });
                    return;
                  }
                  db.all('SELECT * FROM itens_pedido WHERE pedido_id = ?', [pedidoId], (errItens, itensPedido) => {
                    if (errItens) {
                      res.status(500).json({ error: errItens.message });
                      return;
                    }
                    res.status(201).json({ ...pedido, itens: itensPedido || [] });
                  });
                });
              }
            }
          );
        });
      }
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/pedidos/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    db.run('UPDATE pedidos SET status = ? WHERE id = ?', [status, req.params.id], (err) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ ok: true });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========== API RELATÓRIO DO DIA ==========
app.get('/api/relatorio/dia', (req, res) => {
  const dia = req.query.dia || new Date().toISOString().slice(0, 10);
  db.all('SELECT id, total FROM pedidos WHERE date(data) = ?', [dia], (err, pedidos) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    const lista = pedidos || [];
    const totalVendido = lista.reduce((s, p) => s + p.total, 0);
    const quantidade = lista.length;
    const valorMedio = quantidade > 0 ? totalVendido / quantidade : 0;
    res.json({ dia, totalVendido, quantidade, valorMedio });
  });
});

app.get('/comanda/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'comanda.html'));
});

// Rotas de páginas (cardapio, pedidos, etc.)
app.get('/pedidos', (req, res, next) => {
  res.sendFile(path.join(__dirname, 'public', 'pedidos.html'), (err) => {
    if (err) next(err);
  });
});
app.get('/cardapio', (req, res, next) => {
  res.sendFile(path.join(__dirname, 'public', 'cardapio.html'), (err) => {
    if (err) next(err);
  });
});
app.get('/clientes', (req, res, next) => {
  res.sendFile(path.join(__dirname, 'public', 'clientes.html'), (err) => {
    if (err) next(err);
  });
});
// Rotas que podem usar arquivos com outros nomes - 404 se não existir
const rotasPaginas = [
  ['/produtos', 'produtos.html'],
  ['/itens_pedido', 'itens_pedido.html'],
  ['/novo-pedido', 'novo-pedido.html']
];
rotasPaginas.forEach(([rota, arquivo]) => {
  app.get(rota, (req, res, next) => {
    const f = path.join(__dirname, 'public', arquivo);
    res.sendFile(f, (err) => {
      if (err) {
        res.status(404).json({ erro: 'Página não encontrada' });
      }
    });
  });
});

// Tratamento global de erros para não derrubar o servidor
app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

app.listen(PORT, () => {
  console.log(`Marmitaria rodando em http://localhost:${PORT}`);
});
