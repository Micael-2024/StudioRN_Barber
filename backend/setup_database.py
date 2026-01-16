import sqlite3

def criar_tabelas():
    conn = sqlite3.connect('barbearia.db')
    cursor = conn.cursor()

    # 1. Tabela de Serviços
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS servicos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            preco REAL,
            duracao_minutos INTEGER
        )
    ''')

    # 2. Tabela de Clientes
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS clientes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            telefone TEXT UNIQUE
        )
    ''')

    # 3. Tabela de Agendamentos
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS agendamentos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cliente_id INTEGER,
            servico_id INTEGER,
            data_horario TEXT,
            observacao TEXT,
            FOREIGN KEY(cliente_id) REFERENCES clientes(id),
            FOREIGN KEY(servico_id) REFERENCES servicos(id)
        )
    ''')

    # Inserir serviços iniciais básicos (Opcional)
    cursor.execute("INSERT OR IGNORE INTO servicos (nome, preco, duracao_minutos) VALUES ('Corte de Cabelo', 30.00, 30)")
    cursor.execute("INSERT OR IGNORE INTO servicos (nome, preco, duracao_minutos) VALUES ('Barba', 25.00, 30)")
    cursor.execute("INSERT OR IGNORE INTO servicos (nome, preco, duracao_minutos) VALUES ('Sobrancelha', 15.00, 15)")
    cursor.execute("INSERT OR IGNORE INTO servicos (nome, preco, duracao_minutos) VALUES ('Pezinho', 10.00, 15)")

    conn.commit()
    conn.close()
    print("Banco de dados configurado com sucesso!")

if __name__ == '__main__':
    criar_tabelas()