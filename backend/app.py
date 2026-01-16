from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3

app = Flask(__name__)
CORS(app)  # Permite que o Front-end acesse o Back-end

def get_db_connection():
    conn = sqlite3.connect('barbearia.db')
    conn.row_factory = sqlite3.Row
    return conn

def inicializar_servico_bloqueio():
    conn = get_db_connection()
    # Cria a tabela se não existir (garantia extra)
    conn.execute('''
        CREATE TABLE IF NOT EXISTS servicos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            preco REAL NOT NULL,
            duracao_minutos INTEGER NOT NULL
        )
    ''')
    
    # Verifica se já existe o serviço de bloqueio
    bloqueio = conn.execute("SELECT * FROM servicos WHERE nome = 'BLOQUEIO'").fetchone()
    if not bloqueio:
        # Se não existe, cria com preço 0.00 e duração de 60 min (padrão)
        conn.execute("INSERT INTO servicos (nome, preco, duracao_minutos) VALUES (?, ?, ?)", ('BLOQUEIO', 0.00, 60))
        conn.commit()
        print("Serviço de BLOQUEIO (R$ 0,00) criado com sucesso.")
    conn.close()

# Roda a verificação ao iniciar o script
inicializar_servico_bloqueio()

# ROTA 1: Identificação (Login/Cadastro Automático)
@app.route('/api/identificacao', methods=['POST'])
def identificacao():
    dados = request.json
    nome = dados.get('nome')
    telefone = dados.get('telefone')

    conn = get_db_connection()
    cursor = conn.cursor()

    # Verifica se o cliente já existe pelo telefone
    cursor.execute('SELECT * FROM clientes WHERE telefone = ?', (telefone,))
    cliente = cursor.fetchone()

    if cliente:
        # Se existe, pegamos o ID dele e atualizamos o nome
        cliente_id = cliente['id']
        cursor.execute('UPDATE clientes SET nome = ? WHERE id = ?', (nome, cliente_id))
    else:
        # Se não existe, cria um novo
        cursor.execute('INSERT INTO clientes (nome, telefone) VALUES (?, ?)', (nome, telefone))
        cliente_id = cursor.lastrowid

    conn.commit()
    conn.close()

    return jsonify({'mensagem': 'Login realizado!', 'cliente_id': cliente_id})

# ROTA 2: Listar Serviços (CORRIGIDA)
@app.route('/api/servicos', methods=['GET'])
def listar_servicos():
    conn = get_db_connection()
    
    # AQUI ESTAVA O PROBLEMA:
    # Antes: SELECT * FROM servicos
    # Agora: Trazemos tudo ONDE o nome for DIFERENTE de 'BLOQUEIO'
    servicos = conn.execute("SELECT * FROM servicos WHERE nome != 'BLOQUEIO'").fetchall()
    
    conn.close()
    
    lista_servicos = []
    for servico in servicos:
        lista_servicos.append({
            'id': servico['id'],
            'nome': servico['nome'],
            'preco': servico['preco'],
            'duracao': servico['duracao_minutos']
        })
    
    return jsonify(lista_servicos)

# ROTA 3: Verificar Horários Disponíveis
@app.route('/api/horarios', methods=['GET'])
def verificar_horarios():
    data_escolhida = request.args.get('data') # Ex: "2025-01-12"
    
    if not data_escolhida:
        return jsonify({'erro': 'Data é obrigatória'}), 400

    conn = get_db_connection()
    # Busca todos os agendamentos daquela data
    agendamentos = conn.execute('SELECT data_horario FROM agendamentos WHERE data_horario LIKE ?', (f'{data_escolhida}%',)).fetchall()
    conn.close()

    # Cria uma lista de horários ocupados (ex: ['14:00', '14:30'])
    horarios_ocupados = [a['data_horario'].split(' ')[1] for a in agendamentos] 

    # Gera a grade de horários (08:00 às 18:00, de 30 em 30 min)
    horarios_disponiveis = []
    hora_atual = datetime.strptime(f"{data_escolhida} 08:00", "%Y-%m-%d %H:%M")
    hora_fim = datetime.strptime(f"{data_escolhida} 18:00", "%Y-%m-%d %H:%M")

    while hora_atual < hora_fim:
        hora_str = hora_atual.strftime("%H:%M")
        
        # Verifica se está livre
        status = 'livre'
        if hora_str in horarios_ocupados:
            status = 'ocupado'

        horarios_disponiveis.append({
            'hora': hora_str,
            'status': status
        })
        
        # Pula de 30 em 30 minutos
        hora_atual += timedelta(minutes=30)

    return jsonify(horarios_disponiveis)

