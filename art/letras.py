"""Nombre de cada juego como logotipo: `src/games/<slug>/logo.svg` y, en inglés, `logo.en.svg`.

    npm i --prefix /tmp/fonts @fontsource/anton …   (las letras de FONTS)
    python art/letras.py [slug …]

Una letra seria por mundo, dos o tres renglones cuadrados al mismo ancho, palabras de enlace pequeñas entre filetes,
color hueso y un único acento. Todo va en trazados: la web no carga ninguna letra más.
"""
import os
import sys
from io import BytesIO
from pathlib import Path

import uharfbuzz as hb
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = Path(os.environ.get('FONTS', '/tmp/fonts')) / 'node_modules/@fontsource'
BONE = '#f7f2e8'
WIDTH = 600

# slug: (letra, grosor, acento, renglones, opciones). `~texto`: renglón pequeño entre filetes. `*texto`: en color de acento.
LOGOS = {
    'alquimia': ('cinzel', 900, '#e3b04b', ['Alquimia'], {}),
    'alunizaje': ('michroma', 400, '#f0a24a', ['Alunizaje'], {'track': 20}),
    'autopista-84': ('racing-sans-one', 400, '#ff5a36', ['Autopista', '*84'], {'tall': 190}),
    'azulejo': ('yeseva-one', 400, '#7fb2ea', ['Azulejo'], {'ink': '#12305f', 'plate': '#f4efe2'}),
    'bajada-blanca': ('big-shoulders-display', 900, '#8fd0f2', ['Bajada', '*Blanca'], {}),
    'botarin': ('josefin-sans', 700, '#f0648c', ['Botarín'], {'ink': '#1b2f63'}),
    'buuu': ('limelight', 400, '#d8d2c2', ['¡Buuu!'], {'plate': '#0c0c0c'}),
    'buzon-express': ('barlow-condensed', 800, '#f0b03c', ['Buzón', '*Express'], {'italic': True}),
    'cabeza-abajo': ('playfair-display', 900, '#8fb6ec', ['Cabeza', '*abajo'], {}),
    'canoa-brava': ('anton', 400, '#5cc4d8', ['Canoa', '*Brava'], {}),
    'carrito-loco': ('passion-one', 700, '#ff5648', ['Carrito', '*Loco'], {}),
    'castillo-de-arena': ('marcellus-sc', 400, '#ffe39c', ['Castillo', '~de', '*Arena'], {}),
    'chapas': ('alfa-slab-one', 400, '#f0b03c', ['Chapas'], {}),
    'constelario': ('josefin-sans', 600, '#e8c46a', ['Constelario'], {'track': 60}),
    'corta-rollo': ('staatliches', 400, '#ff6a50', ['Corta', '*Rollo'], {}),
    'cruza-pato': ('archivo-black', 400, '#ffc23c', ['Cruza,', '*Pato'], {}),
    'cuatro-lunas': ('abril-fatface', 400, '#e8c46a', ['Cuatro', '*Lunas'], {}),
    'duelo-al-sol': ('rye', 400, '#f0a03c', ['Duelo', '~al', '*Sol'], {'tall': 170}),
    'eco-estanque': ('yeseva-one', 400, '#a4d46a', ['Eco', '*Estanque'], {'tall': 170}),
    'fabrica-de-chicles': ('bebas-neue', 400, '#ff6a5a', ['Fábrica', '~de', '*Chicles'], {}),
    'gallina-bala': ('holtwood-one-sc', 400, '#f0b03c', ['Gallina', '*Bala'], {}),
    'gato-blanco-gato-negro': ('bodoni-moda', 800, '#e2a93a', ['Gato blanco', '*Gato negro'], {}),
    'gato-de-azotea': ('antonio', 700, '#f0a850', ['Gato', '~de', '*Azotea'], {'tall': 170}),
    'goma-quemada': ('racing-sans-one', 400, '#ff5a36', ['Goma', '*Quemada'], {'tall': 170}),
    'gotera': ('saira-extra-condensed', 800, '#6cc0ee', ['Gotera'], {}),
    'gran-premio-caracol': ('oswald', 700, '#c8d860', ['Gran Premio', '*Caracol'], {}),
    'hondo': ('league-gothic', 400, '#5cc4d8', ['Hondo'], {'track': 60, 'tall': 240}),
    'huerto-asediado': ('alfa-slab-one', 400, '#f2a24a', ['Huerto', '*Asediado'], {}),
    'la-gran-pesca': ('chonburi', 400, '#7cc6e0', ['~La gran', 'Pesca'], {}),
    'liana': ('dm-serif-display', 400, '#a4d46a', ['Liana'], {}),
    'lluvia-de-croquetas': ('passion-one', 700, '#f2a848', ['Lluvia', '~de', '*Croquetas'], {'tall': 170}),
    'matrioska': ('playfair-display', 900, '#f0705a', ['Matrioska'], {}),
    'micelio': ('dm-serif-display', 400, '#9ad8c0', ['Micelio'], {}),
    'minigolf-marciano': ('orbitron', 900, '#ffd24a', ['Minigolf', '*Marciano'], {}),
    'mosquito': ('league-gothic', 400, '#ff6050', ['Mosquito'], {}),
    'mudanza': ('black-ops-one', 400, '#f0b03c', ['Mudanza'], {}),
    'museo-de-noche': ('bodoni-moda', 800, '#e3b86a', ['Museo', '~de', '*Noche'], {}),
    'noche-de-calabazas': ('cinzel', 900, '#ff9a3c', ['Noche', '~de', '*Calabazas'], {'tall': 160}),
    'panal': ('big-shoulders-display', 900, '#f5b830', ['Panal'], {}),
    'paso-doble': ('abril-fatface', 400, '#ff7a5c', ['Paso', '*Doble'], {}),
    'patio-de-vecinos': ('fjalla-one', 400, '#f2b060', ['Patio', '~de', '*Vecinos'], {'tall': 170}),
    'prismalia': ('limelight', 400, '#e8c46a', ['Prismalia'], {}),
    'pulpo-dj': ('syncopate', 700, '#ff7a4a', ['Pulpo', '*DJ'], {'tall': 170}),
    'rompehielos': ('anton', 400, '#8fd0f2', ['Rompe', '*hielos'], {}),
    'taqueria': ('alfa-slab-one', 400, '#f5b830', ['Taquería'], {}),
    'tesela': ('marcellus-sc', 400, '#e0a880', ['Tesela'], {'plate': '#2a1d16'}),
    'torre-pastelera': ('playfair-display', 900, '#f0889a', ['Torre', '*Pastelera'], {'tall': 160}),
    'tren-de-la-tarde': ('oswald', 700, '#f5a850', ['Tren', '~de la', '*Tarde'], {'tall': 170}),
    'ultima-orbita': ('michroma', 400, '#ff9a5a', ['Última', '*Órbita'], {}),
    'volcan': ('squada-one', 400, '#ff6a36', ['Volcán'], {}),
}

