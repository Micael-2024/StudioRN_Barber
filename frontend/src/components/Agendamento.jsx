import React, { useState, useEffect } from 'react';
import './Agendamento.css';

import { createClient } from '@supabase/supabase-js';

// --- CONFIGURAÇÃO DO SUPABASE ---
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);




// Importe a logo se estiver na pasta src/assets, ou use caminho relativo se estiver na public
// Exemplo se estiver na public/assets/logo.jpg:
const logoPath = "/assets/logo.jpg"; 

const Agendamento = () => {
  // --- ESTADOS ---
  const [etapa, setEtapa] = useState(1);
  // --- ESTADOS DA ETAPA 3 (DATA E HORA) ---
  const [dataAgendamento, setDataAgendamento] = useState(new Date().toISOString().split('T')[0]);
  const [horarioSelecionado, setHorarioSelecionado] = useState(null);

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [loading, setLoading] = useState(false);
  const [observacoes, setObservacoes] = useState('');



  // --- ESTADOS DO ADMIN (NOVO) ---
  const [isAdmin, setIsAdmin] = useState(false);
  const [senhaAdmin, setSenhaAdmin] = useState('');
  const [cliquesLogo, setCliquesLogo] = useState(0); 
  
  // Lista de horários que o barbeiro bloqueou manualmente (ex: almoço extra, sair mais cedo)
  const [horariosBloqueadosPeloBarbeiro, setHorariosBloqueadosPeloBarbeiro] = useState([]);




  // 1. Começa vazio (o Supabase vai preencher)
  const [agendamentosDoDia, setAgendamentosDoDia] = useState([]);

 // 2. Busca os dados e fica vigiando mudanças (REALTIME)
  useEffect(() => {
    
    // A. LIMPEZA GERAL: Toda vez que mudar a data, zera tudo da tela antes de buscar
    setAgendamentosDoDia([]); // Limpa os clientes do dia anterior da tela
    setHorariosBloqueadosPeloBarbeiro([]); // Limpa os bloqueios manuais do dia anterior

    // Função interna que busca os dados
    const fetchDados = async () => {
      // CORREÇÃO: Garante que estamos buscando a data que está no CALENDÁRIO (dataAgendamento)
      const { data, error } = await supabase
        .from('agendamentos')
        .select('*')
        .eq('data_agendamento', dataAgendamento) // <--- O SEGREDO: Busca a data exata do input
        .order('horario', { ascending: true });
      
      if (data) {
          setAgendamentosDoDia(data);
      }
    };

    // 1. Busca inicial
    fetchDados();

    // 2. Liga o Radar do Realtime
    const canal = supabase
      .channel('mudancas-agendamentos') 
      .on(
        'postgres_changes', 
        { event: '*', schema: 'public', table: 'agendamentos' }, 
        (payload) => {
          // Se houver mudança, busca de novo
          fetchDados();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [dataAgendamento]); // <--- IMPORTANTE: Isso faz tudo rodar de novo quando você muda a data!



  

// --- NOVO: Detecta se a aba foi aberta em modo Admin ---
  useEffect(() => {
    // Verifica se tem "?mode=admin" no link da página
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'admin') {
        setEtapa(99); // Pula direto para a tela de senha
    }
  }, []);




  // --- LÓGICA DE LOGIN (VERSÃO FINAL - SEM PYTHON) ---
  const handleLogin = async () => {
    // 1. Verificação básica: se está vazio
    if (!telefone || !nome) {
      alert("Por favor, preencha seu nome e celular.");
      return;
    }

    // 2. Verificação: Nome Completo
    if (!nome.trim().includes(' ')) {
        alert("Por favor, digite seu Nome Completo (Nome e Sobrenome).");
        return;
    }

    setLoading(true);

    try {
      // --- MUDANÇA AQUI: Removemos o Python/Axios ---
      
      // Opcional: Consultamos o Supabase só para saber se é cliente antigo
      // Isso serve para estatísticas futuras ou para dar um "Olá" personalizado
      const { data: historico } = await supabase
        .from('agendamentos')
        .select('id') // Trazemos só o ID para ser mais leve
        .eq('telefone', telefone)
        .limit(1);

      // Se quiser, você pode colocar um console.log aqui para testar
      if (historico && historico.length > 0) {
         console.log("Cliente recorrente identificado no Supabase.");
      }

      // Como seu app salva o nome/telefone na hora de agendar,
      // não precisamos travar nada aqui. Apenas liberamos o acesso.
      setEtapa(2);

    } catch (error) {
      console.error('Erro de conexão:', error);
      alert("Erro ao tentar conectar. Verifique sua internet.");
    } finally {
      setLoading(false);
    }
  };



// --- NOVOS ESTADOS DA TELA DE SERVIÇOS ---
 // --- LISTA DE SERVIÇOS (Atualizada: Sem Pigmentação + Novos Itens) ---
  const [listaServicos, setListaServicos] = useState([
    { id: 1, nome: 'Corte', preco: 30.00, duracao: 40 },
    { id: 2, nome: 'Corte + Sobrancelha', preco: 40.00, duracao: 40 },
    { id: 3, nome: 'Barba', preco: 25.00, duracao: 25 },
    { id: 4, nome: 'Corte + Barba', preco: 50.00, duracao: 60 },
    { id: 5, nome: 'Corte + Barba + Sobrancelha', preco: 55.00, duracao: 70 },
    { id: 6, nome: 'Sobrancelha', preco: 10.00, duracao: 10 },
    { id: 7, nome: 'Selagem', preco: 65.00, duracao: 40 },
    { id: 8, nome: 'Selagem + Corte', preco: 90.00, duracao: 80 },
    { id: 9, nome: 'Pezinho + Finalização', preco: 20.00, duracao: 20 },
    { id: 11, nome: 'Hidratação', preco: 20.00, duracao: 20 },
    { id: 12, nome: 'Alisamento americano', preco: 40.00, duracao: 40 },
    { id: 13, nome: 'Corte + Alisamento americano', preco: 65.00, duracao: 40 },
    { id: 14, nome: 'Depilação nasal', preco: 15.00, duracao: 15 },
    { id: 15, nome: 'Depilação de ouvido', preco: 15.00, duracao: 15 },
  ]);

  const [servicosSelecionados, setServicosSelecionados] = useState([]);
  const [total, setTotal] = useState(0);

  

  // --- FUNÇÃO DE SELEÇÃO (Adicione antes do return) ---
  const toggleServico = (servico) => {
    // Verifica se já está selecionado
    const jaSelecionado = servicosSelecionados.find(s => s.id === servico.id);
    
    if (jaSelecionado) {
        // Remove da lista e subtrai valor
        setServicosSelecionados(prev => prev.filter(s => s.id !== servico.id));
        setTotal(prev => prev - servico.preco);
    } else {
        // Adiciona na lista e soma valor
        setServicosSelecionados(prev => [...prev, servico]);
        setTotal(prev => prev + servico.preco);
    }
  };

  // --- FUNÇÃO DE NAVEGAÇÃO (Adicione antes do return) ---
  const irParaCalendario = () => {
      if (servicosSelecionados.length === 0) {
          alert("Por favor, selecione pelo menos um serviço.");
          return;
      }
      setEtapa(3); // Avança para a próxima etapa
  };

// --- LÓGICA DA ETAPA 3 ---

  // --- LÓGICA INTELIGENTE DE HORÁRIOS ---

  // 1. Calcula a soma exata dos minutos (Ex: 60, 70, 50...)
  const calcularDuracaoTotal = () => {
    return servicosSelecionados.reduce((acc, servico) => acc + servico.duracao, 0);
  };

  // 2. Define quantos horários vai ocupar na agenda
  const precisaHorarioDuplo = () => {
    const totalMinutos = calcularDuracaoTotal();
    // Se passar de 40 min, obriga agendar 2 horários (Bloqueia 80 min na agenda)
    return totalMinutos > 40;
  };

  // 2. Gera os horários (Com pausa para almoço das 12h às 14h)
  const gerarHorarios = () => {
    const horarios = [];
    let hora = 8;
    let min = 0;
    
    // Gera horários até 19h
    while (hora < 19) { 
      
      // FREIO DE MÃO: Para antes de criar o 18:40
      if (hora === 18 && min === 40) {
        break;
      }

      const hStr = hora.toString().padStart(2, '0');
      const mStr = min.toString().padStart(2, '0');
      horarios.push(`${hStr}:${mStr}`);
      
      // Incrementa 40 minutos
      min += 40; 
      if (min >= 60) {
        hora++;
        min -= 60;
      }

      // --- LÓGICA DO ALMOÇO ---
      // Se o relógio bater 12:00, nós forçamos pular para 14:00
      if (hora === 12) {
        hora = 14;
        min = 0;
      }
    }
    return horarios;
  };




// --- FUNÇÃO FINAL: Salva no Supabase e Manda pro WhatsApp ---
  const confirmarAgendamento = async () => {
    
    // 1. Formata os dados
    const dataFormatada = dataAgendamento.split('-').reverse().join('/');
    const servicosTexto = servicosSelecionados.map(s => s.nome).join(', ');
    const valorFormatado = `R$ ${total.toFixed(2).replace('.', ',')}`;

    // 2. SALVA NO BANCO DE DADOS
    const { error } = await supabase.from('agendamentos').insert([{
        cliente: nome,
        telefone: telefone,
        servico: servicosTexto,
        horario: horarioSelecionado,
        data_agendamento: dataAgendamento, 
        preco: total,
        status: 'pendente',
        obs: observacoes,
        slots: precisaHorarioDuplo() ? 2 : 1 // <--- AQUI ESTÁ A MÁGICA
    }]);

    if (error) {
        alert("Erro ao agendar: " + error.message);
        return; // Para tudo se der erro no banco
    }

    // 3. Monta a mensagem pro Zap
    const mensagem = 
      `*NOVO AGENDAMENTO CONFIRMADO!*\n` +
      `--------------------------------\n` +
      `*Cliente:* ${nome}\n` +
      `*Data:* ${dataFormatada}\n` +
      `*Horário:* ${horarioSelecionado}\n` +
      `*Serviços:* ${servicosTexto}\n` +
      `*Valor:* ${valorFormatado}\n` +
      `*Obs:* ${observacoes || 'Nenhuma'}\n` +
      `--------------------------------`;

    const numeroWhatsApp = "5583988435507"; 
    const link = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensagem)}`;

    // 4. Abre o WhatsApp
    window.open(link, '_blank');

    // 5. RESETA O APP (MANTENHA ISSO!)
    // Isso garante que o site volte ao inicio para o próximo cliente
    setTimeout(() => {
        setEtapa(1);
        setServicosSelecionados([]);
        setTotal(0);
        setHorarioSelecionado(null);
        setObservacoes('');
    }, 2000);
  };




// --- FUNÇÕES DO ADMIN (NOVO) ---
  
  // 1. O Segredo da Logo (3 Cliques - Nova Aba)
  const handleLogoClick = () => {
    if (cliquesLogo + 1 >= 3) {
        // Zera o contador na aba atual (do cliente) para ela continuar normal
        setCliquesLogo(0);
        
        // Cria o link com o código secreto "?mode=admin"
        const urlAtual = new URL(window.location.href);
        urlAtual.searchParams.set('mode', 'admin');
        
        // Abre esse link em uma NOVA guia ('_blank')
        window.open(urlAtual.toString(), '_blank');
    } else {
        setCliquesLogo(prev => prev + 1);
    }
  };

  // 2. Verificar Senha
  const handleLoginAdmin = () => {
    if (senhaAdmin === '272718') { // SENHA DO BARBEIRO
        setIsAdmin(true);
        setEtapa(5); // Entra no Painel
    } else {
        alert("Senha incorreta!");
        setEtapa(1);
    }
    setSenhaAdmin('');
  };



  // 3. Marcar como Pago (Instantâneo)
  const toggleStatusAgendamento = async (id, statusAtual) => {
    const novoStatus = statusAtual === 'concluido' ? 'pendente' : 'concluido';
    
    // 1. ATUALIZA A TELA IMEDIATAMENTE (O segredo está aqui!)
    // Isso faz o botão mudar de cor na hora, sem esperar a internet
    setAgendamentosDoDia(prev => prev.map(item => 
        item.id === id ? { ...item, status: novoStatus } : item
    ));

    // 2. DEPOIS ATUALIZA O BANCO EM SILÊNCIO
    const { error } = await supabase
        .from('agendamentos')
        .update({ status: novoStatus })
        .eq('id', id);

    // Se der erro no banco, a gente avisa (mas raramente acontece)
    if (error) {
        console.error('Erro ao atualizar:', error);
        alert('Erro de conexão! O status não foi salvo.');
    }
  };



  // 4. Bloquear/Desbloquear Horário (Versão Instantânea)
  const toggleBloqueioHorario = async (horario) => {
    // Verifica se já tem algo nesse horário (Cliente ou Bloqueio)
    const itemNoHorario = agendamentosDoDia.find(a => a.horario === horario);

    try {
        if (itemNoHorario) {
            // --- CENÁRIO: DESBLOQUEAR (REMOVER) ---
            if (itemNoHorario.cliente === 'BLOQUEIO') {
                
                // 1. ATUALIZA A TELA NA HORA (Sem esperar o banco)
                setAgendamentosDoDia(prev => prev.filter(item => item.id !== itemNoHorario.id));

                // 2. Manda apagar no banco em segundo plano
                await supabase.from('agendamentos').delete().eq('id', itemNoHorario.id);
            
            } else {
                alert("Este horário já tem um cliente agendado!");
            }
        } else {
            // --- CENÁRIO: BLOQUEAR (CRIAR) ---
            
            // 1. Cria um ID temporário só para a tela não quebrar
            const idProvisorio = Date.now();

            const novoBloqueio = {
                id: idProvisorio, 
                cliente: 'BLOQUEIO',
                telefone: '00000000000',
                servico: 'Bloqueio Adm',
                horario: horario,
                data_agendamento: dataAgendamento, 
                preco: 0,
                status: 'bloqueado',
                slots: 1
            };

            // 2. ATUALIZA A TELA NA HORA (Pinta de vermelho instantaneamente)
            setAgendamentosDoDia(prev => [...prev, novoBloqueio]);

            // 3. Salva no banco e pega o ID real
            const { data, error } = await supabase.from('agendamentos').insert([{
                cliente: 'BLOQUEIO',
                telefone: '00000000000',
                servico: 'Bloqueio Adm',
                horario: horario,
                data_agendamento: dataAgendamento, 
                preco: 0,
                status: 'bloqueado',
                slots: 1
            }]).select(); // .select() é importante para pegar o ID real que o banco criou
            
            // 4. Se salvou com sucesso, troca o ID provisório pelo ID real no nosso estado local
            if (data && data[0]) {
                setAgendamentosDoDia(prev => prev.map(item => 
                    item.id === idProvisorio ? { ...item, id: data[0].id } : item
                ));
            }

            if(error) {
                alert("Erro ao bloquear: " + error.message);
                // Se deu erro, desfaz a pintura vermelha
                setAgendamentosDoDia(prev => prev.filter(item => item.id !== idProvisorio));
            }
        }
    } catch (err) {
        console.error("Erro no bloqueio:", err);
    }
  };



  // 5. Calcular Faturamento (Soma só os 'concluido')
  const calcularFaturamento = () => {
    return agendamentosDoDia
        .filter(item => item.status === 'concluido')
        .reduce((acc, item) => acc + item.preco, 0);
  };

// 6. Cancelar Agendamento (O Cliente não veio)
  const cancelarAgendamento = async (id) => {
    // Pergunta de segurança para não apagar sem querer
    const confirmacao = window.confirm("O cliente furou? \nIsso vai excluir o agendamento e liberar o horário para outra pessoa.");

    if (confirmacao) {
        const { error } = await supabase
            .from('agendamentos')
            .delete()
            .eq('id', id);

        if (error) {
            alert("Erro ao cancelar: " + error.message);
        }
        // O Realtime já vai tirar ele da tela sozinho!
    }
  };




  return (
    <div className="app-container">
      
      {/* ==================================================================
          ETAPA 1: IDENTIFICAÇÃO
         ================================================================== */}
      {etapa === 1 && (
        <div className="w-full max-w-md bg-white shadow-[0_0_20px_rgba(192,192,192,0.3)] rounded-xl overflow-hidden min-h-[600px] flex flex-col">
            
            {/* HEADER PRETO */}
            <div className="bg-black py-6 px-4 flex justify-center items-center border-b-4 border-zinc-800 relative overflow-hidden shadow-xl z-10">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-700/30 via-black to-black pointer-events-none"></div>

                <div className="relative z-20 flex items-center gap-4">
                    {/* Imagem da Logo */}
                    <img src={logoPath}
                      onClick={handleLogoClick}
                      alt="Studio RN"
                      className="h-24 w-24 object-cover rounded-full border-2 border-zinc-600/50 shadow-[0_0_15px_rgba(200,200,200,0.15)]"
                      onError={(e) => {e.target.style.display='none'}}
                    />

                    <div className="text-center">
                        <h1 className="text-2xl font-bold tracking-wider text-metal drop-shadow-md whitespace-nowrap">Studio RN Barber</h1>
                        <p className="text-[10px] tracking-[0.3em] text-gray-400 mt-1 uppercase">ELEGÂNCIA & PRECISÃO</p>
                    </div>
                </div>
            </div>

            {/* CORPO DO FORMULÁRIO */}
            <div className="flex-1 p-8 flex flex-col justify-center bg-gray-50">
                <h2 className="text-3xl font-extrabold text-center mb-2 text-metal-dark uppercase">Identifique-se</h2>
                
                <p className="text-center text-gray-500 mb-8 text-sm font-medium">
                    Para que o barbeiro saiba quem é você. E possa entrar em contato se necessário.
                </p>

                <div className="space-y-5">
                    {/* Input Telefone */}
                    <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <span className="text-gray-600 font-bold group-focus-within:text-black">🇧🇷 +55</span>
                        </div>
                        <input 
                            type="tel" 
                            className="block w-full pl-20 pr-3 py-4 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-gray-500 bg-gray-50 font-bold text-gray-700 transition-colors" 
                            placeholder="Seu celular"
                            value={telefone}
                            onChange={(e) => setTelefone(e.target.value)}
                        />
                    </div>

                    {/* Input Nome - ATUALIZADO */}
                    <input 
                        type="text" 
                        className="block w-full px-4 py-4 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-gray-500 bg-gray-50 font-bold text-gray-700 transition-colors" 
                        placeholder="Nome completo" 
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                    />

                    {/* Botão Continuar */}
                    <div className="block w-full mt-8">
                        <button 
                            type="button" 
                            onClick={handleLogin}
                            disabled={loading}
                            className="w-full bg-black py-4 rounded-lg shadow-lg hover:bg-gray-900 transition duration-300 border border-gray-600 group relative overflow-hidden"
                        >
                            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-shimmer"></div>
                            <span className="text-metal font-bold text-lg tracking-wider">
                                {loading ? "ENTRANDO..." : "CONTINUAR ▼"}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
            
            {/* RODAPÉ (LINKS) */}
            <div className="bg-black p-4 border-t border-gray-800">
                <div className="flex justify-center items-center gap-8">
                    
                    {/* Botão Localização */}
                    <a href="https://www.google.com/maps/search/?api=1&query=Rua+Orlando+do+Rêgo+Luna+51" target="_blank" rel="noreferrer" className="group flex flex-col items-center gap-1 cursor-pointer no-underline">
                        <div className="p-2 rounded-full border border-gray-700 bg-zinc-900 group-hover:border-blue-500 group-hover:text-blue-500 text-gray-400 transition-all duration-300 shadow-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
                            </svg>
                        </div>
                        <span className="text-[10px] text-gray-600 group-hover:text-gray-300 transition-colors uppercase tracking-widest">Localização</span>
                    </a>

                    {/* Botão WhatsApp */}
                    <a href="https://wa.me/558386313773" target="_blank" rel="noreferrer" className="group flex flex-col items-center gap-1 cursor-pointer no-underline">
                        <div className="p-2 rounded-full border border-gray-700 bg-zinc-900 group-hover:border-green-500 group-hover:text-green-500 text-gray-400 transition-all duration-300 shadow-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.015-1.04 2.479 0 1.463 1.065 2.876 1.213 3.075.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.086 1.757-.719 2.005-1.414.247-.695.247-1.287.173-1.412z"/>
                            </svg>
                        </div>
                        <span className="text-[10px] text-gray-600 group-hover:text-gray-300 transition-colors uppercase tracking-widest">WhatsApp</span>
                    </a>

                    {/* Botão Instagram */}
                    <a href="https://www.instagram.com/studiornbarber?igsh=dHc0NWdqaHVtaGt1" target="_blank" rel="noreferrer" className="group flex flex-col items-center gap-1 cursor-pointer no-underline">
                        <div className="p-2 rounded-full border border-gray-700 bg-zinc-900 group-hover:border-pink-500 group-hover:text-pink-500 text-gray-400 transition-all duration-300 shadow-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                            </svg>
                        </div>
                        <span className="text-[10px] text-gray-600 group-hover:text-gray-300 transition-colors uppercase tracking-widest">Instagram</span>
                    </a>

                </div>
            </div>
        </div>
      )}

      
      {/* ==================================================================
          ETAPA 2: SERVIÇOS (Com ajuste de espaçamento no rodapé)
         ================================================================== */}
      {etapa === 2 && (
        <div className="w-full max-w-md bg-zinc-900 shadow-[0_0_20px_rgba(192,192,192,0.2)] rounded-xl overflow-hidden min-h-screen sm:min-h-[700px] flex flex-col relative border border-gray-800 animate-in fade-in zoom-in duration-300">
            
            {/* Header */}
            <div className="bg-black p-6 flex items-center justify-between border-b border-gray-700 shadow-md z-10">
                <button onClick={() => setEtapa(1)} className="text-gray-400 hover:text-white transition text-sm flex items-center gap-1">
                    ❮ Voltar
                </button>
                <h2 className="text-xl font-bold tracking-wider text-metal uppercase">Serviços</h2>
                <div className="w-10"></div>
            </div>

            {/* Lista com scroll - AQUI FOI FEITO O AJUSTE: pb-44 */}
           <div className="flex-1 p-4 pb-44 overflow-y-auto" id="container-servicos">
                {listaServicos.length === 0 ? (
                    <p className="text-gray-500 text-sm mb-6 text-center animate-pulse pt-10">Carregando serviços...</p>
                ) : (
                    listaServicos.map((servico) => {
                        const isSelected = servicosSelecionados.some(s => s.id === servico.id);
                        return (
                            <div 
                                key={servico.id}
                                onClick={() => toggleServico(servico)}
                                // ALTERAÇÃO 1: Adicionei 'gap-4' aqui para separar os itens
                                className={`cursor-pointer rounded-lg p-5 mb-3 flex justify-between items-center gap-4 transition-all group border ${
                                    isSelected 
                                    ? 'bg-zinc-700 border-white' 
                                    : 'bg-zinc-800 border-zinc-700 hover:border-gray-500'
                                }`}
                            >
                                {/* ALTERAÇÃO 2: Adicionei 'flex-1' para o texto quebrar linha se for grande */}
                                <div className="flex-1">
                                    <h3 className={`font-bold text-lg leading-tight transition ${isSelected ? 'text-white' : 'text-gray-200 group-hover:text-white'}`}>
                                        {servico.nome}
                                    </h3>
                                    <p className="text-xs text-gray-500 mt-1">{servico.duracao} min</p>
                                </div>
                                
                                {/* Preço fica fixo na direita sem ser empurrado */}
                                <span className="font-bold text-metal text-xl whitespace-nowrap">
                                    R$ {servico.preco.toFixed(2).replace('.', ',')}
                                </span>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Footer Fixo */}
            <div className="absolute bottom-0 w-full bg-black/95 backdrop-blur-sm border-t border-gray-700 p-6 shadow-2xl">
                <div className="flex justify-between items-end mb-4">
                    <span className="text-gray-400 text-sm uppercase tracking-widest">Total Estimado</span>
                    <span className="text-2xl font-bold text-metal">
                        R$ {total.toFixed(2).replace('.', ',')}
                    </span>
                </div>
                <button 
                    onClick={irParaCalendario} 
                    className="w-full bg-gradient-to-r from-gray-800 to-black border border-gray-600 text-white font-bold py-4 rounded-lg hover:border-gray-400 transition duration-300 shadow-lg group relative overflow-hidden"
                >
                    <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:animate-shimmer"></div>
                    <span className="tracking-widest text-metal">AGENDAR HORÁRIO ➤</span>
                </button>
            </div>
        </div>
      )}


{/* ==================================================================
          ETAPA 3: CALENDÁRIO & HORÁRIOS (11:20, 17:20 e 18:00 liberados para Duplos)
         ================================================================== */}
      {etapa === 3 && (
        <div className="w-full max-w-lg bg-zinc-900 shadow-[0_0_20px_rgba(192,192,192,0.2)] rounded-xl overflow-hidden min-h-screen sm:min-h-[700px] flex flex-col relative border border-gray-800 animate-in fade-in zoom-in duration-300">
            
            {/* Header */}
            <div className="bg-black p-6 flex items-center justify-between border-b border-gray-700 shadow-md z-10">
                <button onClick={() => setEtapa(2)} className="text-gray-400 hover:text-white transition text-sm flex items-center gap-1">
                    ❮ Voltar
                </button>
                <h2 className="text-xl font-bold tracking-wider text-metal uppercase">Data & Hora</h2>
                <div className="w-10"></div>
            </div>

            {/* Corpo Scrollável */}
            <div className="flex-1 p-6 pb-44 overflow-y-auto">
                
                {/* Input de Data */}
                <label className="text-gray-400 text-sm uppercase tracking-widest mb-2 block font-bold">Escolha o dia:</label>
                <input
                  type="date"
                  value={dataAgendamento}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setDataAgendamento(e.target.value)}
                  className="w-full p-4 bg-zinc-800 border border-zinc-600 rounded-lg text-white font-bold text-lg focus:outline-none focus:border-gray-400 mb-8"
                  style={{colorScheme: 'dark'}}
                />

                {/* Aviso Dinâmico */}
                <div className={`mb-6 p-3 rounded border transition-colors duration-300 ${precisaHorarioDuplo() ? 'bg-blue-900/20 border-blue-500/30' : 'bg-zinc-800/50 border-zinc-700/50'}`}>
                    <p className="text-xs text-gray-400 text-center">
                      Duração total estimada:
                      <span className={`block text-lg font-bold mt-1 ${precisaHorarioDuplo() ? 'text-blue-400' : 'text-white'}`}>
                        {calcularDuracaoTotal()} min ({precisaHorarioDuplo() ? 'Ocupa 2 horários' : '1 Horário'})
                      </span>
                    </p>
                </div>

                {/* Grid de Horários */}
                <label className="text-gray-400 text-sm uppercase tracking-widest mb-4 block font-bold">Horários Disponíveis:</label>
                
                <div className="grid grid-cols-4 gap-3 mb-4">
                  {gerarHorarios().map((horario, index, array) => {
                    
                    // --- 1. VERIFICAÇÃO REAL (OLHANDO O BANCO DE DADOS) ---
                    const bloqueioManual = horariosBloqueadosPeloBarbeiro.includes(horario);
                    const clienteAqui = agendamentosDoDia.find(a => a.horario === horario);
                    const horarioAnterior = array[index - 1];
                    const clienteAnterior = agendamentosDoDia.find(a => a.horario === horarioAnterior);
                    const vizinhoInvadindo = clienteAnterior && clienteAnterior.slots === 2;

                    // O horário está ocupado se qualquer um acima for verdade
                    const estaOcupado = bloqueioManual || clienteAqui || vizinhoInvadindo;


                    // --- 2. PREPARAÇÃO PARA SERVIÇO DUPLO ---
                    const exigeDuplo = precisaHorarioDuplo();
                    const proximoHorario = array[index + 1];
                    
                    let proximoEstaOcupado = false;
                    if (proximoHorario) {
                        const bloqueioProx = horariosBloqueadosPeloBarbeiro.includes(proximoHorario);
                        const clienteProx = agendamentosDoDia.find(a => a.horario === proximoHorario);
                        if (bloqueioProx || clienteProx) proximoEstaOcupado = true;
                    }

                    let proximoEhVizinho = false;
                    if (proximoHorario) {
                        const [h1, m1] = horario.split(':').map(Number);
                        const [h2, m2] = proximoHorario.split(':').map(Number);
                        if (((h2 * 60 + m2) - (h1 * 60 + m1)) === 40) proximoEhVizinho = true;
                    }


                    // --- 3. A LÓGICA DE BLOQUEIO (AGORA COM EXCEÇÕES!) ---
                    let bloqueado = false;

                    // Regra 1: Se já tem gente aqui, bloqueia.
                    if (estaOcupado) bloqueado = true;

                    // Regra 2: Se for serviço DUPLO
                    if (exigeDuplo && !bloqueado) {
                        
                        // 🔥 A CORREÇÃO ESTÁ AQUI: Lista de horários que PODEM estourar o tempo
                        // 11:20 -> Pode invadir o almoço (termina 12:40)
                        // 18:00 -> Pode fazer hora extra (termina 19:20)
                        const ehHorarioPermitido = horario === '11:20' || horario === '18:00';

                        if (!ehHorarioPermitido) {
                            // Para todos os outros, precisa ter vizinho livre e grudado
                            if (!proximoEhVizinho || proximoEstaOcupado) {
                                bloqueado = true;
                            }
                        } else {
                            // Se for 11:20 ou 18:00, só bloqueia se o PRÓXIMO existir e estiver ocupado
                            // (No caso do 18:00 nem tem próximo, então libera geral)
                            if (proximoEhVizinho && proximoEstaOcupado) {
                                bloqueado = true;
                            }
                        }
                    }

                    // --- 4. SELEÇÃO VISUAL ---
                    let estaSelecionado = false;
                    if (horarioSelecionado) {
                        if (horario === horarioSelecionado) estaSelecionado = true;
                        
                        if (exigeDuplo && horarioSelecionado === array[index - 1] && !bloqueado) {
                             const [hPrev, mPrev] = array[index-1].split(':').map(Number);
                             const [hCurr, mCurr] = horario.split(':').map(Number);
                             if (((hCurr * 60 + mCurr) - (hPrev * 60 + mPrev)) === 40) {
                                 estaSelecionado = true;
                             }
                        }
                    }

                    return (
                      <button
                        key={horario}
                        disabled={bloqueado}
                        onClick={() => setHorarioSelecionado(horario)}
                        className={`
                          py-3 rounded text-sm font-bold transition duration-200 border relative
                          ${bloqueado 
                            ? 'bg-zinc-800 text-zinc-600 border-zinc-800 cursor-not-allowed opacity-50 decoration-slice line-through'
                            : estaSelecionado
                              ? 'bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.3)] scale-105 z-10'
                              : 'bg-transparent text-gray-300 border-gray-600 hover:border-white hover:text-white'
                          }
                        `}
                      >
                        {horario}
                        {estaSelecionado && (
                            <span className="absolute -top-2 -right-2 w-4 h-4 bg-green-500 rounded-full border-2 border-black flex items-center justify-center">
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="text-black">
                                    <polyline points="20 6 9 17 4 12"></polyline>
                                </svg>
                            </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-center mt-4 p-3 bg-yellow-900/20 rounded border border-yellow-600/30">
                    <p className="text-[11px] text-yellow-500 text-center font-bold tracking-wide">
                      ⚠️ IMPORTANTE: Serviços longos ocupam 2 horários consecutivos.
                    </p>
                </div>
            </div>

            {/* Footer Fixo */}
            <div className="absolute bottom-0 w-full bg-black/95 backdrop-blur-sm border-t border-gray-700 p-6 shadow-2xl">
                <button 
                    onClick={() => setEtapa(4)}
                    disabled={!horarioSelecionado}
                    className={`
                        w-full border font-bold py-4 rounded-lg transition duration-300 shadow-lg group relative overflow-hidden
                        ${!horarioSelecionado 
                            ? 'bg-zinc-800 border-zinc-700 text-gray-500 cursor-not-allowed' 
                            : 'bg-white text-black border-white hover:bg-gray-200'
                        }
                    `}
                >
                    <span className="tracking-widest">
                        {horarioSelecionado ? "FINALIZAR AGENDAMENTO ✓" : "SELECIONE UM HORÁRIO"}
                    </span>
                </button>
            </div>
        </div>
      )}

{/* ==================================================================
          ETAPA 4: RESUMO & WHATSAPP (Lista de serviços limpa: Sem preço individual)
         ================================================================== */}
      {etapa === 4 && (
        <div className="w-full max-w-2xl bg-zinc-900 shadow-[0_0_30px_rgba(0,0,0,0.5)] rounded-xl overflow-hidden min-h-screen sm:min-h-[600px] flex flex-col relative border border-gray-800 mx-auto animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="bg-black p-6 flex items-center justify-between border-b border-zinc-800">
                <button onClick={() => setEtapa(3)} className="text-gray-400 hover:text-white transition text-sm flex items-center gap-1">❮ Voltar</button>
                <h2 className="text-xl font-bold tracking-wider text-metal uppercase">Resumo</h2>
                <div className="w-8"></div>
            </div>

            <div className="p-8 flex-1 overflow-y-auto">
                {/* Header Data/Hora */}
                <div className="bg-gradient-to-br from-zinc-800 to-black p-6 rounded-lg border border-zinc-700 text-center mb-8 shadow-lg flex items-center justify-around gap-4">
                    <div>
                        <p className="text-gray-400 text-[10px] uppercase tracking-widest mb-1">Data</p>
                        <h3 className="text-3xl font-bold text-white">{dataAgendamento.split('-').reverse().join('/')}</h3>
                    </div>
                    <div className="w-px h-10 bg-zinc-700"></div>
                    <div>
                         <p className="text-gray-400 text-[10px] uppercase tracking-widest mb-1">Horário</p>
                        <p className="text-3xl text-green-400 font-bold">{horarioSelecionado}</p>
                    </div>
                </div>

                {/* Lista de Serviços (SEM PREÇO INDIVIDUAL AGORA) */}
                <div className="mb-6">
                    <h4 className="text-gray-500 text-xs uppercase tracking-widest mb-3 border-b border-gray-800 pb-2 font-bold">Serviços Selecionados</h4>
                    <ul className="space-y-3 bg-zinc-800/30 p-6 rounded-lg border border-zinc-700/30">
                        {servicosSelecionados.map((s) => (
                            <li key={s.id} className="flex items-center text-lg">
                                {/* Removi o justify-between e o span do preço */}
                                <span className="text-gray-200 flex items-center gap-3">
                                    <span className="text-green-500 text-xs">●</span> {s.nome}
                                </span>
                            </li>
                        ))}
                        <li className="pt-4 mt-2 border-t border-zinc-700/50 flex justify-between items-center text-xs text-gray-400">
                            <span>Tempo estimado</span>
                            <span>{calcularDuracaoTotal()} min</span>
                        </li>
                    </ul>
                </div>

                <div className="mb-6">
                    <label className="text-gray-500 text-xs uppercase tracking-widest mb-2 block font-bold">Observações (Opcional)</label>
                    <textarea rows="3" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-4 text-white focus:outline-none focus:border-gray-500 text-base placeholder-zinc-600 resize-none transition-colors" placeholder="Ex: Não gosto de conversar muito, prefiro a barba mais baixa..."></textarea>
                </div>

                <div className="flex justify-between items-center border-t border-gray-800 pt-6 mt-4">
                    <div className="flex flex-col">
                        <span className="text-gray-400 font-bold uppercase tracking-wider text-sm">Valor Total</span>
                        <span className="text-gray-600 text-xs">Pagamento no local</span>
                    </div>
                    <span className="text-5xl font-bold text-green-500">R$ {total.toFixed(2).replace('.', ',')}</span>
                </div>
            </div>

            <div className="p-6 bg-black border-t border-zinc-800">
                {/* BOTÃO CORRETO: Chama a função que salva no Supabase */}
                <button 
                    onClick={confirmarAgendamento}
                    className="w-full bg-white text-black font-bold py-4 rounded-lg hover:bg-gray-200 transition duration-300 shadow-[0_0_15px_rgba(255,255,255,0.4)] tracking-widest"
                >
                    CONFIRMAR AGENDAMENTO ✓
                </button>
            </div>
        </div>
      )}




{/* ==================================================================
          ETAPA 99: LOGIN SECRETO (SENHA)
         ================================================================== */}
      {etapa === 99 && (
        <div className="w-full max-w-md bg-zinc-900 rounded-xl p-8 flex flex-col justify-center items-center min-h-[400px] border border-red-900/50 mx-auto shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="w-16 h-16 bg-red-900/20 rounded-full flex items-center justify-center mb-4 text-3xl">🔒</div>
            <h2 className="text-red-500 font-bold text-xl mb-6 tracking-widest uppercase">Acesso Restrito</h2>
            
            <input 
                type="password" 
                value={senhaAdmin}
                onChange={(e) => setSenhaAdmin(e.target.value)}
                placeholder="Digite a senha..."
                className="w-full p-4 bg-black border border-zinc-700 rounded text-center text-white text-xl mb-6 focus:border-red-500 outline-none transition-colors"
                autoFocus
            />
            
            <div className="flex gap-3 w-full">
                <button onClick={() => setEtapa(1)} className="flex-1 py-4 bg-zinc-800 text-gray-400 font-bold rounded hover:bg-zinc-700 transition">CANCELAR</button>
                <button onClick={handleLoginAdmin} className="flex-1 py-4 bg-red-600 text-white font-bold rounded hover:bg-red-700 transition shadow-lg shadow-red-900/20">ENTRAR</button>
            </div>
        </div>
      )}

      {/* ==================================================================
          ETAPA 5: PAINEL DO BARBEIRO (ADMIN)
         ================================================================== */}
      {etapa === 5 && isAdmin && (
        <div className="w-full max-w-2xl bg-zinc-950 shadow-2xl rounded-xl overflow-hidden min-h-screen flex flex-col relative border border-zinc-800 mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {/* Header Admin */}
            <div className="bg-gradient-to-r from-red-900/20 to-black border-b border-red-900/30 p-6 flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-black text-red-500 uppercase tracking-wider flex items-center gap-2">
                        <span className="text-2xl">⚡</span> Painel Admin
                    </h2>
                    <p className="text-zinc-500 text-xs mt-1">Controle total do dia</p>
                </div>
                <div className="text-right bg-black/50 p-3 rounded-lg border border-zinc-800">
                    <p className="text-zinc-400 text-[10px] uppercase tracking-widest mb-1">Faturamento Hoje</p>
                    <p className="text-2xl font-bold text-green-500">R$ {calcularFaturamento().toFixed(2)}</p>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-zinc-800">
                

{/* --- ADICIONE ISTO LOGO ABAIXO DA DIV DO HEADER ADMIN --- */}
            <div className="px-6 pt-4">
                <label className="text-zinc-500 text-xs font-bold uppercase mb-1 block">Gerenciar dia:</label>
                <input 
                    type="date" 
                    value={dataAgendamento} 
                    onChange={(e) => setDataAgendamento(e.target.value)} 
                    className="w-full p-2 bg-zinc-900 border border-zinc-700 rounded text-white" 
                    style={{colorScheme:'dark'}}
                />
            </div>



                {/* 1. SEÇÃO DE AGENDA (Checklist) */}
                <div className="mb-10">
                    <h3 className="text-gray-200 text-sm uppercase tracking-widest mb-4 font-bold border-l-4 border-red-600 pl-3">
                        Agendamentos
                    </h3>
                    



                    <div className="space-y-3">
                        {agendamentosDoDia
                            .filter(item => item.cliente !== 'BLOQUEIO') // <--- ADICIONE ESTA LINHA
                            .sort((a, b) => a.horario.localeCompare(b.horario))
                            .map((item) => (
                            <div key={item.id} className={`flex justify-between items-center p-3 mb-2 rounded-lg border transition-all duration-300 ${item.status === 'concluido' ? 'bg-zinc-900/40 border-zinc-800 opacity-50' : 'bg-zinc-900 border-zinc-700 shadow-sm'}`}>
                                
                                {/* ESQUERDA: Horário e Nome */}
                                <div className="flex items-center gap-3">
                                    {/* Horário (Menor e mais limpo) */}
                                    <div className={`font-mono text-sm font-bold px-2 py-1 rounded ${item.status === 'concluido' ? 'bg-zinc-800 text-zinc-600' : 'bg-white text-black'}`}>
                                        {item.horario}
                                    </div>
                                    
                                    {/* Informações do Cliente */}
                                    <div className="flex flex-col">
                                        <span className={`font-bold text-sm leading-tight ${item.status === 'concluido' ? 'text-zinc-500 line-through' : 'text-gray-200'}`}>
                                            {item.cliente}
                                        </span>
                                        <span className="text-[10px] text-zinc-500 uppercase tracking-wide truncate max-w-[120px] sm:max-w-[200px]">
                                            {item.servico}
                                        </span>
                                    </div>
                                </div>
                                
                                {/* DIREITA: Botões de Ação */}
                                <div className="flex items-center gap-2">
                                    
                                    {/* Botão Cancelar (Discreto: só aparece o ícone) */}
                                    {item.status !== 'concluido' && (
                                        <button 
                                            onClick={() => cancelarAgendamento(item.id)}
                                            className="p-2 rounded text-zinc-600 hover:text-red-500 hover:bg-red-900/10 transition-colors"
                                            title="Cancelar"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                                        </button>
                                    )}

                                    {/* Botão Receber (Compacto) */}
                                    <button 
                                        onClick={() => toggleStatusAgendamento(item.id, item.status)}
                                        className={`
                                            px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider border transition-all flex items-center gap-1
                                            ${item.status === 'concluido' 
                                                ? 'bg-transparent text-green-700 border-transparent cursor-default' 
                                                : 'bg-green-600 text-white border-green-500 hover:bg-green-500 shadow-lg shadow-green-900/20'
                                            }
                                        `}
                                    >
                                        {item.status === 'concluido' ? (
                                            <><span>PAGO</span> ✓</>
                                        ) : (
                                            <>
                                                <span>Receber</span>
                                                <span className="bg-black/20 px-1 rounded ml-1">R$ {item.preco}</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        ))}





                        {agendamentosDoDia.length === 0 && (
                            <div className="text-center py-10 bg-zinc-900/30 rounded-lg border border-dashed border-zinc-800 text-zinc-600">
                                Nenhum agendamento para hoje ainda.
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. SEÇÃO DE BLOQUEIOS (Grade) */}
                <div className="mb-6">
                    <h3 className="text-gray-200 text-sm uppercase tracking-widest mb-4 font-bold border-l-4 border-orange-600 pl-3">
                        Bloquear Horários
                    </h3>
                    <p className="text-xs text-zinc-500 mb-4 bg-zinc-900/50 p-2 rounded inline-block border border-zinc-800">
                        👆 Clique nos horários para <span className="text-red-400 font-bold">fechar</span> ou <span className="text-green-400 font-bold">abrir</span> a agenda manualmente.
                    </p>
                    



                    <div className="grid grid-cols-4 gap-2">
                        {gerarHorarios().map((horario, index, array) => {
                            // Busca o que tem nesse horário no banco
                            const itemAqui = agendamentosDoDia.find(a => a.horario === horario);
                            
                            // Verifica vizinhos (para slots duplos)
                            const horarioAnterior = array[index - 1];
                            const itemAnterior = agendamentosDoDia.find(a => a.horario === horarioAnterior);
                            const ocupadoPeloVizinho = itemAnterior && itemAnterior.slots === 2;

                            // Definições de Estado
                            const estaBloqueadoManual = itemAqui && itemAqui.cliente === 'BLOQUEIO';
                            // Tem cliente real se tiver item e NÃO for bloqueio (ou se for vizinho real)
                            const temClienteReal = (itemAqui && itemAqui.cliente !== 'BLOQUEIO') || (ocupadoPeloVizinho && itemAnterior?.cliente !== 'BLOQUEIO');
                            
                            const vizinhoBloqueado = ocupadoPeloVizinho && itemAnterior?.cliente === 'BLOQUEIO';
                            const finalBloqueado = estaBloqueadoManual || vizinhoBloqueado;

                            return (
                                <button
                                    key={horario}
                                    onClick={() => toggleBloqueioHorario(horario)}
                                    disabled={!!temClienteReal} 
                                    className={`
                                        py-3 rounded-md text-xs font-bold border transition-all relative
                                        ${temClienteReal 
                                            ? 'bg-blue-900/20 border-blue-900/50 text-blue-500 cursor-not-allowed opacity-50' 
                                            : finalBloqueado
                                                ? 'bg-red-900/20 border-red-600 text-red-500 shadow-[inset_0_0_10px_rgba(220,38,38,0.2)]'
                                                : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-white hover:border-gray-500'
                                        }
                                    `}
                                >
                                    {horario}
                                </button>
                            );
                        })}
                    </div>
                </div>

            </div>

            {/* Footer Admin */}
            <div className="p-4 bg-black border-t border-zinc-800 flex justify-between items-center z-10">
                <button onClick={() => { setEtapa(1); setIsAdmin(false); }} className="text-zinc-500 hover:text-white text-sm font-bold flex items-center gap-2 transition-colors">
                    <span>←</span> Sair do Painel
                </button>
                <div className="text-[10px] text-zinc-700 uppercase tracking-widest font-bold">Sistema Admin v1.0</div>
            </div>
        </div>
      )}

    </div>
  );
};

export default Agendamento;