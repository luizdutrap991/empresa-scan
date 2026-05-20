import { useMemo, useState } from "react";

const API_BASE = "https://publica.cnpj.ws/cnpj/";
const WHATSAPP_NUMERO = "5562992061646";

export default function App() {
  const [cnpj, setCnpj] = useState("");
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [verJson, setVerJson] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const cnpjLimpo = cnpj.replace(/\D/g, "");

  const resumo = useMemo(() => {
    if (!dados) return null;

    const est = dados.estabelecimento || {};
    const cidade = est.cidade || {};
    const estado = est.estado || {};
    const cnae = est.atividade_principal || {};

    return {
      razaoSocial: dados.razao_social || "Não informado",
      fantasia: est.nome_fantasia || "Não informado",
      situacao: est.situacao_cadastral || "Não informado",
      cnpj: formatarCNPJ(est.cnpj || cnpjLimpo),
      capitalSocial: formatarCapitalSocial(dados.capital_social),
      endereco: montarEndereco(est),
      cidadeUf: `${cidade.nome || "Não informado"}/${estado.sigla || ""}`,
      cnae: cnae.descricao || "Não informado",
      telefone: montarTelefone(est),
      email: est.email || "Não informado",
      inscricoesEstaduais: montarInscricoesEstaduais(est.inscricoes_estaduais),
    };
  }, [dados, cnpjLimpo]);

  async function consultarCNPJ() {
    setErro("");
    setDados(null);
    setCopiado(false);
    setVerJson(false);

    if (cnpjLimpo.length !== 14) {
      setErro("Informe um CNPJ válido com 14 dígitos.");
      return;
    }

    try {
      setLoading(true);

      const resposta = await fetch(`${API_BASE}${cnpjLimpo}`);

      if (!resposta.ok) {
        throw new Error("CNPJ não encontrado ou serviço indisponível no momento.");
      }

      const json = await resposta.json();
      setDados(json);
    } catch (err) {
      setErro(err.message || "Não foi possível consultar este CNPJ.");
    } finally {
      setLoading(false);
    }
  }

  async function copiarJson() {
    if (!dados) return;

    await navigator.clipboard.writeText(JSON.stringify(dados, null, 2));
    setCopiado(true);

    setTimeout(() => setCopiado(false), 2000);
  }

  function exportarPDF() {
    window.print();
  }

  function abrirWhatsApp() {
    const texto = dados
      ? `Olá! Consultei este CNPJ no EmpresaScan:%0A%0ACNPJ: ${resumo.cnpj}%0ARazão Social: ${resumo.razaoSocial}%0ASituação: ${resumo.situacao}%0ACidade/UF: ${resumo.cidadeUf}`
      : "Olá! Quero saber mais sobre a consulta de CNPJ do EmpresaScan.";

    window.open(`https://wa.me/${WHATSAPP_NUMERO}?text=${texto}`, "_blank");
  }

  const camposPreenchidos = dados ? contarCamposPreenchidos(dados) : 0;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="no-print border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-2xl font-black tracking-tight">
              Empresa<span className="text-blue-600">Scan</span>
            </p>
            <p className="text-xs text-slate-500">Consulta inteligente de CNPJ</p>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#consulta" className="hover:text-blue-600">Consulta</a>
            <a href="#recursos" className="hover:text-blue-600">Recursos</a>
            <button
              onClick={abrirWhatsApp}
              className="rounded-full bg-emerald-600 px-5 py-2 text-white hover:bg-emerald-700"
            >
              WhatsApp
            </button>
          </nav>
        </div>
      </header>

      <section className="no-print bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-4 py-16 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2">
          <div>
            <div className="mb-4 inline-flex rounded-full border border-white/20 px-4 py-2 text-sm text-blue-100">
              Consulta pública, rápida e organizada
            </div>

            <h1 className="text-4xl font-black leading-tight md:text-6xl">
              Consulte CNPJ em segundos com visual profissional.
            </h1>

            <p className="mt-5 max-w-xl text-lg text-slate-300">
              Veja razão social, situação cadastral, endereço, CNAE, contatos,
              inscrições estaduais, JSON bruto e todos os dados retornados pela API.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#consulta"
                className="rounded-xl bg-blue-600 px-6 py-3 text-center font-bold text-white hover:bg-blue-700"
              >
                Consultar agora
              </a>

              <button
                onClick={abrirWhatsApp}
                className="rounded-xl border border-white/20 px-6 py-3 font-bold text-white hover:bg-white/10"
              >
                Falar no WhatsApp
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 shadow-2xl backdrop-blur">
            <div className="rounded-2xl bg-white p-5 text-slate-900">
              <p className="text-sm font-semibold text-blue-600">Prévia do relatório</p>
              <div className="mt-4 space-y-3">
                <Skeleton label="Razão Social" />
                <Skeleton label="Situação" />
                <Skeleton label="Cidade/UF" />
                <Skeleton label="CNAE Principal" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="consulta" className="px-4 py-10">
        <div className="mx-auto max-w-7xl">
          <div className="no-print rounded-3xl bg-white p-6 shadow-sm md:p-8">
            <div className="mb-6">
              <p className="text-sm font-bold uppercase tracking-wide text-blue-600">
                Área de consulta
              </p>
              <h2 className="mt-2 text-3xl font-black">Consultar CNPJ</h2>
              <p className="mt-2 text-slate-600">
                Digite o CNPJ com ou sem pontuação.
              </p>
            </div>

            <div className="flex flex-col gap-3 md:flex-row">
              <input
                value={cnpj}
                onChange={(e) => setCnpj(formatarCNPJ(e.target.value))}
                onKeyDown={(e) => e.key === "Enter" && consultarCNPJ()}
                placeholder="00.000.000/0000-00"
                className="h-14 flex-1 rounded-2xl border border-slate-300 px-5 text-lg outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />

              <button
                onClick={consultarCNPJ}
                disabled={loading}
                className="h-14 rounded-2xl bg-blue-600 px-8 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Consultando..." : "Consultar"}
              </button>
            </div>

            {erro && (
              <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 font-medium text-red-700">
                {erro}
              </div>
            )}
          </div>

          {loading && (
            <div className="mt-6 rounded-3xl bg-white p-8 text-center shadow-sm">
              <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
              <p className="font-semibold text-slate-600">
                Buscando informações do CNPJ...
              </p>
            </div>
          )}

          {dados && resumo && (
            <div className="print-area mt-6 rounded-3xl bg-white p-6 shadow-sm md:p-8">
              <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div>
                  <p className="text-sm font-bold uppercase tracking-wide text-blue-600">
                    Relatório de consulta
                  </p>
                  <h2 className="mt-2 text-3xl font-black">{resumo.razaoSocial}</h2>
                  <p className="mt-1 text-slate-600">{resumo.cnpj}</p>
                </div>

                <div className="no-print flex flex-wrap gap-2">
                  <button
                    onClick={copiarJson}
                    className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700"
                  >
                    {copiado ? "JSON copiado!" : "Copiar JSON"}
                  </button>

                  <button
                    onClick={() => setVerJson(!verJson)}
                    className="rounded-xl border border-slate-300 px-4 py-2 font-semibold hover:bg-slate-50"
                  >
                    {verJson ? "Ocultar JSON" : "Ver JSON bruto"}
                  </button>

                  <button
                    onClick={exportarPDF}
                    className="rounded-xl border border-slate-300 px-4 py-2 font-semibold hover:bg-slate-50"
                  >
                    Exportar PDF
                  </button>

                  <button
                    onClick={abrirWhatsApp}
                    className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700"
                  >
                    WhatsApp
                  </button>
                </div>
              </div>

              <div className="mb-6 grid gap-4 md:grid-cols-4">
                <InfoCard titulo="Situação" valor={resumo.situacao} destaque />
                <InfoCard titulo="Cidade/UF" valor={resumo.cidadeUf} />
                <InfoCard titulo="Capital Social" valor={resumo.capitalSocial} />
                <InfoCard titulo="Campos preenchidos" valor={camposPreenchidos} />
              </div>

              <section className="mb-8 rounded-3xl border border-slate-200 p-5">
                <h3 className="mb-4 text-2xl font-black">Resumo cadastral</h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <ResumoItem label="Razão social" value={resumo.razaoSocial} />
                  <ResumoItem label="Nome fantasia" value={resumo.fantasia} />
                  <ResumoItem label="Situação" value={resumo.situacao} />
                  <ResumoItem label="Endereço" value={resumo.endereco} />
                  <ResumoItem label="Cidade/UF" value={resumo.cidadeUf} />
                  <ResumoItem label="CNAE principal" value={resumo.cnae} />
                  <ResumoItem label="Telefone" value={resumo.telefone} />
                  <ResumoItem label="E-mail" value={resumo.email} />
                  <ResumoItem
                    label="Inscrições estaduais"
                    value={resumo.inscricoesEstaduais}
                    full
                  />
                </div>
              </section>

              {verJson && (
                <section className="mb-8 rounded-3xl bg-slate-950 p-5">
                  <h3 className="mb-4 text-xl font-black text-white">JSON bruto</h3>
                  <pre className="max-h-[500px] overflow-auto text-sm text-slate-100">
                    {JSON.stringify(dados, null, 2)}
                  </pre>
                </section>
              )}

              <section>
                <h3 className="mb-2 text-2xl font-black">Todos os dados retornados</h3>
                <p className="mb-5 text-slate-600">
                  Esta seção é dinâmica e renderiza automaticamente objetos, listas,
                  listas de objetos e campos que podem variar entre CNPJs.
                </p>

                <RenderDinamico data={dados} />
              </section>
            </div>
          )}
        </div>
      </section>

      <section id="recursos" className="no-print px-4 pb-16">
        <div className="mx-auto max-w-7xl rounded-3xl bg-slate-950 p-8 text-white">
          <h2 className="text-3xl font-black">Recursos do MVP</h2>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Feature title="Consulta em tempo real" text="Busca dados diretamente na API pública de CNPJ." />
            <Feature title="Relatório profissional" text="Resumo visual com dados principais da empresa." />
            <Feature title="Exportação PDF" text="Gera PDF pelo recurso de impressão do navegador." />
            <Feature title="JSON completo" text="Permite visualizar e copiar o JSON bruto." />
            <Feature title="Dados dinâmicos" text="Renderiza automaticamente qualquer estrutura retornada." />
            <Feature title="WhatsApp" text="Abre uma mensagem pronta com os dados consultados." />
          </div>
        </div>
      </section>

      <footer className="no-print border-t border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
        EmpresaScan © {new Date().getFullYear()} — Consulta inteligente de CNPJ.
      </footer>
    </main>
  );
}

