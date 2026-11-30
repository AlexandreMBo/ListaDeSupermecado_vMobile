import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { salvarItemApi } from "../api";

// Transforma o que foi digitado em número (ou null se estiver vazio)
function numeroOuNull(texto) {
  const limpo = texto.trim().replace(",", ".");
  if (limpo === "") {
    return null;
  }
  const numero = Number(limpo);
  return isNaN(numero) ? null : numero;
}

// Transforma número em texto pra mostrar no campo
function textoOuVazio(valor) {
  return valor != null ? String(valor) : "";
}

function Campo({ rotulo, obrigatorio, ...props }) {
  return (
    <View style={styles.campo}>
      <Text style={styles.rotulo}>
        {rotulo}
        {obrigatorio ? " *" : ""}
      </Text>
      <TextInput style={styles.input} {...props} />
    </View>
  );
}

export default function FormScreen({ route, navigation }) {
  const itemEditando = route.params?.item;

  const [nome, setNome] = useState(itemEditando ? itemEditando.nome : "");
  const [quantidade, setQuantidade] = useState(
    itemEditando ? textoOuVazio(itemEditando.quantidade) : "1"
  );
  const [categoria, setCategoria] = useState(itemEditando ? itemEditando.categoria : "");
  const [unidadeMedida, setUnidadeMedida] = useState(
    itemEditando ? itemEditando.unidadeMedida : ""
  );
  const [preco, setPreco] = useState(
    itemEditando ? textoOuVazio(itemEditando.precoUnitario) : ""
  );
  const [estoque, setEstoque] = useState(
    itemEditando ? textoOuVazio(itemEditando.quantidadeEstoque) : ""
  );
  const [estoqueMinimo, setEstoqueMinimo] = useState(
    itemEditando ? textoOuVazio(itemEditando.estoqueMinimo) : ""
  );
  const [comprado, setComprado] = useState(itemEditando ? itemEditando.comprado : false);

  async function salvar() {
    const item = {
      nome: nome.trim(),
      quantidade: numeroOuNull(quantidade),
      categoria: categoria.trim(),
      unidadeMedida: unidadeMedida.trim(),
      precoUnitario: numeroOuNull(preco),
      quantidadeEstoque: numeroOuNull(estoque),
      estoqueMinimo: numeroOuNull(estoqueMinimo),
      comprado: comprado,
    };

    if(!item.nome){
      Alert.alert("Campo Obrigatório:", "O nome do item é obrigatório.");
      return;
    }

    if(!item.quantidade || item.quantidade < 1){
      Alert.alert("Campo Obrigatório:", "A quantidade deve ser no mínimo 1.");
      return;
    }

    if(!item.categoria){
      Alert.alert("Campo Obrigatório:", "A categoria é obrigatória.");
      return;
    }

    if(!item.unidadeMedida){
      Alert.alert("Campo Obrigatório:", "A Unidade de medida é obrigatória.");
      return;
    }

try {
      // passa o id para atualizar se estiver editando (ou null para cadastrar novo)
      await salvarItemApi(item, itemEditando ? itemEditando.id : null);

      const mensagem = itemEditando
        ? "Item atualizado com sucesso!"
        : "Item cadastrado com sucesso!";
      Alert.alert("Sucesso", mensagem, [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      // mostra a mensagem de validação ou erro vinda do api.js
      Alert.alert("Atenção", e.message || "Não foi possível salvar o item.");
    }
  }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Campo rotulo="Nome" obrigatorio value={nome} onChangeText={setNome} />
      <Campo
        rotulo="Quantidade a comprar"
        obrigatorio
        value={quantidade}
        onChangeText={setQuantidade}
        keyboardType="number-pad"
      />
      <Campo
        rotulo="Categoria"
        obrigatorio
        value={categoria}
        onChangeText={setCategoria}
      />
      <Campo
        rotulo="Unidade de medida (kg, un, L...)"
        obrigatorio
        value={unidadeMedida}
        onChangeText={setUnidadeMedida}
      />
      <Campo
        rotulo="Preço unitário"
        value={preco}
        onChangeText={setPreco}
        keyboardType="decimal-pad"
      />
      <Campo
        rotulo="Quantidade em estoque"
        value={estoque}
        onChangeText={setEstoque}
        keyboardType="number-pad"
      />
      <Campo
        rotulo="Estoque mínimo"
        value={estoqueMinimo}
        onChangeText={setEstoqueMinimo}
        keyboardType="number-pad"
      />

      <View style={styles.linhaSwitch}>
        <Text style={styles.rotulo}>Já comprado</Text>
        <Switch value={comprado} onValueChange={setComprado} />
      </View>

      <TouchableOpacity style={styles.botaoSalvar} onPress={salvar}>
        <Text style={styles.botaoSalvarTexto}>
          {itemEditando ? "Salvar alterações" : "Cadastrar"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botaoCancelar} onPress={() => navigation.goBack()}>
        <Text style={styles.botaoCancelarTexto}>Cancelar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#f2f2f2" },
  campo: { marginBottom: 14 },
  rotulo: { fontSize: 14, color: "#333", marginBottom: 4 },
  input: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  linhaSwitch: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  botaoSalvar: {
    backgroundColor: "#2e7d32",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
  },
  botaoSalvarTexto: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  botaoCancelar: { padding: 14, alignItems: "center", marginBottom: 30 },
  botaoCancelarTexto: { color: "#555", fontSize: 16 },
});