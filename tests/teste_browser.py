import asyncio, json, sys, os
from playwright.async_api import async_playwright

URL = 'http://localhost:8765/'
OUT = '/home/claude/capturas'
os.makedirs(OUT, exist_ok=True)
erros = []

async def novo(browser, nome, mobile=False):
    if mobile:
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                        user_agent='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36')
    else:
        ctx = await browser.new_context(viewport={'width': 1360, 'height': 860})
    p = await ctx.new_page()
    p.on('console', lambda m: erros.append(f'[{nome}] {m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    p.on('pageerror', lambda e: erros.append(f'[{nome}] PAGEERROR {e}'))
    await p.goto(URL)
    await p.wait_for_selector('#ent-nome')
    await p.fill('#ent-nome', nome)
    await p.click('.emojis button:nth-child(%d)' % (3 if mobile else 1))
    await p.click('[data-a=entCriar]')
    await p.wait_for_selector('.topo h1')
    return p

async def foto(p, n):
    await p.wait_for_timeout(400)
    await p.screenshot(path=f'{OUT}/{n}.png')

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        ana = await novo(b, 'Miguel')
        await foto(ana, '01-inicio-pc')
        # início: sem álbuns incompletos, hero "começa por aqui", tocar uma música
        print('álbuns visíveis (esperado 0):', await ana.evaluate('Object.keys(ALBUNS).length'), '| texto hero:', (await ana.inner_text('.flow-w'))[:40].replace(chr(10), ' '))
        assert 'Álbuns' not in await ana.inner_text('#main'), 'não devia mostrar álbuns'
        await ana.click('.carrossel .cartao >> nth=0')
        await ana.wait_for_timeout(2500)
        print('a tocar, t=', round(await ana.evaluate('audio.currentTime'), 2), 'paused', await ana.evaluate('audio.paused'))
        await ana.goto(URL + '#/artista/Jorge Ben Jor'); await ana.wait_for_selector('.cab h1'); await foto(ana, '02-artista-pc')
        await ana.goto(URL + '#/inicio'); await ana.wait_for_selector('.flow .fc.c'); await foto(ana, '02b-inicio-com-hero')
        # regra dos álbuns completos
        r = await ana.evaluate("""() => {
          const t = MUS.slice(0, 3); const velho = t.map(m => [m.al, m.aa, m.n, m.de, m.ak]);
          t.forEach((m, i) => { m.al = 'Teste'; m.aa = 'Alguém'; m.ak = 'Alguém|Teste'; m.n = i + 1; m.de = 4; });
          montarAlbuns(); const faltam = Object.keys(ALBUNS).length;
          const m4 = MUS[3]; const v4 = [m4.al, m4.aa, m4.n, m4.de, m4.ak]; Object.assign(m4, { al: 'Teste', aa: 'Alguém', ak: 'Alguém|Teste', n: 4, de: 4 });
          montarAlbuns(); const completo = Object.keys(ALBUNS).length;
          t.forEach((m, i) => { [m.al, m.aa, m.n, m.de, m.ak] = velho[i]; }); [m4.al, m4.aa, m4.n, m4.de, m4.ak] = v4; montarAlbuns();
          return [faltam, completo, Object.keys(ALBUNS).length]; }""")
        print('álbum com 3 de 4 faixas / com 4 de 4 / depois de repor:', r)
        assert r == [0, 1, 0], r
        # gosto + abrir ecrã a tocar
        await ana.click('#barra [data-a=gosto] >> nth=0')
        await ana.click('#barra .b-mus img')
        await ana.wait_for_timeout(1200)
        await foto(ana, '03-np-orbita')
        await ana.click('[data-a=vizModo][data-m=onda]'); await ana.wait_for_timeout(800); await foto(ana, '04-np-onda')
        # letra: sincronizar
        await ana.click('[data-a=npTab][data-tab=letra]'); await ana.wait_for_timeout(300)
        await ana.click('.np-corpo [data-a=sinc]')
        await ana.fill('#sinc-txt', 'Primeira linha da canção\nSegunda linha a seguir\nTerceira linha\nQuarta e última')
        await ana.click('[data-a=sincComecar]')
        for i in range(4):
            await ana.wait_for_timeout(700)
            await ana.click('[data-a=sincMarcar]')
        await foto(ana, '05-sinc-fim')
        await ana.click('[data-a=sincGuardar]')
        await ana.wait_for_timeout(800)
        await ana.evaluate('audio.currentTime = 1.9; tocarAudio()')
        await ana.wait_for_timeout(600)
        await foto(ana, '06-np-letra')
        print('linhas letra', await ana.evaluate('LETRA.linhas.length'), 'tempos', await ana.evaluate('LETRA.tempos'))
        await ana.click('[data-a=npTab][data-tab=fila]'); await foto(ana, '07-np-fila')
        await ana.click('[data-a=fecharNP]'); await ana.wait_for_timeout(500)
        # playlist
        await ana.click('#barra .b-mus')  # reabre? não: fecha
        await ana.keyboard.press('Escape'); await ana.wait_for_timeout(500)
        await ana.goto(URL + '#/pesquisa'); await ana.wait_for_selector('#q')
        await ana.fill('#q', 'jorge')
        await ana.wait_for_timeout(300)
        await foto(ana, '08-pesquisa')
        await ana.click('#res .linha [data-a=menu] >> nth=0')
        await ana.wait_for_timeout(400)
        await foto(ana, '09-menu')
        await ana.click('[data-a=paraPlaylist]'); await ana.wait_for_timeout(500)
        await ana.click('#folha [data-a=novaPlaylist]'); await ana.wait_for_timeout(400)
        await ana.fill('#pl-nome', 'Domingo de manhã')
        await ana.click('[data-a=criarPlaylist]')
        await ana.wait_for_selector('.cab h1'); await ana.wait_for_timeout(500)
        await foto(ana, '10-playlist')
        # sala
        await ana.goto(URL + '#/salas'); await ana.wait_for_selector('#nova-sala')
        await ana.fill('#nova-sala', 'Jantar de sexta')
        await ana.click('[data-a=criarSala]')
        await ana.wait_for_selector('.s-codigo', timeout=8000)
        await ana.wait_for_timeout(1500)
        code = await ana.evaluate('SALA.code')
        if await ana.evaluate('audio.paused'): await ana.click('#s-np [data-a=play]')
        await ana.wait_for_timeout(1500)
        print('sala', code, 'anf', await ana.evaluate('SALA.anf'), 'paused', await ana.evaluate('audio.paused'))

        bruno = await novo(b, 'Clara', mobile=True)
        await foto(bruno, '11-inicio-tlm')
        await bruno.goto(URL + '#/sala/' + code)
        await bruno.wait_for_selector('.s-codigo', timeout=8000)
        await bruno.wait_for_timeout(5000)
        ta = await ana.evaluate('audio.currentTime'); tb = await bruno.evaluate('audio.currentTime')
        ia = await ana.evaluate('carregadoId'); ib = await bruno.evaluate('carregadoId')
        print('SINCRONIA mesma música', ia == ib, ia, '| diferença (s)', round(abs(ta - tb), 2), '| bruno paused', await bruno.evaluate('audio.paused'))
        import urllib.request
        def lei(): return json.load(urllib.request.urlopen(URL + '__leituras'))
        l0 = lei(); await ana.wait_for_timeout(20000); l1 = lei()
        print('PEDIDOS à base de dados em 20 s com 2 pessoas na sala:', l1['pedidos'] - l0['pedidos'], '| documentos lidos:', l1['docs'] - l0['docs'])
        # separador escondido: ritmo mais lento
        await bruno.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))")
        print('atraso da sala escondida (a tocar):', await bruno.evaluate('atrasoSala()'))
        await bruno.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'))")
        print('atraso da sala visível:', await bruno.evaluate('atrasoSala()'))
        # chat, reação, pedido
        await bruno.fill('#s-txt', 'Que som! 🔥'); await bruno.press('#s-txt', 'Enter')
        await bruno.click('[data-a=reagir] >> nth=0')
        await bruno.evaluate("pedirNaSala(MUS[5].id)")
        await ana.wait_for_timeout(4500)
        await foto(ana, '12-sala-pc')
        await foto(bruno, '13-sala-tlm')
        print('fila ana contém pedido', await ana.evaluate('PL.fila.includes(MUS[5].id)'), 'msgs ana', await ana.evaluate('SALA.msgs.map(m=>m.tipo+":"+(m.texto||"")).join(" | ")'))
        # anfitrião salta à frente -> convidado acompanha
        await ana.click('#s-np [data-a=seg]')
        await bruno.wait_for_timeout(4000)
        print('após seguinte: mesma música', await ana.evaluate('carregadoId') == await bruno.evaluate('carregadoId'), 'dif', round(abs(await ana.evaluate('audio.currentTime') - await bruno.evaluate('audio.currentTime')), 2))
        # pausa
        await ana.click('#s-np [data-a=play]')
        await bruno.wait_for_timeout(3500)
        print('pausa propagada', await bruno.evaluate('audio.paused'))
        # bruno tenta controlar
        await bruno.click('#barra [data-a=play] >> visible=true')
        await bruno.wait_for_timeout(300)
        await foto(bruno, '14-aviso-tlm')
        # mini player + np no telemóvel
        await ana.click('#s-np [data-a=play]')
        await bruno.wait_for_timeout(3000)
        await bruno.click('#barra .b-mus')
        await bruno.wait_for_timeout(1000)
        await foto(bruno, '15-np-tlm')
        await bruno.click('[data-a=npTab][data-tab=letra]'); await bruno.wait_for_timeout(1200); await foto(bruno, '15b-letra-tlm')
        await bruno.click('[data-a=fecharNP]'); await bruno.wait_for_timeout(500)
        # anfitrião sai -> bruno passa a controlar
        await ana.click('[data-a=sairSala]')
        await bruno.wait_for_timeout(7000)
        print('bruno agora controla', await bruno.evaluate('SALA.anf'))
        # quiz (ana)
        await ana.goto(URL + '#/jogos'); await ana.wait_for_selector('.c-jogo')
        await ana.click('[data-a=quizDia]')
        await ana.wait_for_selector('.q-op')
        await ana.wait_for_timeout(1500)
        print('quiz a tocar', not await ana.evaluate('audio.paused'))
        await foto(ana, '16-quiz')
        certo = await ana.evaluate('QZ.seq[QZ.i].id')
        await ana.click(f'.q-op[data-id="{certo}"]')
        await ana.wait_for_timeout(400)
        await foto(ana, '17-quiz-certo')
        for r in range(9):
            await ana.wait_for_timeout(2400)
            await ana.wait_for_selector('.q-op:not([disabled])', timeout=5000)
            await ana.click('.q-op >> nth=0')
        await ana.wait_for_selector('.q-fim', timeout=6000)
        await foto(ana, '18-quiz-fim')
        print('quiz pontos', await ana.evaluate('EU.quiz'))
        # ouvir mais para o wrapped
        await bruno.evaluate("for (const m of MUS.slice(0,6)) { EU.plays[m.id]=(EU.plays[m.id]||0)+3; } EU.seg += 3600; guardarEu(true)")
        await ana.evaluate("for (const m of MUS.slice(3,9)) { EU.plays[m.id]=(EU.plays[m.id]||0)+2; EU.artSeg[m.artistas[0]]=(EU.artSeg[m.artistas[0]]||0)+500 } EU.seg += 2400; guardarEu(true)")
        await ana.wait_for_timeout(800)
        await ana.goto(URL + '#/wrapped'); await ana.wait_for_selector('.h-slide')
        await ana.wait_for_timeout(1000); await foto(ana, '19-wrapped-1')
        for i in range(2, 6):
            await ana.click('.h-toque.d'); await ana.wait_for_timeout(1300); await foto(ana, f'19-wrapped-{i}')
        await ana.goto(URL + '#/inicio'); await ana.wait_for_selector('.tiles'); await ana.wait_for_timeout(800)
        await foto(ana, '20-inicio-depois')
        await ana.goto(URL + '#/perfil/' + await ana.evaluate('EU._id')); await ana.wait_for_timeout(800); await foto(ana, '21-perfil')
        await bruno.goto(URL + '#/biblioteca'); await bruno.wait_for_timeout(800); await foto(bruno, '22-bib-tlm')
        await bruno.goto(URL + '#/jogos'); await bruno.wait_for_timeout(800); await foto(bruno, '23-jogos-tlm')
        await b.close()
    print('\n'.join(erros) or 'SEM ERROS NA CONSOLA')

asyncio.run(main())
