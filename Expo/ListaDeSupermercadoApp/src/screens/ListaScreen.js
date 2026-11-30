import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

// importa as funções prontas do api.js (listagem, salvamento e exclusão e finalização de compra)
import { 
  excluirItemApi, 
  listarItensApi, 
  salvarItemApi,
  finalizarCompraApi, } from "../api";

const CAMPOS = [
  { valor: "nome", rotulo: "Nome" },
  { valor: "quantidade", rotulo: "Qtd" },
  { valor: "categoria", rotulo: "Categoria" },
  { valor: "precoUnitario", rotulo: "Preço" },
];

//define a cor do texto de acordo com o aviso de estoque
function corDoStatus(status) {
  if (!status) return "#888";
  if (status.includes("urgente") || status.includes("Abaixo")) {
    return "#c62828"; //vermelho (estoque zerado ou abaixo do mínimo)
  }
  if (status === "Estoque Mínimo") {
    return "#ef6c00"; //laranja (atingiu exatamente o mínimo)
  }
  if (status.includes("Status OK")) {
    return "#2e7d32"; //verde (acima do mínimo)
  }
  return "#757575"; //cinza (sem controle de estoque)
}

export default function ListaScreen({ navigation }) {
  const [itens, setItens] = useState([]);
  const [busca, setBusca] = useState("");
  const [campo, setCampo] = useState("nome");
  const [ordem, setOrdem] = useState("asc");
  const [erro, setErro] = useState("");

  async function carregarItens() {
    try {

    //busca e ordena direto pelo api.js (funciona tanto local quanto na API remota)
      const dados = await listarItensApi({ nome: busca, campo, ordem });
       setItens(dados);
       setErro("");
     } catch (e) {
      setErro(
        e.message ||
          "Não foi possível carregar os itens. Confira a conexão com a API."
      );
    }
  }

  // Recarrega quando a tela aparece e quando busca ou ordenação mudam
  useFocusEffect(
    useCallback(() => {
      carregarItens();
    }, [busca, campo, ordem])
  );
   // marca ou desmarca o item como comprado direto na lista
    async function alternarComprado(item) {
      try {
        await salvarItemApi({ ...item, comprado: !item.comprado }, item.id);
        carregarItens();
      } catch (e) {
        Alert.alert("Erro", e.message || "Não foi possível atualizar o item.");
      }
    }

  function confirmarExclusao(item) {
    Alert.alert("Excluir", "Deseja excluir " + item.nome + "?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: () => excluir(item) },
    ]);
  }

   // usei excluirItemApi no lugar do fetch direto com API_URL para unificar o tratamento de erro e desacoplar a tela da API
   async function excluir(item) {
     try {
       await excluirItemApi(item.id);
       Alert.alert("Sucesso", "Item excluído com sucesso!");
       carregarItens();
     } catch (e) {
       Alert.alert("Erro", e.message || "Não foi possível excluir o item.");
     }
   }


   // exibe confirmação antes de somar os itens comprados ao estoque e desmarcar todos
  function confirmarFinalizarCompra() {
    const qtdComprados = itens.filter((i) => i.comprado).length;
    if (qtdComprados === 0) {
      Alert.alert("Aviso", "Marque pelo menos um item como comprado antes de finalizar.");
      return;
    }

    Alert.alert(
      "Finalizar compra",
      `Certeza que deseja finalizar a compra de ${qtdComprados} item(ns) e atualizar o estoque?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Finalizar",
          onPress: async () => {
            try {
              await finalizarCompraApi();
              Alert.alert("Sucesso", "Compra finalizada e estoque atualizado!");
              carregarItens();
            } catch (e) {
              Alert.alert("Erro", e.message || "Não foi possível finalizar a compra.");
            }
          },
        },
      ]
    );
  }

  function renderItem({ item }) {
    //verifica se o item possui estoque atual e mínimo preenchidos
    const temControle =
      item.quantidadeEstoque != null && item.estoqueMinimo != null;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("Form", { item: item })}
      >

        {/*risca o texto quando já comprado */}
        <View style={styles.cardInfo}>
          <Text style={[styles.nome, item.comprado && styles.nomeComprado]}> 
            {item.nome} {item.comprado ? "(comprado)" : ""}
          </Text>
          <Text style={styles.detalhe}>
            Comprar: {item.quantidade} {item.unidadeMedida} | {item.categoria}
          </Text>
          {item.precoUnitario != null && (
            <Text style={styles.detalhe}>
              R$ {item.precoUnitario.toFixed(2)}
            </Text>
          )}
          {temControle && (
            <Text style={styles.detalhe}>
              Estoque: {item.quantidadeEstoque} {item.unidadeMedida} (Mín:{" "}
              {item.estoqueMinimo})
            </Text>
          )}
          {/* aplica a cor do alerta retornada pela função corDoStatus */}
          <Text
            style={[
              styles.status,
              { color: corDoStatus(item.statusEstoque), fontWeight: "bold" },
            ]}
          >
            {item.statusEstoque}
          </Text>
        </View>

                {/* agrupa os botões de marcar comprado e excluir no lado direito do card */}
        <View style={styles.acoes}>
          <TouchableOpacity
            style={styles.botaoCheck}
            onPress={() => alternarComprado(item)}
          >
            <Text style={styles.textoCheck}>
              {item.comprado ? "Desmarcar" : "Comprar"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => confirmarExclusao(item)}>
            <Text style={styles.excluir}>Excluir</Text>
          </TouchableOpacity>
        </View>

      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.busca}
        placeholder="Buscar por nome"
        value={busca}
        onChangeText={setBusca}
      />

      <View style={styles.linhaOrdem}>
        {CAMPOS.map((c) => (
          <TouchableOpacity
            key={c.valor}
            style={[styles.chip, campo === c.valor && styles.chipAtivo]}
            onPress={() => setCampo(c.valor)}
          >
            <Text style={[styles.chipTexto, campo === c.valor && styles.chipTextoAtivo]}>
              {c.rotulo}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={styles.botaoOrdem}
        onPress={() => setOrdem(ordem === "asc" ? "desc" : "asc")}
      >
        <Text style={styles.botaoOrdemTexto}>
          Ordem: {ordem === "asc" ? "Crescente" : "Decrescente"} (toque pra inverter)
        </Text>
      </TouchableOpacity>

      {erro !== "" && <Text style={styles.erro}>{erro}</Text>}

      <FlatList
        data={itens}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.vazio}>Nenhum item encontrado</Text>}
      />

      <TouchableOpacity
        style={styles.botaoNovo}
        onPress={() => navigation.navigate("Form")}
      >
        <Text style={styles.botaoNovoTexto}>+ Novo Item</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.botaoFinalizar}
        onPress={confirmarFinalizarCompra}
        >
          <Text style={styles.botaoNovoTexto}>Finalizar Compra</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingBottom: 45, backgroundColor: "#f2f2f2" },
  busca: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    fontSize: 16,
  },
  linhaOrdem: { flexDirection: "row", marginBottom: 8 },
  chip: {
    backgroundColor: "#e0e0e0",
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  chipAtivo: { backgroundColor: "#2e7d32" },
  chipTexto: { color: "#333" },
  chipTextoAtivo: { color: "#fff", fontWeight: "bold" },
  botaoOrdem: { marginBottom: 10 },
  botaoOrdemTexto: { color: "#1565c0", fontSize: 14 },
  erro: { color: "#c62828", marginBottom: 10 },
  vazio: { textAlign: "center", marginTop: 40, color: "#666" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
  },
 
 // estilos do card riscado e do botão de comprar
   cardInfo: { flex: 1, paddingRight: 8 },
   nome: { fontSize: 18, fontWeight: "bold", color: "#222" },
   nomeComprado: { textDecorationLine: "line-through", color: "#777" },
   detalhe: { fontSize: 14, color: "#444", marginTop: 2 },
   status: { fontSize: 12, marginTop: 4 },
   acoes: { alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
   botaoCheck: {
     backgroundColor: "#e8f5e9",
     paddingVertical: 6,
     paddingHorizontal: 10,
     borderRadius: 6,
   },
   textoCheck: { color: "#2e7d32", fontWeight: "bold", fontSize: 12 },
   excluir: { color: "#c62828", fontWeight: "bold", fontSize: 13 },
   botaoNovo: {
     backgroundColor: "#2e7d32",
     borderRadius: 8,
     padding: 14,
     alignItems: "center",
     marginTop: 8,
   },
  botaoFinalizar: {
    backgroundColor: "#1565c0",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 8,
    },

  botaoNovoTexto: { 
    color: "#fff", fontSize: 16, fontWeight: "bold" },
});