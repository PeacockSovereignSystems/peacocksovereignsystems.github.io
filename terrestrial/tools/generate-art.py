"""Generate the local ball-and-stick illustrations used by the Terrestrial site."""
from pathlib import Path
from math import sin, cos, pi, exp
from xml.sax.saxutils import escape

OUT = Path(__file__).resolve().parents[1] / "assets" / "images"
OUT.mkdir(exist_ok=True)


class Graph:
    def __init__(self):
        self.points = []
        self.edges = []

    def point(self, x, y, z, gold=False, radius=2.6):
        self.points.append((x, y, z, gold, radius))
        return len(self.points) - 1

    def link(self, a, b, gold=False, faint=False):
        self.edges.append((a, b, gold, faint))

    def chain(self, coords, gold=False, faint=False, radius=2.6):
        ids = [self.point(*p, gold=gold, radius=radius) for p in coords]
        for a, b in zip(ids, ids[1:]):
            self.link(a, b, gold, faint)
        return ids


def terrain(g, extent=4, flat=False):
    def height(x, z):
        return 0 if flat else .8 * exp(-((x + 1.5)**2 + (z - .8)**2) / 4) + .16 * sin(x * 1.1 + z * .6)
    rows = []
    for j in range(11):
        row = []
        z = -extent + 2 * extent * j / 10
        for i in range(15):
            x = -extent + 2 * extent * i / 14
            row.append(g.point(x, height(x, z) - .7, z, radius=1.5))
        rows.append(row)
    for j, row in enumerate(rows):
        for i, a in enumerate(row):
            if i: g.link(row[i-1], a, faint=True)
            if j: g.link(rows[j-1][i], a, faint=True)
    return height


def rover(g, x=0, y=0, z=0, scale=1):
    def p(a, b, c): return (x + a*scale, y + b*scale, z + c*scale)
    def chain(coords, gold=False):
        return g.chain([p(*v) for v in coords], gold=gold, radius=3.1)
    for h in [0, .38]:
        chain([(-.85,h,-.52),(.85,h,-.52),(.85,h,.52),(-.85,h,.52),(-.85,h,-.52)])
    for a in [-.85,.85]:
        for c in [-.52,.52]: chain([(a,0,c),(a,.38,c)])
    for a in [-.62,.62]:
        for c in [-.68,.68]:
            wheel = [(a + .27*cos(t*pi/6), -.17 + .27*sin(t*pi/6), c) for t in range(13)]
            chain(wheel, True)
            chain([(a,-.17,c),(a,.1,c)], True)
    chain([(0,.38,0),(0,1.03,0),(.26,1.03,0)], True)
    chain([(-.18,.4,-.35),(-.18,.57,.35),(.48,.57,.35),(.48,.4,-.35)])


def coverage(g):
    terrain(g, flat=True)
    coords = []
    for j in range(7):
        z = -3.4 + j*1.1
        coords.extend([((-3.5 if j%2 == 0 else 3.5),-.56,z),
                       ((3.5 if j%2 == 0 else -3.5),-.56,z)])
    g.chain(coords, gold=True, radius=3.4)


def mapping(g):
    h = terrain(g)
    rover(g, -1, h(-1,0)-.7+.44*.85, 0, .85)
    origin = (-1, 1.05, 0)
    for x, z in [(1,-2),(3,-1),(3,1),(1,3),(-.5,2)]:
        g.chain([origin,(x,h(x,z)-.65,z)], gold=True, faint=True, radius=2.5)


def coordination(g):
    terrain(g, flat=True)
    for x,z in [(-2,-1.5),(2,-1),(0,2)]:
        rover(g,x,-.55,z,.65)
    g.chain([(-2,.2,-1.5),(2,.2,-1),(0,.2,2),(-2,.2,-1.5)], gold=True, radius=3)


