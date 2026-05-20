import { useMemo, useState } from "react";

const API_BASE = "https://publica.cnpj.ws/cnpj/";
const WHATSAPP_NUMERO = "5562999999999";

export default function App() {
  const [aba, setAba] = useState("individual");
  const [cnpj, setCnpj] = useState("");
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const [listaCnpjs, setListaCnpjs] = useState("");
  const [resultadosLote, setResultadosLote] = useState([]);
  const [loadingLote, setLoadingLote] = useState(false);
  const [progresso, setProgresso] = useState({ atual: 0, total: 0 });

  const cnpjLimpo = cnpj.replace(/\D/g, "");

  const resumo = useMemo(() => {
    if (!dados) return null;
    return normalizarDadosEmpresa(dados, cnpjLimpo);
  }, [dados, cnpjLimpo]);

  async function consultarCNPJ() {
    setErro("");
    setDados(null);

    if (cnpjLimpo.length !== 14) {
      setErro("Informe um CNPJ válido com 14 dígitos.");
      return;
    }

    try {
      setLoading(true);
      const json = await buscarCNPJ(cnpjLimpo);
      setDados(json);
    } catch (err) {
      setErro(err.message || "Não foi possível consultar este CNPJ.");
    } finally {
      setLoading(false);
    }
  }

  async function consultarEmLote() {
    const cnpjs = extrairCNPJs(listaCnpjs);

    setResultadosLote([]);
    setProgresso({ atual: 0, total: cnpjs.length });

    if (cnpjs.length === 0) {
      setResultadosLote([
        {
          statusConsulta: "Erro",
          erro: "Nenhum CNPJ válido encontrado.",
        },
      ]);
      return;
    }

    try {
      setLoadingLote(true);

      const resultados = [];

      for (let i = 0; i < cnpjs.length; i++) {
        const cnpjAtual = cnpjs[i];
        setProgresso({ atual: i + 1, total: cnpjs.length });

        try {
          const json = await buscarCNPJ(cnpjAtual);
          resultados.push({
            ...normalizarDadosEmpresa(json, cnpjAtual),
            statusConsulta: "Consultado",
            erro: "",
          });
        } catch (err) {
          resultados.push({
            cnpj: formatarCNPJ(cnpjAtual),
            razaoSocial: "",
            fantasia: "",
            situacao: "",
            cidadeUf: "",
            cnae: "",
            telefone: "",
            email: "",
            capitalSocial: "",
            endereco: "",
            statusConsulta: "Erro",
            erro: err.message || "Erro na consulta",
          });
        }

        await esperar(450);
      }

      setResultadosLote(resultados);
    } finally {
      setLoadingLote(false);
    }
  }

  function exportarPDF() {
    window.print();
  }

  function exportarCSVIndividual() {
    if (!resumo) return;
    baixarCSV("consulta-cnpj-individual.csv", [resumo]);
  }

  function exportarCSVLote() {
    if (!resultadosLote.length) return;
    baixarCSV("consulta-cnpj-lote.csv", resultadosLote);
  }

  function abrirWhatsApp() {
    const texto = resumo
      ? `Olá! Consultei este CNPJ no EmpresaScan:%0A%0ACNPJ: ${resumo.cnpj}%0ARazão Social: ${resumo.razaoSocial}%0ASituação: ${resumo.situacao}%0ACidade/UF: ${resumo.cidadeUf}`
      : "Olá! Quero saber mais sobre a consulta de CNPJ do EmpresaScan.";

    window.open(`https://wa.me/${WHATSAPP_NUMERO}?text=${texto}`, "_blank");
  }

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
              Versão 1.2 — Consulta individual e em lote
            </div>

            <h1 className="text-4xl font-black leading-tight md:text-6xl">
              Consulte empresas e gere relatórios comerciais.
            </h1>

            <p className="mt-5 max-w-xl text-lg text-slate-300">
              Consulte CNPJs individualmente ou em lote, visualize dados cadastrais
              organizados e exporte relatórios em PDF ou CSV.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#consulta"
                className="rounded-xl bg-blue-600 px-6 py-3 text-center font-bold text-white hover:bg-blue-700"
              >
                Começar consulta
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
              <p className="text-sm font-semibold text-blue-600">Painel de resultados</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <MiniCard label="Consulta individual" value="CNPJ" />
                <MiniCard label="Consulta em lote" value="CSV" />
                <MiniCard label="Exportação" value="PDF" />
                <MiniCard label="Relatório" value="Empresarial" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="consulta" className="px-4 py-10">
        <div className="mx-auto max-w-7xl">
          <div className="no-print mb-6 rounded-3xl bg-white p-3 shadow-sm">
            <div className="grid gap-2 md:grid-cols-2">
              <button
                onClick={() => setAba("individual")}
                className={`rounded-2xl px-5 py-4 font-black ${
                  aba === "individual"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Consulta individual
              </button>

              <button
                onClick={() => setAba("lote")}
                className={`rounded-2xl px-5 py-4 font-black ${
                  aba === "lote"
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Consulta em lote
              </button>
            </div>
          </div>

          {aba === "individual" && (
            <ConsultaIndividual
              cnpj={cnpj}
              setCnpj={setCnpj}
              consultarCNPJ={consultarCNPJ}
              loading={loading}
              erro={erro}
            />
          )}

          {aba === "lote" && (
            <ConsultaLote
              listaCnpjs={listaCnpjs}
              setListaCnpjs={setListaCnpjs}
              consultarEmLote={consultarEmLote}
              loadingLote={loadingLote}
              progresso={progresso}
              resultadosLote={resultadosLote}
              exportarCSVLote={exportarCSVLote}
            />
          )}

          {aba === "individual" && dados && resumo && (
            <RelatorioIndividual
              resumo={resumo}
              dados={dados}
              exportarPDF={exportarPDF}
              exportarCSVIndividual={exportarCSVIndividual}
              abrirWhatsApp={abrirWhatsApp}
            />
          )}
        </div>
      </section>

      <section id="recursos" className="no-print px-4 pb-16">
        <div className="mx-auto max-w-7xl rounded-3xl bg-slate-950 p-8 text-white">
          <h2 className="text-3xl font-black">Recursos da Versão 1.2</h2>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Feature title="Consulta individual" text="Busca completa por CNPJ." />
            <Feature title="Consulta em lote" text="Cole vários CNPJs e consulte em sequência." />
            <Feature title="Exportação CSV" text="Baixe os resultados para abrir no Excel." />
            <Feature title="Relatório PDF" text="Gere relatório visual da consulta individual." />
            <Feature title="WhatsApp" text="Compartilhe o resultado principal com mensagem pronta." />
            <Feature title="Base para versão Pro" text="Estrutura pronta para login, histórico e planos." />
          </div>
        </div>
      </section>

      <footer className="no-print border-t border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
        EmpresaScan © {new Date().getFullYear()} — Consulta inteligente de empresas.
      </footer>
    </main>
  );
}

function ConsultaIndividual({ cnpj, setCnpj, consultarCNPJ, loading, erro }) {
  return (
    <div className="no-print rounded-3xl bg-white p-6 shadow-sm md:p-8">
      <div className="mb-6">
        <p className="text-sm font-bold uppercase tracking-wide text-blue-600">
          Área de consulta
        </p>
        <h2 className="mt-2 text-3xl font-black">Consultar CNPJ</h2>
        <p className="mt-2 text-slate-600">Digite o CNPJ com ou sem pontuação.</p>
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
  );
}

function ConsultaLote({
  listaCnpjs,
  setListaCnpjs,
  consultarEmLote,
  loadingLote,
  progresso,
  resultadosLote,
  exportarCSVLote,
}) {
  return (
    <div className="no-print rounded-3xl bg-white p-6 shadow-sm md:p-8">
      <div className="mb-6">
        <p className="text-sm font-bold uppercase tracking-wide text-blue-600">
          Consulta em lote
        </p>
        <h2 className="mt-2 text-3xl font-black">Consultar vários CNPJs</h2>
        <p className="mt-2 text-slate-600">
          Cole os CNPJs separados por linha, vírgula, ponto e vírgula ou espaço.
        </p>
      </div>

      <textarea
        value={listaCnpjs}
        onChange={(e) => setListaCnpjs(e.target.value)}
        placeholder={`00.000.000/0001-91\n11.111.111/0001-11\n22.222.222/0001-22`}
        className="min-h-44 w-full rounded-2xl border border-slate-300 p-5 text-lg outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      />

      <div className="mt-4 flex flex-col gap-3 md:flex-row">
        <button
          onClick={consultarEmLote}
          disabled={loadingLote}
          className="rounded-2xl bg-blue-600 px-8 py-4 font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loadingLote ? "Consultando lote..." : "Consultar lote"}
        </button>

        {resultadosLote.length > 0 && (
          <button
            onClick={exportarCSVLote}
            className="rounded-2xl border border-slate-300 px-8 py-4 font-bold hover:bg-slate-50"
          >
            Baixar CSV
          </button>
        )}
      </div>

      {loadingLote && (
        <div className="mt-5">
          <div className="mb-2 flex justify-between text-sm font-bold text-slate-600">
            <span>Processando consultas</span>
            <span>
              {progresso.atual} de {progresso.total}
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{
                width: `${progresso.total ? (progresso.atual / progresso.total) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      {resultadosLote.length > 0 && (
        <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-950 text-white">
                <tr>
                  <Th>CNPJ</Th>
                  <Th>Razão Social</Th>
                  <Th>Fantasia</Th>
                  <Th>Situação</Th>
                  <Th>Cidade/UF</Th>
                  <Th>CNAE</Th>
                  <Th>Telefone</Th>
                  <Th>E-mail</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {resultadosLote.map((item, index) => (
                  <tr key={index} className="border-b border-slate-200 odd:bg-white even:bg-slate-50">
                    <Td>{item.cnpj}</Td>
                    <Td>{item.razaoSocial || "-"}</Td>
                    <Td>{item.fantasia || "-"}</Td>
                    <Td>{item.situacao || "-"}</Td>
                    <Td>{item.cidadeUf || "-"}</Td>
                    <Td>{item.cnae || "-"}</Td>
                    <Td>{item.telefone || "-"}</Td>
                    <Td>{item.email || "-"}</Td>
                    <Td>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-black ${
                          item.statusConsulta === "Consultado"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {item.statusConsulta}
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function RelatorioIndividual({
  resumo,
  dados,
  exportarPDF,
  exportarCSVIndividual,
  abrirWhatsApp,
}) {
  return (
    <div className="print-area mt-6 rounded-3xl bg-white p-6 shadow-sm md:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-start">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-blue-600">
            Relatório empresarial
          </p>
          <h2 className="mt-2 text-3xl font-black">{resumo.razaoSocial}</h2>
          <p className="mt-1 text-slate-600">{resumo.cnpj}</p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <button
            onClick={exportarPDF}
            className="rounded-xl border border-slate-300 px-4 py-2 font-semibold hover:bg-slate-50"
          >
            Exportar PDF
          </button>

          <button
            onClick={exportarCSVIndividual}
            className="rounded-xl border border-slate-300 px-4 py-2 font-semibold hover:bg-slate-50"
          >
            Baixar CSV
          </button>

          <button
            onClick={abrirWhatsApp}
            className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700"
          >
            WhatsApp
          </button>
        </div>
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-4">
        <InfoCard titulo="Situação" valor={resumo.situacao} destaque />
        <InfoCard titulo="Cidade/UF" valor={resumo.cidadeUf} />
        <InfoCard titulo="Capital Social" valor={resumo.capitalSocial} />
        <InfoCard titulo="Campos preenchidos" valor={contarCamposPreenchidos(dados)} />
      </div>

      <section className="mb-8 rounded-3xl border border-slate-200 p-5">
        <h3 className="mb-4 text-2xl font-black">Resumo cadastral</h3>

        <div className="grid gap-4 md:grid-cols-2">
          <ResumoItem label="Razão social" value={resumo.razaoSocial} />
          <ResumoItem label="Nome fantasia" value={resumo.fantasia} />
          <ResumoItem label="Situação" value={resumo.situacao} />
          <ResumoItem label="Data de abertura" value={resumo.dataAbertura} />
          <ResumoItem label="Porte" value={resumo.porte} />
          <ResumoItem label="Natureza jurídica" value={resumo.naturezaJuridica} />
          <ResumoItem label="CNAE principal" value={resumo.cnae} full />
          <ResumoItem label="Endereço" value={resumo.endereco} full />
          <ResumoItem label="Telefone" value={resumo.telefone} />
          <ResumoItem label="E-mail" value={resumo.email} />
          <ResumoItem label="Inscrições estaduais" value={resumo.inscricoesEstaduais} full />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 p-5">
        <h3 className="mb-4 text-2xl font-black">Dados complementares</h3>
        <RenderDinamico data={dados} />
      </section>
    </div>
  );
}

function MiniCard({ label, value }) {
  return (
    <div className="rounded-2xl bg-slate-100 p-4">
      <p className="text-xs font-bold uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-black">{value}</p>
    </div>
  );
}

function InfoCard({ titulo, valor, destaque }) {
  return (
    <div className={`rounded-3xl p-5 ${destaque ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-900"}`}>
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
    return null;
  }

  if (Array.isArray(data)) {
    if (data.length === 0) return null;

    return (
      <div className="space-y-3">
        {nome && <Titulo nivel={nivel}>{humanizar(nome)}</Titulo>}

        {data.map((item, index) => (
          <div key={index} className="rounded-2xl border border-slate-200 p-4">
            <p className="mb-3 text-sm font-black text-blue-600">Item {index + 1}</p>
            <RenderDinamico data={item} nivel={nivel + 1} />
          </div>
        ))}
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

function Th({ children }) {
  return <th className="px-4 py-3 font-black">{children}</th>;
}

function Td({ children }) {
  return <td className="px-4 py-3 align-top">{children}</td>;
}

async function buscarCNPJ(cnpj) {
  const resposta = await fetch(`${API_BASE}${cnpj}`);

  if (!resposta.ok) {
    throw new Error("CNPJ não encontrado ou serviço indisponível.");
  }

  return resposta.json();
}

function normalizarDadosEmpresa(dados, cnpjOriginal = "") {
  const est = dados.estabelecimento || {};
  const cidade = est.cidade || {};
  const estado = est.estado || {};
  const cnae = est.atividade_principal || {};

  return {
    cnpj: formatarCNPJ(est.cnpj || cnpjOriginal),
    razaoSocial: dados.razao_social || "Não informado",
    fantasia: est.nome_fantasia || "Não informado",
    situacao: est.situacao_cadastral || "Não informado",
    dataAbertura: formatarData(est.data_inicio_atividade),
    porte: dados.porte?.descricao || "Não informado",
    naturezaJuridica: dados.natureza_juridica?.descricao || "Não informado",
    capitalSocial: formatarCapitalSocial(dados.capital_social),
    endereco: montarEndereco(est),
    cidadeUf: `${cidade.nome || "Não informado"}/${estado.sigla || ""}`,
    cnae: cnae.descricao || "Não informado",
    telefone: montarTelefone(est),
    email: est.email || "Não informado",
    inscricoesEstaduais: montarInscricoesEstaduais(est.inscricoes_estaduais),
  };
}

function extrairCNPJs(texto) {
  const encontrados = texto.match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/g) || [];

  return [...new Set(encontrados.map((cnpj) => cnpj.replace(/\D/g, "")))].filter(
    (cnpj) => cnpj.length === 14
  );
}

function baixarCSV(nomeArquivo, dados) {
  const colunas = [
    "cnpj",
    "razaoSocial",
    "fantasia",
    "situacao",
    "dataAbertura",
    "porte",
    "naturezaJuridica",
    "capitalSocial",
    "endereco",
    "cidadeUf",
    "cnae",
    "telefone",
    "email",
    "inscricoesEstaduais",
    "statusConsulta",
    "erro",
  ];

  const linhas = [
    colunas.join(";"),
    ...dados.map((item) =>
      colunas
        .map((coluna) => limparCSV(item[coluna] || ""))
        .join(";")
    ),
  ];

  const csv = "\uFEFF" + linhas.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  link.click();

  URL.revokeObjectURL(url);
}

function limparCSV(valor) {
  return `"${String(valor).replace(/"/g, '""')}"`;
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
  if (!valor || typeof valor !== "string") return "Não informado";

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
