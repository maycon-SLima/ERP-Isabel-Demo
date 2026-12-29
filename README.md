# ERP Isabel · Varejo de moda

Como evoluiu a receita da loja? Quais vestidos precisam de reposição? O ERP Isabel reúne os indicadores do negócio, o catálogo de peças e a marcação de ponto em uma demonstração de varejo de moda.

Clique em **Abrir demonstração** para entrar como visitante, sem cadastro ou senha. A loja e os dados são fictícios.

![Dashboard com a barra lateral expandida, indicadores, gráficos e segmentação de clientes](docs/painel.png)

## Um passeio pela loja

1. No **Dashboard**, altere o período para comparar receita, despesas, impostos e saldo. Use as setas no alto do menu para recolher ou expandir a barra lateral.
2. Em **Estoque**, clique em **Filtrar** e escolha **Vestidos** e **Baixo Estoque**. Edite o Vestido Aurora de 3 para 12 unidades. Depois, abra o histórico da peça para conferir a entrada de 9 unidades.
3. Em **Novo Produto**, experimente [cadastrar um vestido de linho](docs/cadastro.png) com o código `VE-101`. Cada produto começa com estoque zero. Edite a ficha para informar a quantidade.

![Estoque da loja com códigos, fornecedores, quantidades, preços e ações por produto](docs/estoque.png)

## Do balcão ao celular

Abra **Marcação de Ponto** para registrar entrada, intervalo, retorno e saída. A simulação usa a hora do dispositivo e desconta o intervalo. Cada dia comporta uma jornada com quatro marcações. [Veja a jornada no computador](docs/ponto.png).

<p align="center">
  <img src="docs/entrada.png" width="31%" alt="Entrada da demonstração no celular">
  <img src="docs/painel-celular.png" width="31%" alt="Indicadores e gráfico de vendas no celular">
  <img src="docs/ponto-celular.png" width="31%" alt="Jornada em andamento após a primeira entrada, no tema escuro">
</p>

Clique no avatar e abra **Perfil** para testar a troca da foto com uma imagem fictícia. **Logout** encerra a sessão na aba atual. Para voltar ao catálogo inicial, limpar as marcações e recuperar o avatar padrão, escolha **Restaurar demo** no menu do perfil e confirme.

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
| Interface | O Astro gera páginas estáticas com [layout compartilhado](src/layouts/MainLayout.astro), [CSS responsivo](public/css/ajustes.css) e ícones locais. |
| Painel | Os [gráficos em Chart.js](public/js/dashboard.js) usam uma amostra mensal fixa, independente das alterações do estoque. |
| Dados | O [catálogo](public/js/catalogo.js) registra movimentações e o [ponto](public/js/ponto.js) calcula a jornada. As alterações ficam em `localStorage` e o acesso de visitante usa `sessionStorage`. |
| Testes | `node --test` verifica as regras locais. Com a prévia na porta 4321, Edge e Playwright para Python 1.66.1 instalados, rode `python tests/fluxo.py` para testar [o fluxo em duas larguras](tests/fluxo.py). |

**Limites da demo.** Vendas, RH, financeiro, logística e fornecedores têm telas ilustrativas, com operações indisponíveis nesta versão. Não há emissão de documentos, pagamentos, autenticação real ou sincronização com serviços externos. Use somente dados fictícios em um navegador de teste. Qualquer pessoa com acesso ao mesmo perfil do navegador pode consultar ou restaurar os registros locais.

## Licença

[MIT](LICENSE) © 2026 Maycon Lima.
