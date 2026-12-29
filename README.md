# ERP Isabel · Varejo de moda

Quais peças precisam de reposição antes de abrir a loja? Na Isabel, o painel leva direto aos produtos com poucas unidades. Ajuste uma quantidade, volte à visão geral e veja o efeito no catálogo.

Esta demonstração de portfólio usa uma loja fictícia. Clique em **Abrir demonstração** para entrar como visitante, sem cadastro ou senha.

![Painel da Isabel com vendas diárias, 119 peças em estoque e três produtos para repor](docs/painel.png)

## Um passeio pela loja

1. **Visão geral** reúne o faturamento, os pedidos de uma semana de exemplo e os saldos locais. Abra **Consultar valores por dia** para ler os números do gráfico.
2. Em **Revisar estoque**, filtre por **Vestidos**. Edite o Vestido Aurora de 3 para 12 peças. O painel passa de 119 para 128 peças e a lista de reposição cai de três para dois produtos.
3. Em **Novo produto**, experimente [cadastrar um vestido de linho](docs/cadastro.png). Use um código único, como `VE-101`, e informe o preço em reais. Recarregue a página para conferir o registro.

![Estoque da loja com filtros por categoria e disponibilidade, preços, códigos e quantidades](docs/estoque.png)

## Do balcão ao celular

Abra **Meu ponto** para registrar entrada, intervalo, retorno e saída. A simulação usa a hora do dispositivo e desconta o intervalo. Cada dia comporta uma jornada com quatro marcações. [Veja a jornada no computador](docs/ponto.png).

<p align="center">
  <img src="docs/entrada.png" width="31%" alt="Entrada da demonstração no celular">
  <img src="docs/painel-celular.png" width="31%" alt="Indicadores e gráfico de vendas no celular">
  <img src="docs/ponto-celular.png" width="31%" alt="Jornada em andamento após a primeira entrada, no tema escuro">
</p>

O botão **Sair** encerra a sessão na aba atual. O estoque e as marcações continuam no navegador. Para começar de novo, use a seta circular **Restaurar demo** e confirme em **Restaurar dados**. O tema escolhido é preservado.

## Rodar localmente

Use Git, Node.js e npm. A versão testada usa Node.js 26 e npm 11. Não é preciso configurar conta, arquivo `.env` ou banco de dados.

```sh
git clone https://github.com/maycon-SLima/ERP-Isabel-Demo.git
cd ERP-Isabel-Demo
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm run preview -- --host 127.0.0.1 --port 4321
```

Abra [a entrada da demo](http://127.0.0.1:4321/login/). Se o terminal indicar outra porta, use a porta exibida. Encerre com `Ctrl+C`. Para desenvolver, use `npm run dev`.

## Como funciona

| Parte | Implementação |
| --- | --- |
| Interface | O Astro gera páginas estáticas com [layout compartilhado](src/layouts/MainLayout.astro), [CSS responsivo](public/css/loja.css) e ícones locais. |
| Painel | O [gráfico em SVG](src/pages/dashboard.astro) e as consultas usam a mesma [semana fictícia](public/js/semana.js). |
| Dados | O [modelo da loja](public/js/loja.js) valida preços em centavos, códigos, quantidades e jornadas. As alterações ficam em `localStorage` e o acesso de visitante usa `sessionStorage`. |
| Testes | `node --test` verifica as regras locais. Com a prévia na porta 4321, Edge e Playwright para Python 1.66.1 instalados, rode `python tests/fluxo.py` para testar [o fluxo em duas larguras](tests/fluxo.py). |

**Limites da demo.** As vendas da semana são fixas. Equipe, financeiro, logística e fornecedores exibem consultas ilustrativas. Áreas sem dados estão identificadas. Não há emissão de documentos, pagamentos, autenticação real ou sincronização com serviços externos. Use somente dados fictícios em um navegador de teste. Qualquer pessoa com acesso ao mesmo perfil do navegador pode consultar ou restaurar os registros locais.

## Licença

[MIT](LICENSE) © 2026 Maycon Lima.
