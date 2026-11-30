// agora que o RestController no servidor Spring Boot está pronto, podemos alternar entre usar a API remota (true) ou a simulação local (false)
export const USAR_API_REMOTA = true;

// Endereço do servidor local na rede Wi-Fi (IPv4 da máquina + porta do Spring Boot)
export const API_URL = "http://191.52.97.59:8080/itens";

// Lê a mensagem de erro devolvida pela API quando uma requisição falha
export async function lerMensagemDeErro(resposta) {
  try {
    // Converte a resposta HTTP de JSON para objeto JavaScript
    const dados = await resposta.json();
    if (dados.messagem) return dados.messagem;
    if (dados.message) return dados.message;
    if (dados.erro) return dados.erro;
    // Se vier uma lista de erros de validação do Spring (@Valid), junta tudo em linhas
    if (Array.isArray(dados.errors)) {
      return dados.errors.map((e) => e.defaultMessage || e).join("\n");
    }
    return "Erro na requisição (status " + resposta.status + ").";
  } catch {
    // Se a resposta não vier em JSON, lê como texto simples
    const texto = await resposta.text();
    return texto || "Erro inesperado no servidor.";
  }
}

//
// --- simulação teste local - segue as mesmas regras do back end (item e itemservice)
//
//

// Define a mensagem de alerta do estoque (mesma lógica do getStatusEstoque() em Java)
export function calcularStatusEstoque(item) {
  const { estoqueMinimo, quantidadeEstoque } = item;

  // Sem mínimo ou estoque cadastrado, o item não tem controle de reposição
  if (estoqueMinimo == null || quantidadeEstoque == null) {
    return "Sem Controle";
  }

  if (quantidadeEstoque === 0) {
    return "Compra urgente";
  } else if (quantidadeEstoque < estoqueMinimo) {
    return "Atenção: Estoque Abaixo do Mínimo";
  } else if (quantidadeEstoque === estoqueMinimo) {
    return "Estoque Mínimo";
  } else {
    return "Status OK - Acima do Mínimo";
  }
}

// Valida os campos obrigatórios e valores mínimos antes de salvar (espelho do Item.java)
function validarItem(item) {
  if (!item.nome || item.nome.trim() === "") {
    return "O nome do item é obrigatório.";
  }
  if (item.nome.length > 100) {
    return "O nome deve ter no máximo 100 caracteres.";
  }
  if (item.quantidade == null || item.quantidade < 1) {
    return "A quantidade deve ser no mínimo 1.";
  }
  if (!item.categoria || item.categoria.trim() === "") {
    return "A categoria é obrigatória.";
  }
  if (!item.unidadeMedida || item.unidadeMedida.trim() === "") {
    return "Unidade de medida é obrigatória.";
  }
  if (item.precoUnitario != null && item.precoUnitario < 0) {
    return "Atenção, preço não pode ser negativo.";
  }
  if (item.quantidadeEstoque != null && item.quantidadeEstoque < 0) {
    return "Atenção, não é possível adicionar quantidade em estoque negativa.";
  }
  if (item.estoqueMinimo != null && item.estoqueMinimo < 0) {
    return "O estoque não pode ser negativo.";
  }
  return null;
}

// Controla o autoincremento do ID enquanto os dados ficam em memória
let proximoId = 5;

// Lista inicial em memória para teste - antes de ter o servidor Spring Boot rodando
let bancoLocal = [
  {
    id: 1,
    nome: "Arroz Integral",
    quantidade: 2,
    categoria: "Alimentos",
    precoUnitario: 8.5,
    comprado: false,
    unidadeMedida: "kg",
    quantidadeEstoque: 0,
    estoqueMinimo: 2,
  },
  {
    id: 2,
    nome: "Detergente Neutro",
    quantidade: 3,
    categoria: "Limpeza",
    precoUnitario: 2.75,
    comprado: false,
    unidadeMedida: "un",
    quantidadeEstoque: 1,
    estoqueMinimo: 3,
  },
  {
    id: 3,
    nome: "Café Torrado",
    quantidade: 1,
    categoria: "Alimentos",
    precoUnitario: 18.9,
    comprado: true,
    unidadeMedida: "pct",
    quantidadeEstoque: 2,
    estoqueMinimo: 2,
  },
  {
    id: 4,
    nome: "Panetone",
    quantidade: 1,
    categoria: "Sazonal",
    precoUnitario: 24.0,
    comprado: false,
    unidadeMedida: "un",
    quantidadeEstoque: null,
    estoqueMinimo: null,
  },
];

