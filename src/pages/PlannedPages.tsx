import React from 'react'
import { PlannedModulePage } from '@/components/PlannedModulePage'

export const FieldDiaryPage = () => (
  <PlannedModulePage
    title="Diário de Campo Completo"
    subtitle="Apontamentos de rotina, clima, defensivos, fotos e serviços no campo"
    plannedFeatures={[
      'Registro fotográfico de mudas e áreas com geolocalização',
      'Apontamento diário de clima (pluviometria, temperatura)',
      'Controle de pulverização, calda e defensivos',
      'Associação direta com projetos e talhões em tempo real',
      'Geração de lançamentos de despesas a partir de fotos de notas fiscais',
    ]}
    contextNote="Na versão 0.0.1, o fluxo prioritário de campo está focado no Registro de Diárias individuais e coletivas integrado ao financeiro. O diário de campo multimídia avançado será implementado na versão 0.0.2."
  />
)

export const FieldParcelsPage = () => (
  <PlannedModulePage
    title="Talhões & Plantios"
    subtitle="Mapeamento submétrico de talhões, espaçamentos e densidades"
    plannedFeatures={[
      'Desenho e divisão de talhões por propriedade',
      'Densidade de plantio e quantidade de plantas por hectare',
      'Controle de mortalidade e replantios',
      'Consórcio florestal e agrícola por talhão',
    ]}
    contextNote="Nesta versão 0.0.1, as culturas já estão cadastradas e vinculadas aos projetos de implantação. A divisão submétrica de talhões entrará nas versões subsequentes."
  />
)

export const NurseryPage = () => (
  <PlannedModulePage
    title="Viveiros & Mudas"
    subtitle="Controle de produção, tubetes, sacos e germinação"
    plannedFeatures={[
      'Lotes de sementes e taxa de germinação',
      'Produção própria vs. aquisição de terceiros',
      'Acompanhamento de repicagem e aclimatação',
      'Controle de custos por muda produzida',
    ]}
    contextNote="Módulo em fase de desenho técnico para integração com os projetos de viveiro já orçados."
  />
)

export const OperationsPage = () => (
  <PlannedModulePage
    title="Gestão Operacional & Máquinas"
    subtitle="Equipamentos, frotas, combustíveis e manutenções preventivas"
    plannedFeatures={[
      'Cadastro de máquinas, motores, bombas e veículos',
      'Horímetros, consumo de óleo 2 tempos e gasolina',
      'Alertas de manutenção preventiva e corretiva',
      'Cálculo de depreciação gerencial por hora de uso',
    ]}
    contextNote="Gastos com combustíveis e manutenções já são lançados nas Categorias Financeiras na versão 0.0.1."
  />
)

export const ProductionPage = () => (
  <PlannedModulePage
    title="Produção & Safras"
    subtitle="Colheitas, pesagens, perdas e beneficiamento"
    plannedFeatures={[
      'Planejamento de colheitas e safras anuais',
      'Pesagem na roça e conferência no galpão',
      'Beneficiamento, secagem e estocagem',
      'Rastreabilidade por lote e talhão',
    ]}
    contextNote="Destinado à fase pós-implantação quando as culturas iniciais entrarem em fase produtiva."
  />
)

export const CommercializationPage = () => (
  <PlannedModulePage
    title="Comercialização & Vendas"
    subtitle="Contratos futuros, cotações, pedidos e faturamento"
    plannedFeatures={[
      'Cadastro de compradores e cooperativas',
      'Contratos de entrega futura e cotações de mercado',
      'Emissão de pedidos e romaneios de frete',
      'Contas a receber e comissões',
    ]}
    contextNote="Parte final do ciclo 'Do plantio à comercialização', prevista para a versão de maturidade comercial."
  />
)

export const CalendarPage = () => (
  <PlannedModulePage
    title="Calendário Agrícola & Agenda"
    subtitle="Visão semanal, mensal e anual das atividades rurais"
    plannedFeatures={[
      'Agenda de diárias e equipes de serviço',
      'Janelas meteorológicas para adubação e plantio',
      'Vencimentos de contas a pagar e orçamentos',
      'Alertas de manutenções de bombas e motores',
    ]}
    contextNote="Navegação planejada para visualização integrada dos compromissos."
  />
)

export const ReportsPage = () => (
  <PlannedModulePage
    title="Relatórios & Exportações"
    subtitle="Exportação em PDF, planilhas e balanços físico-financeiros"
    plannedFeatures={[
      'Relatório de custo por hectare e por planta',
      'Demonstrativo de fluxo de caixa acumulado',
      'Extrato consolidado de diárias por trabalhador',
      'Exportação oficial em CSV e PDF para contabilidade',
    ]}
    contextNote="Os totais e indicadores essenciais já são exibidos em tempo real no Painel Geral da versão 0.0.1."
  />
)

export const GestaoRuralAiPage = () => (
  <PlannedModulePage
    title="Gestão Rural IA"
    subtitle="Inteligência Artificial conectada aos dados agronômicos da sua propriedade"
    versionTarget="Versão 0.1.0"
    plannedFeatures={[
      'Consultas em linguagem natural sobre custos da fazenda',
      'Lançamento de despesas por áudio com confirmação do usuário',
      'Leitura e transcrição de fotos de notas fiscais e recibos',
      'Identificação de inconsistências e anomalias de custos',
      'Futura integração assistida com WhatsApp',
    ]}
    contextNote="Conforme estipulado nas diretrizes do projeto: nenhum lançamento financeiro será efetivado por IA sem confirmação explícita do usuário, e o isolamento entre empresas é estritamente garantido."
  />
)