# Los que cambian de nombre en inglés.
ENGLISH = {
    'alquimia': ['Alchemy'],
    'alunizaje': ['Moon', '*Landing'],
    'autopista-84': ['Highway', '*84'],
    'azulejo': ['Lisbon', '*Tiles'],
    'bajada-blanca': ['White', '*Descent'],
    'botarin': ['Bounceling'],
    'buuu': ['Boo!'],
    'buzon-express': ['Mailbox', '*Express'],
    'cabeza-abajo': ['Upside', '*Down'],
    'canoa-brava': ['Wild', '*Canoe'],
    'carrito-loco': ['Crazy', '*Cart'],
    'castillo-de-arena': ['Sand', '*Castle'],
    'chapas': ['Bottle', '*Caps'],
    'constelario': ['Constellary'],
    'corta-rollo': ['Slice', '~and', '*Roll'],
    'cruza-pato': ['Cross,', '*Duck!'],
    'cuatro-lunas': ['Four', '*Moons'],
    'duelo-al-sol': ['High Noon', '*Pies'],
    'eco-estanque': ['Echo', '*Pond'],
    'fabrica-de-chicles': ['Gum', '*Factory'],
    'gallina-bala': ['Cannon', '*Chicken'],
    'gato-blanco-gato-negro': ['White Cat', '*Black Cat'],
    'gato-de-azotea': ['Rooftop', '*Cat'],
    'goma-quemada': ['Burnt', '*Rubber'],
    'gotera': ['Drip'],
    'gran-premio-caracol': ['Snail', '*Grand Prix'],
    'hondo': ['Deep', '*Down'],
    'huerto-asediado': ['Garden', '*Siege'],
    'la-gran-pesca': ['~The big', 'Catch'],
    'liana': ['Jungle', '*Vine'],
    'lluvia-de-croquetas': ['Croquette', '*Rain'],
    'matrioska': ['Matryoshka'],
    'micelio': ['Mycelium'],
    'minigolf-marciano': ['Martian', '*Minigolf'],
    'mudanza': ['Moving', '*Day'],
    'museo-de-noche': ['Night', '*Museum'],
    'noche-de-calabazas': ['Pumpkin', '*Night'],
    'panal': ['Honey', '*Comb'],
    'paso-doble': ['Two', '*Step'],
    'patio-de-vecinos': ['Noisy', '*Neighbors'],
    'pulpo-dj': ['DJ', '*Octopus'],
    'rompehielos': ['Ice', '*Breaker'],
    'taqueria': ['Taqueria'],
    'tesela': ['Tessera'],
    'torre-pastelera': ['Cake', '*Tower'],
    'tren-de-la-tarde': ['Evening', '*Train'],
    'ultima-orbita': ['Last', '*Orbit'],
    'volcan': ['Volcano'],
}


