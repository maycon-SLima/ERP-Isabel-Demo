from playwright.sync_api import expect, sync_playwright

base = "http://127.0.0.1:4321"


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
    expect(pagina.locator("#metric2")).to_have_text("119")
    pagina.get_by_role("link", name="Revisar estoque").click()
    expect(pagina.locator(".product")).to_have_count(3)
    pagina.select_option("#category", "Vestidos")
    expect(pagina.locator(".product")).to_have_count(1)
    pagina.get_by_role("link", name="Novo produto").click()
    pagina.fill("#name", "Vestido de linho")
    pagina.fill("#price", "149,90")
    pagina.fill("#code", "ve-012")
    pagina.fill("#qty", "2")
    pagina.select_option("#category", "Vestidos")
    pagina.click("#product button")
    expect(pagina.locator("#error")).to_contain_text("já existe")
    pagina.fill("#code", "ve-101")
    pagina.click("#product button")
    expect(pagina.locator(".product")).to_have_count(9)
    pagina.reload()
    pagina.get_by_role("link", name="Editar Vestido de linho").click()
    pagina.fill("#qty", "10")
    pagina.click("#product button")
    expect(pagina.locator("#count")).to_contain_text("129 unidades")
    if largura < 900:
        pagina.click("#open")
    pagina.get_by_role("link", name="Visão geral", exact=True).click()
    expect(pagina.locator("#metric2")).to_have_text("129")
    pagina.click(".quick a")
    for i in range(4):
        pagina.click("#register")
        expect(pagina.locator(f"#t{i}")).not_to_have_text("—")
    pagina.reload()
    expect(pagina.locator("#stage")).to_have_text("Jornada encerrada")
    expect(pagina.locator("#register")).to_be_disabled()
    pagina.click("#reset")
    pagina.click("#restore")
    expect(pagina.locator("#metric2")).to_have_text("119")
    pagina.click("#logout")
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
