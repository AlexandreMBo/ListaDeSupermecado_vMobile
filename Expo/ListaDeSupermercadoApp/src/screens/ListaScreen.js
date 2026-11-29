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
import { API_URL, lerMensagemDeErro } from "../api";

const CAMPOS = [
  { valor: "nome", rotulo: "Nome" },
  { valor: "quantidade", rotulo: "Qtd" },
  { valor: "categoria", rotulo: "Categoria" },
  { valor: "precoUnitario", rotulo: "Preço" },
];

// Ordena a lista aqui no celular (usado quando tem busca por nome)
function ordenarLocal(lista, campo, ordem) {
  const copia = [...lista];
  copia.sort((a, b) => {
    let x = a[campo];
    let y = b[campo];
    if (x == null) x = -1;
    if (y == null) y = -1;
    if (typeof x === "string") x = x.toLowerCase();
    if (typeof y === "string") y = y.toLowerCase();
    if (x < y) return -1;
    if (x > y) return 1;
    return 0;
  });
  if (ordem === "desc") {
    copia.reverse();
  }
  return copia;
}

export default function ListaScreen({ navigation }) {
  const [itens, setItens] = useState([]);
  const [busca, setBusca] = useState("");
  const [campo, setCampo] = useState("nome");
  const [ordem, setOrdem] = useState("asc");
  const [erro, setErro] = useState("");

  async function carregarItens() {
    try {
      let url = API_URL + "?campo=" + campo + "&ordem=" + ordem;
      if (busca.trim() !== "") {
        url = API_URL + "?nome=" + encodeURIComponent(busca.trim());
      }

      const resposta = await fetch(url);
      if (!resposta.ok) {
        setErro(await lerMensagemDeErro(resposta));
        return;
      }

      let dados = await resposta.json();
      if (busca.trim() !== "") {
        dados = ordenarLocal(dados, campo, ordem);
      }
      setItens(dados);
      setErro("");
    } catch (e) {
      setErro("Não foi possível conectar na API. Confira o IP e se o back-end está rodando.");
    }
  }

  // Recarrega quando a tela aparece e quando busca ou ordenação mudam
  useFocusEffect(
    useCallback(() => {
      carregarItens();
    }, [busca, campo, ordem])
  );

  function confirmarExclusao(item) {
    Alert.alert("Excluir", "Deseja excluir " + item.nome + "?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: () => excluir(item) },
    ]);
  }

  async function excluir(item) {
    try {
      const resposta = await fetch(API_URL + "/" + item.id, { method: "DELETE" });
      if (!resposta.ok) {
        Alert.alert("Erro", await lerMensagemDeErro(resposta));
      } else {
        Alert.alert("Sucesso", "Item excluído com sucesso!");
      }
      carregarItens();
    } catch (e) {
      Alert.alert("Erro", "Não foi possível conectar na API.");
    }
  }

  function renderItem({ item }) {
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("Form", { item: item })}
      >
        <View style={styles.cardInfo}>
          <Text style={styles.nome}>
            {item.nome} {item.comprado ? "(comprado)" : ""}
          </Text>
          <Text style={styles.detalhe}>
            {item.quantidade} {item.unidadeMedida} | {item.categoria}
          </Text>
          {item.precoUnitario != null && (
            <Text style={styles.detalhe}>
              R$ {item.precoUnitario.toFixed(2)}
            </Text>
          )}
          <Text style={styles.status}>{item.statusEstoque}</Text>
        </View>
        <TouchableOpacity onPress={() => confirmarExclusao(item)}>
          <Text style={styles.excluir}>Excluir</Text>
        </TouchableOpacity>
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
        <Text style={styles.botaoNovoTexto}>+ Novo item</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f2f2f2" },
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
  cardInfo: { flex: 1 },
  nome: { fontSize: 18, fontWeight: "bold" },
  detalhe: { fontSize: 14, color: "#444", marginTop: 2 },
  status: { fontSize: 12, color: "#888", marginTop: 4 },
  excluir: { color: "#c62828", fontWeight: "bold" },
  botaoNovo: {
    backgroundColor: "#2e7d32",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 8,
  },
  botaoNovoTexto: { color: "#fff", fontSize: 16, fontWeight: "bold" },
});