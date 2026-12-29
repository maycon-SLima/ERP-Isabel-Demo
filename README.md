# ERP Isabel · Demonstração

Antes de abrir a loja, a equipe quer conferir o saldo do dia, ver quais vestidos estão com poucas unidades e consultar o relógio de ponto. O ERP Isabel reúne essas três tarefas em uma interface para o varejo de moda.

Esta versão de portfólio roda com uma loja fictícia. Clique em **Abrir demonstração** para entrar como visitante, sem cadastro ou senha.

<p align="center">
  <img src="docs/entrada.png" width="31%" alt="Tela de entrada no celular com o botão Abrir demonstração">
  <img src="docs/painel-celular.png" width="31%" alt="Painel no celular com cartões de saldo, receita, despesas e impostos">
  <img src="docs/ponto-celular.png" width="31%" alt="Relógio de ponto e início do resumo diário no tema escuro">
</p>

## Um passeio pela loja

1. **Início.** Confira os quatro indicadores do painel. Os valores começam zerados. Use as setas para expandir o menu lateral e o botão no topo para alternar entre os temas claro e escuro.
2. **Estoque.** Clique em **Filtrar**, escolha **Vestidos** e selecione **Baixo Estoque (1 a 10 itens)**. O catálogo da demo está vazio, por isso a tabela mostra “Nenhum produto encontrado”.
3. **Novo Produto.** Abra o formulário e experimente preencher o nome, o código, a categoria e o preço. [Veja um exemplo com um vestido de linho](docs/cadastro.png). O produto não será salvo.

![Estoque no computador com filtros de vestidos e baixo estoque aplicados à tabela vazia](docs/estoque.png)

Em **Marcação de Ponto**, acompanhe o relógio e veja onde aparecem os horários de entrada, intervalo e saída. No computador, o resumo fica ao lado do relógio. No celular, ele aparece logo abaixo.

![Marcação de ponto no computador com relógio, resumo de horas e histórico vazio](docs/ponto.png)

Para sair, abra o menu **Visitante Demo** e clique em **Logout**. Se tentar voltar a `/dashboard/` na mesma aba, a aplicação redireciona para a entrada.

## Rodar localmente

Use Git, Node.js e npm. A demonstração foi testada com Node.js 26 e npm 11. Não é preciso configurar banco de dados, conta de nuvem ou arquivo `.env`.

```sh
git clone https://github.com/maycon-SLima/ERP-Isabel-Demo.git
cd ERP-Isabel-Demo
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm run preview -- --host 127.0.0.1 --port 4321
```

Abra [a entrada da demo](http://127.0.0.1:4321/login/) depois que o servidor iniciar. Se o terminal indicar outra porta, use a porta exibida e mantenha o caminho `/login/`. Para encerrar, pressione `Ctrl+C`. Durante o desenvolvimento, use `npm run dev`.

## Como funciona

| Parte do projeto | Onde encontrar |
| --- | --- |
| Páginas e navegação | O [Astro](src/pages/) gera as páginas estáticas. O [layout compartilhado](src/layouts/MainLayout.astro) reúne menu lateral, cabeçalho e perfil. |
| Interface | [CSS](public/css/) define os temas e a disposição dos componentes. [JavaScript](public/js/) controla a interação em cada tela. O painel usa [Chart.js](public/js/dashboard.js). |
| Sessão | [auth.js](public/js/auth.js) guarda o estado do visitante em `sessionStorage` na aba atual. [protected.js](public/js/protected.js) verifica esse estado ao abrir o painel. |
| Dados | [demo.js](public/js/demo.js) simula consultas vazias e desativa operações de escrita. |

**Limites da demonstração.** A sessão é uma simulação no navegador. Os botões de cadastro e ponto não persistem produtos ou jornadas. Use apenas dados fictícios. O SDK do Firebase consta nas dependências, mas a demo não se conecta a uma base de produção. Fontes, ícones e gráficos dependem de CDNs públicas.

## Licença

[MIT](LICENSE) © 2026 Maycon Lima.