class Face:
    def __init__(self, family, weight, italic=False):
        style = 'italic' if italic else 'normal'
        font = TTFont(FONTS / family / 'files' / f'{family}-latin-{weight}-{style}.woff2')
        font.flavor = None
        raw = BytesIO()
        font.save(raw)
        self.glyphs, self.names = font.getGlyphSet(), font.getGlyphOrder()
        self.shaper = hb.Font(hb.Face(raw.getvalue()))

    def line(self, value, track=0):
        """Trazados del renglón y su caja, en unidades de la letra."""
        buffer = hb.Buffer()
        buffer.add_str(value)
        buffer.guess_segment_properties()
        hb.shape(self.shaper, buffer, {'kern': True, 'liga': False})
        x, placed = 0, []
        box = BoundsPen(self.glyphs)
        for info, pos in zip(buffer.glyph_infos, buffer.glyph_positions):
            glyph = self.glyphs[self.names[info.codepoint]]
            placed.append((glyph, x + pos.x_offset, pos.y_offset))
            glyph.draw(TransformPen(box, (1, 0, 0, 1, x + pos.x_offset, pos.y_offset)))
            x += pos.x_advance + track
        return placed, box.bounds

    def cap(self):
        box = BoundsPen(self.glyphs)
        self.glyphs[self.names[self.shaper.get_nominal_glyph(ord('H'))]].draw(box)
        return box.bounds[3]

    def draw(self, placed, scale, dx, dy):
        out = SVGPathPen(self.glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
        for glyph, x, y in placed:
            glyph.draw(TransformPen(out, Transform(scale, 0, 0, -scale, dx + x * scale, dy - y * scale)))
        return out.getCommands()


def logo(slug, english=None):
    family, weight, accent, rows, options = LOGOS[slug]
    rows = english or rows
    face, tall = Face(family, weight, options.get('italic')), options.get('tall', 200)
    cap, track = face.cap(), options.get('track', 0)
    big = [face.line(row.lstrip('*').upper(), track) for row in rows if row[0] != '~']
    # Cada renglón llega al mismo ancho; si con eso saldría demasiado alto, se estrecha todo el bloque.
    width = min([WIDTH, *[tall / cap * (b[2] - b[0]) for _, b in big]])
    if len(big) > 1:
        width = max(width, 330)
    ink = options.get('ink', BONE)  # tinta oscura para las portadas de fondo claro
    y, parts = 0, []
    for row in rows:
        if row[0] == '~':
            placed, b = face.line(row[1:].upper(), 160)
            scale = 34 / cap
            w, middle = (b[2] - b[0]) * scale, y + 17
            parts.append((accent, face.draw(placed, scale, (width - w) / 2 - b[0] * scale, y + 34)))
            for x0, x1 in ((0, (width - w) / 2 - 18), ((width + w) / 2 + 18, width)):
                parts.append((accent, f'M{x0:.1f} {middle - 2}H{x1:.1f}V{middle + 2}H{x0:.1f}Z'))
            y += 34 + 20
            continue
        placed, b = face.line(row.lstrip('*').upper(), track)
        scale = min(width / (b[2] - b[0]), tall / cap)
        over = max(0, b[3] - cap * 1.03) * scale  # tildes
        y += over + cap * scale
        parts.append((accent if row[0] == '*' else ink, face.draw(placed, scale, (width - (b[2] - b[0]) * scale) / 2 - b[0] * scale, y)))
        y += 22 + max(0, -b[1] - cap * 0.03) * scale * 0.6
    height = y - 20
    pad = 26
    # Placa con filete (azulejo, rótulo de cine, piedra), para los fondos muy dibujados
    plate = ''
    if 'plate' in options:
        pad = 58
        frame = lambda gap: f'x="{gap - pad}" y="{gap - pad}" width="{width + (pad - gap) * 2:.1f}" height="{height + (pad - gap) * 2:.1f}"'
        plate = f'<rect {frame(16)} rx="6" fill="{options["plate"]}"/><rect {frame(25)} rx="2" fill="none" stroke="{ink}" stroke-width="5"/>'
    shape = plate + ''.join(f'<path fill="{color}" d="{d}"/>' for color, d in parts)
    shade = '#fff' if 'ink' in options and not plate else '#000'
    if 'ink' not in options and not plate:  # detrás del nombre se mueve la escena del juego: contorno oscuro
        shape = f'<g fill="#12141b" stroke="#12141b" stroke-width="15" stroke-linejoin="round">{"".join(f"<path d=\'{d}\'/>" for _, d in parts)}</g>{shape}'
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {width + pad * 2:.0f} {height + pad * 2:.0f}" width="{width + pad * 2:.0f}" height="{height + pad * 2:.0f}">'
           f'<defs><filter id="s" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="{shade}" flood-opacity=".85"/>'
           f'<feDropShadow dx="0" dy="4" stdDeviation="10" flood-color="{shade}" flood-opacity=".7"/></filter></defs>'
           f'<g filter="url(#s)">{shape}</g></svg>\n')
    (ROOT / 'src/games' / slug / ('logo.en.svg' if english else 'logo.svg')).write_text(svg)


if __name__ == '__main__':
    for slug in sys.argv[1:] or LOGOS:
        logo(slug)
        if slug in ENGLISH:
            logo(slug, ENGLISH[slug])