function Skeleton({ label }) {
  return (
    <div>
      <p className="mb-1 text-xs font-bold uppercase text-slate-400">{label}</p>
      <div className="h-4 w-full rounded bg-slate-200" />
    </div>
  );
}

function InfoCard({ titulo, valor, destaque }) {
  return (
    <div
      className={`rounded-3xl p-5 ${
        destaque ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-900"
      }`}
    >
      <p className={`text-sm font-bold ${destaque ? "text-blue-100" : "text-slate-500"}`}>
        {titulo}
      </p>
      <p className="mt-2 text-xl font-black">{valor || "Não informado"}</p>
    </div>
  );
}

function ResumoItem({ label, value, full }) {
  return (
    <div className={`rounded-2xl bg-slate-50 p-4 ${full ? "md:col-span-2" : ""}`}>
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-900">{value || "Não informado"}</p>
    </div>
  );
}

function Feature({ title, text }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/10 p-5">
      <p className="text-lg font-black">{title}</p>
      <p className="mt-2 text-slate-300">{text}</p>
    </div>
  );
}

function RenderDinamico({ data, nome, nivel = 0 }) {
  if (data === null || data === undefined || data === "") {
    return (
      <div className="rounded-xl bg-slate-50 p-3 text-slate-500">
        {nome && <strong>{humanizar(nome)}: </strong>}
        Não informado
      </div>
    );
  }

  if (Array.isArray(data)) {
    return (
      <div className="space-y-3">
        {nome && <Titulo nivel={nivel}>{humanizar(nome)}</Titulo>}

        {data.length === 0 ? (
          <div className="rounded-xl bg-slate-50 p-3 text-slate-500">Lista vazia</div>
        ) : (
          data.map((item, index) => (
            <div key={index} className="rounded-2xl border border-slate-200 p-4">
              <p className="mb-3 text-sm font-black text-blue-600">Item {index + 1}</p>
              <RenderDinamico data={item} nivel={nivel + 1} />
            </div>
          ))
        )}
      </div>
    );
  }

  if (typeof data === "object") {
    return (
      <div className="space-y-4">
        {nome && <Titulo nivel={nivel}>{humanizar(nome)}</Titulo>}

        <div className={nivel === 0 ? "space-y-4" : "space-y-4 rounded-2xl bg-slate-50 p-4"}>
          {Object.entries(data).map(([chave, valor]) => (
            <RenderDinamico key={chave} nome={chave} data={valor} nivel={nivel + 1} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-2 rounded-xl bg-slate-50 p-3 md:grid-cols-3">
      <p className="font-bold text-slate-500">{humanizar(nome)}</p>
      <p className="break-words md:col-span-2">{formatarValor(nome, data)}</p>
    </div>
  );
}

function Titulo({ children, nivel }) {
  const tamanho = nivel <= 1 ? "text-xl" : "text-lg";

  return <h4 className={`${tamanho} font-black text-slate-800`}>{children}</h4>;
}

function humanizar(texto) {
  if (!texto) return "";

  return String(texto)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

function formatarCNPJ(valor) {
  return String(valor || "")
    .replace(/\D/g, "")
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

function formatarCEP(valor) {
  if (!valor) return "";
  return String(valor).replace(/\D/g, "").replace(/^(\d{5})(\d{3})$/, "$1-$2");
}

function formatarData(valor) {
  if (!valor || typeof valor !== "string") return valor;

  if (/^\d{4}-\d{2}-\d{2}/.test(valor)) {
    const [ano, mes, dia] = valor.slice(0, 10).split("-");
    return `${dia}/${mes}/${ano}`;
  }

  return valor;
}

function formatarCapitalSocial(valor) {
  const numero = Number(valor);

  if (Number.isNaN(numero)) return valor || "Não informado";

  return numero.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarValor(chave, valor) {
  const key = String(chave || "").toLowerCase();

  if (valor === null || valor === undefined || valor === "") return "Não informado";
  if (typeof valor === "boolean") return valor ? "Sim" : "Não";
  if (key.includes("cnpj")) return formatarCNPJ(valor);
  if (key.includes("cep")) return formatarCEP(valor);
  if (key.includes("data") || key.includes("inicio") || key.includes("atualizado")) return formatarData(valor);
  if (key.includes("capital_social")) return formatarCapitalSocial(valor);

  return String(valor);
}

function montarEndereco(est) {
  const partes = [
    est.tipo_logradouro,
    est.logradouro,
    est.numero,
    est.complemento,
    est.bairro,
    formatarCEP(est.cep),
  ].filter(Boolean);

  return partes.length ? partes.join(", ") : "Não informado";
}

function montarTelefone(est) {
  const telefone1 = [est.ddd1, est.telefone1].filter(Boolean).join(" ");
  const telefone2 = [est.ddd2, est.telefone2].filter(Boolean).join(" ");

  return [telefone1, telefone2].filter(Boolean).join(" | ") || "Não informado";
}

function montarInscricoesEstaduais(lista) {
  if (!Array.isArray(lista) || lista.length === 0) return "Não informado";

  return lista
    .map((ie) => {
      const numero = ie.inscricao_estadual || "Sem número";
      const uf = ie.estado?.sigla || "";
      const ativo = typeof ie.ativo === "boolean" ? (ie.ativo ? "Ativa" : "Inativa") : "";

      return `${numero} ${uf ? `- ${uf}` : ""} ${ativo ? `(${ativo})` : ""}`;
    })
    .join(" | ");
}

function contarCamposPreenchidos(obj) {
  let total = 0;

  function percorrer(valor) {
    if (valor === null || valor === undefined || valor === "") return;

    if (Array.isArray(valor)) {
      valor.forEach(percorrer);
      return;
    }

    if (typeof valor === "object") {
      Object.values(valor).forEach(percorrer);
      return;
    }

    total++;
  }

  percorrer(obj);
  return total;
}
