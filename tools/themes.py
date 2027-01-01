"""Writes public/themes.css: every colour token, for each palette in light and dark.

Neutrals are tinted with the palette's hue; text colours are picked and checked for contrast.
Run: python3 tools/themes.py
"""
import math, pathlib

PALETTES = {  # id: (neutral hue, team saad (L, C, H), team ain (L, C, H))
    'classic': (268, (.405, .228, 264), (.87, .178, 91)),
    'oasis': (170, (.47, .095, 170), (.80, .12, 65)),
    'sunset': (340, (.46, .135, 335), (.79, .125, 45)),
    'sea': (225, (.47, .10, 228), (.77, .115, 25)),
    'coffee': (65, (.44, .075, 50), (.82, .10, 85)),
}

def hexa(l, c, h):
    a, b = c * math.cos(math.radians(h)), c * math.sin(math.radians(h))
    L, M, S = (l + .3963377774*a + .2158037573*b)**3, (l - .1055613458*a - .0638541728*b)**3, (l - .0894841775*a - 1.291485548*b)**3
    rgb = (4.0767416621*L - 3.3077115913*M + .2309699292*S, -1.2684380046*L + 2.6097574011*M - .3413193965*S, -.0041960863*L - .7034186147*M + 1.707614701*S)
    if min(rgb) < -1e-4 or max(rgb) > 1.0001:
        return hexa(l, c * .97, h)
    enc = lambda v: round(255 * (12.92*v if v <= .0031308 else 1.055*v**(1/2.4) - .055))
    return '#%02x%02x%02x' % tuple(max(0, min(255, enc(max(0, v)))) for v in rgb)

def lum(x):
    v = [int(x[i:i+2], 16) / 255 for i in (1, 3, 5)]
    v = [c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in v]
    return .2126*v[0] + .7152*v[1] + .0722*v[2]

def contrast(a, b):
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + .05) / (lo + .05)

def theme(h, saad, ain, dark):
    n = lambda l, c: hexa(l, c, h)
    ink, paper = n(.23, .045), n(.985, .004)
    on = lambda bg: max((ink, paper), key=lambda t: contrast(t, bg))
    wide = saad, ain  # large areas, such as the two halves of the home screen
    if dark:
        wide = (.36, saad[1] * .5, saad[2]), (.40, ain[1] * .5, ain[2])
        t = dict(ground=n(.205, .018), card=n(.262, .022), panel=n(.235, .021), line=n(.37, .025), empty=n(.33, .022), hover=n(.33, .028),
                 ink=n(.93, .010), muted=n(.735, .022), frame=n(.45, .032), solid=n(.90, .018))
        saad, ain = (.72, saad[1] * .66, saad[2]), (ain[0] - .03, ain[1] * .82, ain[2])
        levels, danger = ((.70, .105, 160), (.75, .115, 58), (.67, .125, 18)), hexa(.76, .12, 20)
        shade = 'rgb(0 0 0 / .62)'
    else:
        t = dict(ground=n(.968, .008), card=n(.995, .002), panel=n(.935, .014), line=n(.895, .014), empty=n(.86, .022), hover=n(.935, .016),
                 ink=ink, muted=n(.49, .035), frame=ink, solid=ink)
        levels, danger = ((.78, .125, 160), (.80, .125, 58), (.55, .175, 20)), hexa(.47, .17, 22)
        shade = 'rgb(16 18 34 / .5)'
    t.update(saad=hexa(*saad), ain=hexa(*ain), danger=danger, shade=shade)
    t.update({'wide-saad': hexa(*wide[0]), 'wide-ain': hexa(*wide[1])})
    t.update({f'l{v}': hexa(*c) for v, c in zip((200, 400, 600), levels)})
    for k in ('solid', 'saad', 'ain', 'wide-saad', 'wide-ain', 'l200', 'l400', 'l600'):
        t[f'on-{k}'] = on(t[k])
    pairs = [('ink', 'ground', 7), ('ink', 'card', 7), ('ink', 'panel', 7), ('muted', 'card', 4.5), ('muted', 'ground', 4.5), ('danger', 'card', 4.5), ('saad', 'card', 3)]
    pairs += [(f'on-{k}', k, 4.5) for k in ('solid', 'saad', 'ain', 'wide-saad', 'wide-ain', 'l200', 'l400', 'l600')]
    for a, b, least in pairs:
        assert contrast(t[a], t[b]) >= least, (h, dark, a, b, round(contrast(t[a], t[b]), 2))
    return ' '.join(f'--{k}: {v};' for k, v in t.items()) + (' color-scheme: dark;' if dark else ' color-scheme: light;')

css = ['/* Written by tools/themes.py. The only place colours are defined. */']
for name, spec in PALETTES.items():
    base = ':root' if name == 'classic' else f":root[data-palette='{name}']"
    css += [f'{base} {{ {theme(*spec, False)} }}', f"{base}[data-mode='dark'] {{ {theme(*spec, True)} }}"]
for name, (_, saad, ain) in PALETTES.items():
    css.append(f"[data-swatch='{name}'] {{ --saad: {hexa(*saad)}; --ain: {hexa(*ain)}; }}")
pathlib.Path(__file__).parent.parent.joinpath('public/themes.css').write_text('\n'.join(css) + '\n')
print(len(PALETTES) * 2, 'themes, contrast checked')
