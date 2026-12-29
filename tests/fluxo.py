from os import getenv
from playwright.sync_api import expect, sync_playwright

base = "http://127.0.0.1:" + str(int(getenv("PORT", "4321")))


def testar(browser, largura):
    contexto = browser.new_context(
        viewport={"width": largura, "height": 900},
        locale="pt-BR",
        service_workers="block",
    )
    erros = []

    def filtrar(rota):
        if rota.request.url.startswith(base + "/") and rota.request.method == "GET":
            return rota.continue_()
        erros.append("Requisição fora da demo")
        rota.abort()

    contexto.route("**/*", filtrar)
    contexto.route_web_socket("**/*", lambda ws: ws.close())
    pagina = contexto.new_page()
    pagina.on("pageerror", lambda erro: erros.append(erro.name))
    pagina.goto(base)
    pagina.get_by_role("button", name="Abrir demonstração").click()
    expect(pagina.locator("#userName")).to_have_text("Visitante Demo")
    expect(pagina.locator("canvas[aria-label]")).to_have_count(3)
    pagina.click("#sidebarToggle")
    expect(pagina.locator("#sidebarToggle")).to_have_attribute("aria-expanded", "true")
    pagina.click('.sidebar a[href="/estoque"]')
    linhas = pagina.locator("#estoque-table-body tr")
    expect(linhas).to_have_count(7)
    pagina.click("#btn-filter-toggle")
    pagina.select_option("#filter-category", "Vestidos")
    pagina.select_option("#filter-status", "low-stock")
    expect(linhas).to_have_count(1)
    pagina.click('button[title="Editar"]')
    expect(pagina.locator("#produto-qtd")).to_have_value("3")
    pagina.fill("#produto-qtd", "12")
    pagina.click('button[form="form-novo-produto"]')
    pagina.click("#modal-confirm-btn")
    pagina.fill("#search-input", "VE-012")
    expect(linhas).to_have_count(1)
    expect(linhas.locator("td").nth(4)).to_have_text("12")
    pagina.click(".btn-historico")
    expect(pagina.locator("#historico-table-body")).to_contain_text("ENTRADA")
    pagina.click("#btn-fechar-historico")
    pagina.click('.sidebar a[href="/ponto"]')
    for i in range(4):
        pagina.click("#register")
        expect(pagina.locator(f"#t{i}")).not_to_have_text("—")
    pagina.reload()
    expect(pagina.locator("#stage")).to_have_text("Jornada encerrada")
    expect(pagina.locator("#register")).to_be_disabled()
    pagina.click("#userInfoToggle")
    pagina.click("#resetDemo")
    pagina.click("#modal-confirm-btn")
    pagina.wait_for_url("**/dashboard/")
    pagina.click("#userInfoToggle")
    pagina.click("#dropdownLogoutBtn")
    pagina.wait_for_url("**/login/")
    pagina.goto(base + "/dashboard/")
    pagina.wait_for_url("**/login/")
    contexto.close()
    assert not erros, erros
    print(f"Fluxo concluído em {largura}px")


with sync_playwright() as pw:
    navegador = pw.chromium.launch(channel="msedge", chromium_sandbox=True)
    for largura in (1440, 360):
        testar(navegador, largura)
    navegador.close()
