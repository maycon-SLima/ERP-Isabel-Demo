import { checkAuth } from './protected.js';
import { setupSharedUI, showCustomAlert } from './ui.js';

export async function initializeDashboard(Chart) {
    const user = await checkAuth();
    if (!user) return;

    await setupSharedUI(user);

    let currentHour = new Date().getHours();

    let greetingText = "-";

    if (currentHour >= 6 && currentHour < 12) {
        greetingText = "Bom dia";
    } else if (currentHour >= 12 && currentHour < 18) {
        greetingText = "Boa tarde";
    } else if (currentHour >= 18 && currentHour <= 23) {
        greetingText = "Boa noite";
    } else {
        const easterEggs = [
            "Ainda acordado? 🦉",
            "Boa madrugada 🌙",
            "Trabalhando até tarde? ☕",
            "Já é hora de dormir! 💤",
            "Focado na madrugada 🦇"
        ];
        greetingText = easterEggs[Math.floor(Math.random() * easterEggs.length)];
    }
    const greetingTimeEl = document.getElementById('greetingTime');
    if (greetingTimeEl) greetingTimeEl.textContent = greetingText;

    const months = ['Set/25','Out/25','Nov/25','Dez/25','Jan/26','Fev/26','Mar/26']
    const sales = [12500,14700,16800,22000,15800,17900,21100]
    const expenses = [8250,9100,9800,12400,10500,11000,12800]
    const currency = value => value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
    const sum = values => values.reduce((total,n) => total+n,0)
    const charts = []
    const period = document.getElementById('period')
    const select = selector => document.querySelector(selector)
    const clients = {1:[56,14,32],3:[128,30,68],7:[241,59,125]}

    function render() {
        charts.splice(0).forEach(chart => chart.destroy())
        const count = Number(period.value)
        const labels = months.slice(-count)
        const income = sales.slice(-count)
        const costs = expenses.slice(-count)
        const taxes = income.map(value => value * 0.08)
        const balance = income.map((value,i) => value-costs[i]-taxes[i])
        for (let i=1;i<count;i++) balance[i] += balance[i-1]
        const total = sum(costs)
        const parts = [0.5,0.1,0.15,0.25].map(n => Math.round(n*total))
        const text = getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim()
        const grid = getComputedStyle(document.documentElement).getPropertyValue('--card-border').trim()
        const values = [balance.at(-1),sum(income),total,sum(taxes)]
        document.querySelectorAll('.card-value').forEach((el,i) => el.textContent = currency(values[i]))
        const rates = document.querySelectorAll('.graph-rate')
        rates[0].textContent = 'Média '+currency(sum(income)/count)
        rates[1].textContent = 'Margem '+(100*values[0]/values[1]).toFixed(1).replace('.',',')+'%'
        rates[2].textContent = currency(total)
        const totals = document.querySelectorAll('.graph-value')
        totals[0].textContent = 'Receita Total '+currency(values[1])
        totals[1].textContent = 'Saldo Atual '+currency(values[0])
        select('.segment-number').textContent = sum(clients[count])
        document.querySelectorAll('.segment-value').forEach((el,i) => el.textContent = clients[count][i])

        function plot(canvas, config) {
            const numbers = config.data.datasets[0].data
            canvas.setAttribute('role','img')
            canvas.setAttribute('aria-label',config.data.labels.map((label,i) => label+' '+currency(numbers[i])).join(', '))
            config.options.animation = matchMedia('(prefers-reduced-motion: reduce)').matches ? false : {duration:320}
            charts.push(new Chart(canvas,config))
        }
        const ctxBalance = document.getElementById('balanceChart');
        if (ctxBalance) {
            plot(ctxBalance, {
                type: 'line',
                data: {
                    labels,
                    datasets: [{
                        label: 'Saldo (R$)',
                        data: balance,
                        borderColor: '#4facfe',
                        backgroundColor: 'rgba(79, 172, 254, 0.1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4 // deixa a linha curvada
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: grid },
                            ticks: { color: text }
                        },
                        x: {
                            grid: { display: false },
                            ticks: { color: text }
                        }
                    }
                }
            });
        }

        const ctxExpenses = document.getElementById('expensesChart');
        if (ctxExpenses) {
            plot(ctxExpenses, {
                type: 'doughnut',
                data: {
                    labels: ['Folha de Pagamento', 'Infraestrutura/Software', 'Marketing', 'Materiais'],
                    datasets: [{
                        data: parts,
                        backgroundColor: ['#ff6b6b', '#f7b731', '#4facfe', '#a55eea'],
                        borderWidth: 0,
                        hoverOffset: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: text, padding: 8 }
                        }
                    },
                    cutout: '70%' // deixa o buraco no meio maior
                }
            });
        }

        const ctx = document.getElementById('revenueChart');
        if (ctx) {
            plot(ctx, {
                type: 'bar',
                data: {
                    labels,
                    datasets: [{
                        label: 'Receita (R$)',
                        data: income,
                        backgroundColor: '#58af9b',
                        borderRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: grid },
                            ticks: { color: text }
                        },
                        x: {
                            grid: { display: false },
                            ticks: { color: text }
                        }
                    }
                }
            });
        }
    }

    select('.btn-segment-details').onclick = () => showCustomAlert('Segmentação de Clientes',
        'A amostra agrupa cada cliente uma vez. Recorrentes já compraram antes, VIP participam do programa da loja e novos fizeram a primeira compra no período.')
    period.onchange = render
    new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
    render()
}