# ROTA 4: Salvar Agendamento do Cliente
@app.route('/api/agendar', methods=['POST'])
def salvar_agendamento():
    dados = request.json
    cliente_id = dados.get('cliente_id')
    servicos_nomes = dados.get('servicos') 
    data_hora = dados.get('data_hora')    
    observacao = dados.get('observacao')

    if not cliente_id or not servicos_nomes or not data_hora:
        return jsonify({'erro': 'Dados incompletos'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        # Loop para salvar cada serviço
        for nome_servico in servicos_nomes:
            servico_db = conn.execute("SELECT id FROM servicos WHERE nome = ?", (nome_servico,)).fetchone()
            
            if servico_db:
                cursor.execute('''
                    INSERT INTO agendamentos (cliente_id, servico_id, data_horario, observacao) 
                    VALUES (?, ?, ?, ?)
                ''', (cliente_id, servico_db['id'], data_hora, observacao))
        
        conn.commit()
        return jsonify({'mensagem': 'Agendamento realizado com sucesso!'})
        
    except Exception as e:
        conn.rollback() # Desfaz tudo se der erro
        return jsonify({'erro': str(e)}), 500
    finally:
        conn.close()

# ROTA 5: Bloquear/Desbloquear Horário (Admin)
@app.route('/api/admin/bloquear', methods=['POST'])
def admin_bloquear():
    dados = request.json
    data_horario = dados.get('data_horario') # Ex: "2026-01-13 14:00"
    acao = dados.get('acao') # 'bloquear' ou 'liberar'

    conn = get_db_connection()
    cursor = conn.cursor()

    if acao == 'bloquear':
        # 1. Pega o ID do serviço de Bloqueio
        servico_bloqueio = conn.execute("SELECT id FROM servicos WHERE nome = 'BLOQUEIO'").fetchone()
        
        # 2. Insere o agendamento de bloqueio (Cliente ID 0 para indicar sistema/admin)
        cursor.execute('''
            INSERT INTO agendamentos (cliente_id, servico_id, data_horario, observacao) 
            VALUES (?, ?, ?, ?)
        ''', (0, servico_bloqueio['id'], data_horario, 'Bloqueio Administrativo'))
    
    elif acao == 'liberar':
        # Remove o bloqueio daquele horário
        cursor.execute("DELETE FROM agendamentos WHERE data_horario = ?", (data_horario,))

    conn.commit()
    conn.close()
    return jsonify({'status': 'sucesso'})

# ROTA 6: Ver Agenda Completa (Admin)
@app.route('/api/admin/agenda', methods=['GET'])
def admin_agenda():
    data = request.args.get('data')
    conn = get_db_connection()
    
    # Busca agendamentos com detalhes do cliente e serviço
    # O LEFT JOIN garante que, se o cliente_id for 0 (não existe na tab clientes), não dá erro
    query = '''
        SELECT a.data_horario, c.nome as cliente_nome, s.nome as servico_nome 
        FROM agendamentos a
        LEFT JOIN clientes c ON a.cliente_id = c.id
        LEFT JOIN servicos s ON a.servico_id = s.id
        WHERE a.data_horario LIKE ?
        ORDER BY a.data_horario ASC
    '''
    agendamentos = conn.execute(query, (f'{data}%',)).fetchall()
    conn.close()

    resultado = []
    for a in agendamentos:
        # Se cliente_nome vier None (NULL do banco), assumimos que é Bloqueio
        nome_final = a['cliente_nome'] if a['cliente_nome'] else 'BLOQUEIO / ADMIN'
        
        resultado.append({
            'hora': a['data_horario'].split(' ')[1], 
            'cliente': nome_final,
            'servico': a['servico_nome']
        })
    
    return jsonify(resultado)

if __name__ == '__main__':
    app.run(debug=True, port=5000)