def render(g, title, filename):
    def project(p):
        x,y,z = p[:3]
        return (x-z, (x+z)*.43-y*1.12)
    xy = [project(p) for p in g.points]
    minx,maxx = min(p[0] for p in xy),max(p[0] for p in xy)
    miny,maxy = min(p[1] for p in xy),max(p[1] for p in xy)
    scale = min(650/max(1,maxx-minx), 264/max(1,maxy-miny))
    pos = [(400+(x-(minx+maxx)/2)*scale, 180+(y-(miny+maxy)/2)*scale) for x,y in xy]
    lines = []
    for a,b,gold,faint in g.edges:
        x1,y1 = pos[a]; x2,y2 = pos[b]
        color = "#f2b600" if gold else "#a86bff"
        opacity = ".26" if faint else ".9" if gold else ".68"
        lines.append(f'<path d="M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}" stroke="{color}" opacity="{opacity}" stroke-width="{1 if faint else 1.8}"/>')
    dots = []
    for i in sorted(range(len(g.points)), key=lambda k: g.points[k][0]+g.points[k][2]):
        x,y=pos[i]; _,_,_,gold,r=g.points[i]
        dots.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="url(#{"gold" if gold else "violet"})"/>')
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360" role="img" aria-label="{escape(title)}">
<defs>
<radialGradient id="bg"><stop stop-color="#210b38"/><stop offset="1" stop-color="#08060c"/></radialGradient>
<radialGradient id="violet" cx="28%" cy="22%" r="80%"><stop stop-color="#f3eaff"/><stop offset=".35" stop-color="#b783ff"/><stop offset="1" stop-color="#43008c"/></radialGradient>
<radialGradient id="gold" cx="28%" cy="22%" r="80%"><stop stop-color="#fff4ce"/><stop offset=".35" stop-color="#ffd75b"/><stop offset="1" stop-color="#9b6600"/></radialGradient>
<pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#b783ff" stroke-opacity=".09"/></pattern>
</defs><path d="M0 0h800v360H0z" fill="url(#bg)"/><path d="M0 0h800v360H0z" fill="url(#grid)"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">{''.join(lines)}</g>
{''.join(dots)}
<path d="M18 38V18h23M782 322v20h-23" fill="none" stroke="#f2b600" stroke-opacity=".55"/>
</svg>'''
    (OUT / filename).write_text(svg)


g = Graph(); terrain(g); render(g, "Terrain elevation mesh", "terrain.svg")
g = Graph(); h = terrain(g); rover(g, -1, h(-1,0)-.7+.44*1.2, 0, 1.2); render(g, "Ground rover on surveyed terrain", "rover.svg")
g = Graph(); coverage(g); render(g, "Boustrophedon coverage route", "coverage.svg")
g = Graph(); mapping(g); render(g, "Rover sensing a terrain mesh", "mapping.svg")
g = Graph(); coordination(g); render(g, "Coordinated ground robots", "coordination.svg")


def contour_background():
    """Draw elevation isolines from a synthetic field for the page background."""
    from math import exp, sin, cos
    width, height, step = 1200, 900, 12

    def elevation(x, y):
        return (1.8 * exp(-((x-230)**2 / 78000 + (y-240)**2 / 51000))
                + 1.4 * exp(-((x-950)**2 / 66000 + (y-660)**2 / 48000))
                - .8 * exp(-((x-670)**2 / 45000 + (y-280)**2 / 75000))
                + .16 * sin(x/110 + y/170) + .08 * cos(y/70 - x/190))

    values = [[elevation(x, y) for x in range(0, width+1, step)]
              for y in range(0, height+1, step)]
    paths = []
    for level_index in range(-7, 20):
        level = level_index * .095
        segments = []
        for j in range(height // step):
            for i in range(width // step):
                x, y = i*step, j*step
                corners = [(x,y,values[j][i]), (x+step,y,values[j][i+1]),
                           (x+step,y+step,values[j+1][i+1]), (x,y+step,values[j+1][i])]
                crossings = []
                for a,b in zip(corners, corners[1:] + corners[:1]):
                    if (a[2] < level) != (b[2] < level):
                        t = (level-a[2]) / (b[2]-a[2])
                        crossings.append((a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])))
                for k in range(0, len(crossings)-1, 2):
                    a,b = crossings[k:k+2]
                    segments.append(f'M{a[0]:.1f} {a[1]:.1f}L{b[0]:.1f} {b[1]:.1f}')
        opacity = ".19" if level_index % 4 == 0 else ".11"
        paths.append(f'<path d="{"".join(segments)}" stroke-opacity="{opacity}"/>')
    (OUT / "contours.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">'
        '<g fill="none" stroke="#9b42ff" stroke-width="1" stroke-linecap="round">'
        + ''.join(paths) + '</g></svg>')


contour_background()

# GNSS-denied navigation illustration for the mission section.
g = Graph()
height = terrain(g)
rover(g, -2.8, height(-2.8, -.8)-.7+.44*.9, -.8, .9)
route = [(-2.8,-.8),(-1.8,-.4),(-.6,.2),(.7,.5),(1.8,1.2),(3,1.5)]
g.chain([(x,height(x,z)-.62,z) for x,z in route], gold=True, radius=4)
for x,z in [(-1.5,1.8),(.8,-1.5),(2.8,2.3)]:
    g.chain([(x,height(x,z)-.7,z),(x,height(x,z)-.25,z)], gold=True, radius=4)
render(g, "GNSS-denied navigation using terrain landmarks", "gnss-denied-navigation.svg")