// Monta o objeto final do item incluindo o campo calculado statusEstoque
function montarItemComStatus(item) {
  // O operador "..." (spread) copia todas as propriedades existentes do item
  return {
    ...item,
    comprado: Boolean(item.comprado),
    statusEstoque: calcularStatusEstoque(item),
  };
}

// Lista os itens aplicando filtro de busca por nome e ordenação
export async function listarItensApi({ nome = "", campo = "nome", ordem = "asc" } = {}) {
  if (USAR_API_REMOTA) {
    let url = `${API_URL}?campo=${campo}&ordem=${ordem}`;
    if (nome.trim() !== "") {
      url = `${API_URL}?nome=${encodeURIComponent(nome.trim())}`;
    }
    const resposta = await fetch(url);
    if (!resposta.ok) throw new Error(await lerMensagemDeErro(resposta));
    return await resposta.json();
  }

  // Cria uma cópia da lista local para não alterar a ordem original diretamente
  let resultado = [...bancoLocal];

  // Filtra pelo nome digitado (ignora maiúsculas e minúsculas)
  if (nome.trim() !== "") {
    const termo = nome.trim().toLowerCase();
    resultado = resultado.filter((i) => i.nome.toLowerCase().includes(termo));
  }

  // Ordena a lista comparando dois itens por vez (a e b) pelo campo escolhido
  resultado.sort((a, b) => {
    // Usa -1 quando o valor for null ou undefined para evitar erro na comparação
    let x = a[campo] ?? -1;
    let y = b[campo] ?? -1;
    if (typeof x === "string") x = x.toLowerCase();
    if (typeof y === "string") y = y.toLowerCase();
    if (x < y) return -1;
    if (x > y) return 1;
    return 0;
  });

  // Inverte a lista caso a ordem escolhida seja decrescente
  if (ordem === "desc") {
    resultado.reverse();
  }

  // Percorre a lista e devolve cada item já com o statusEstoque calculado
  return resultado.map(montarItemComStatus);
}

// Cadastra um novo item (quando idEditando é null) ou atualiza um existente
export async function salvarItemApi(dados, idEditando = null) {
  if (USAR_API_REMOTA) {
    const url = idEditando ? `${API_URL}/${idEditando}` : API_URL;
    const metodo = idEditando ? "PUT" : "POST";
    const resposta = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
    if (!resposta.ok) throw new Error(await lerMensagemDeErro(resposta));
    return await resposta.json();
  }

  const erroValidacao = validarItem(dados);
  if (erroValidacao) {
    // Lança um erro que será capturado pelo bloco catch na tela de formulário
    throw new Error(erroValidacao);
  }

  if (idEditando != null) {
    // Procura a posição do item na lista pelo ID
    const indice = bancoLocal.findIndex((i) => i.id === idEditando);
    if (indice === -1) {
      throw new Error(`Item com id ${idEditando} não encontrado.`);
    }
    bancoLocal[indice] = { ...bancoLocal[indice], ...dados, id: idEditando };
    return montarItemComStatus(bancoLocal[indice]);
  } else {
    const novo = { ...dados, id: proximoId++ };
    bancoLocal.push(novo);
    return montarItemComStatus(novo);
  }
}

// Remove um item da lista pelo ID
export async function excluirItemApi(id) {
  if (USAR_API_REMOTA) {
    const resposta = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!resposta.ok) throw new Error(await lerMensagemDeErro(resposta));
    return;
  }

  // Verifica se o ID existe antes de remover (mesma regra de ItemService.java)
  const existe = bancoLocal.some((i) => i.id === id);
  if (!existe) {
    throw new Error(`Item com id ${id} não encontrado.`);
  }
  // Mantém na lista apenas os itens com ID diferente do excluído
  bancoLocal = bancoLocal.filter((i) => i.id !== id);
}

  // Finaliza a compra: soma os itens marcados ao estoque e desmarca todos
export async function finalizarCompraApi() {
  if (USAR_API_REMOTA) {
    const resposta = await fetch(`${API_URL}/finalizar-compra`, {
      method: "POST",
    });
    if (!resposta.ok) throw new Error(await lerMensagemDeErro(resposta));
    return;
  }

  // para usar na simulação local
  const temComprados = bancoLocal.some((i) => i.comprado);
  if (!temComprados) {
    throw new Error("Nenhum item está marcado como comprado.");
  }

  bancoLocal = bancoLocal.map((item) => {
    if (!item.comprado) return item;
    return {
      ...item,
      quantidadeEstoque:
        item.quantidadeEstoque != null
          ? item.quantidadeEstoque + (item.quantidade || 0)
          : null,
      comprado: false,
    };
  });
}
