from pathlib import Path
import json
import time
from playwright.sync_api import sync_playwright, expect

B = Path(__file__).resolve().parent.parent
(B/'.local').mkdir(exist_ok=True)
(B/'evidencias').mkdir(exist_ok=True)
URL = 'http://127.0.0.1:8097/'
EXPECTED = ['bulbasaur', 'ivysaur', 'venusaur', 'charmander', 'charmeleon', 'charizard', 'squirtle', 'wartortle', 'blastoise', 'caterpie']
results = {'url': URL, 'comprobaciones': [], 'respuestas_api': [], 'errores_javascript': []}

def check(name, condition, detail=None):
    results['comprobaciones'].append({'nombre': name, 'correcto': bool(condition), 'detalle': detail})
    print(('OK: ' if condition else 'FALLO: ') + name, flush=True)
    if not condition:
        raise AssertionError(name)

def ready(page):
    expect(page.get_by_test_id('pokemon-card')).to_have_count(10, timeout=70000)
    page.wait_for_function("Array.from(document.querySelectorAll('[data-testid=pokemon-card] img')).every(i => i.complete && i.naturalWidth > 0)", timeout=35000)
    page.evaluate('document.fonts.ready')

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=False)
        context = browser.new_context(viewport={'width': 1440, 'height': 1050}, device_scale_factor=1)
        page = context.new_page()
        page.on('pageerror', lambda error: results['errores_javascript'].append(str(error)))
        page.on('response', lambda response: results['respuestas_api'].append({'url': response.url, 'estado': response.status}) if response.url.startswith('https://pokeapi.co/api/v2/') else None)
        page.goto(URL, wait_until='domcontentloaded')
        ready(page)
        cards = page.get_by_test_id('pokemon-card')
        names = cards.locator('h3').all_text_contents()
        descriptions = cards.locator('.description').all_text_contents()
        languages = cards.locator('.description').evaluate_all('(items) => items.map(i => i.lang)')
        check('Exactamente diez tarjetas con los primeros diez Pokémon', names == EXPECTED, names)
        check('Diez descripciones completas obtenidas de la API', len(descriptions) == 10 and all(len(x.strip()) > 20 for x in descriptions))
        check('Diez descripciones en español', languages == ['es'] * 10, languages)
        check('Las diez imágenes se descargaron correctamente', cards.locator('img').count() == 10)
        check('Sin errores de JavaScript en la carga', not results['errores_javascript'], results['errores_javascript'])
        check('Escritorio sin desplazamiento horizontal', page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        check('Consulta real al listado de diez elementos', any('pokemon?limit=10&offset=0' in r['url'] and r['estado'] == 200 for r in results['respuestas_api']))
        check('Los detalles y las especies respondieron correctamente', len(results['respuestas_api']) == 21 and all(r['estado'] == 200 for r in results['respuestas_api']), len(results['respuestas_api']))
        page.screenshot(path=str(B/'evidencias/08-aplicacion-diez-pokemon.png'), full_page=True, animations='disabled')
        page.locator('.pokemon-grid').screenshot(path=str(B/'evidencias/09-diez-tarjetas-detalle.png'), animations='disabled')
        results['pokemon'] = [{'nombre': n, 'descripcion': d, 'idioma': lang} for n, d, lang in zip(names, descriptions, languages)]

        page.set_viewport_size({'width': 390, 'height': 844})
        page.evaluate('window.scrollTo(0, 0)')
        check('Móvil de 390 px sin desplazamiento horizontal', page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        check('Las diez tarjetas permanecen disponibles en móvil', page.get_by_test_id('pokemon-card').count() == 10)
        page.screenshot(path=str(B/'evidencias/10-vista-movil.png'), full_page=True, animations='disabled')

        error_context = browser.new_context(viewport={'width': 1440, 'height': 1050})
        error_context.route('https://pokeapi.co/api/v2/**', lambda route: route.fulfill(status=503, content_type='application/json', body='{"detail":"Fallo controlado para verificar el manejo de errores"}'))
        error_page = error_context.new_page()
        error_page.goto(URL, wait_until='domcontentloaded')
        expect(error_page.get_by_role('alert')).to_be_visible(timeout=15000)
        check('Un error HTTP simulado muestra un mensaje comprensible', '503' in error_page.get_by_role('alert').inner_text())
        check('El fallo no presenta tarjetas incompletas como datos reales', error_page.get_by_test_id('pokemon-card').count() == 0)
        error_page.screenshot(path=str(B/'evidencias/11-error-controlado-api.png'), full_page=True, animations='disabled')
        error_context.unroute('https://pokeapi.co/api/v2/**')
        error_page.get_by_role('button', name='Volver a intentar').click()
        ready(error_page)
        check('Reintentar recupera diez tarjetas con respuestas reales', error_page.get_by_test_id('pokemon-card').count() == 10)
        error_page.screenshot(path=str(B/'evidencias/12-recuperacion-tras-reintento.png'), full_page=True, animations='disabled')
        error_context.close()
        page.set_viewport_size({'width': 1440, 'height': 1050})
        page.evaluate('window.scrollTo(0, 0)')
        page.screenshot(path=str(B/'.local/estado-final-app.png'), full_page=True, animations='disabled')
        print('Verificación del navegador terminada.', flush=True)
        browser.close()
except Exception as error:
    results['error'] = str(error)
    raise
finally:
    (B/'.local/resultados_navegador.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
