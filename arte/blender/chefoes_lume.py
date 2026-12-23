# CHEFÕES DO LUME - Thunderhill Games
# Cria os 7 chefões lado a lado, cada um na sua coleção:
#   Rei das Sombras, Curupira, Saci, Iara, Boitatá, Lobisomem e Mula sem Cabeça.
# Como usar: Blender > aba Scripting > + New > cole este código > Run Script (play) ou Alt+P.
# Depois: F12 tira uma foto, ou na janela 3D aperte Z > Rendered para ver ao vivo.
#
# Quer ver só um? Troque a linha abaixo, por exemplo: MOSTRAR = 'saci'
# Opções: 'todos', 'rei', 'curupira', 'saci', 'iara', 'boitata', 'lobisomem', 'mula'
MOSTRAR = 'todos'

import bpy, math, random
from mathutils import Vector

random.seed(7)
TAU = math.tau

# ================= limpa a cena =================
if bpy.context.object and bpy.context.object.mode != 'OBJECT':
    bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.curves, bpy.data.textures):
    for b in list(blk):
        if b.users == 0:
            blk.remove(b)
for c in list(bpy.data.collections):
    bpy.data.collections.remove(c)

# ================= ajudantes =================
def inp(node, *names):
    for n in names:
        if n in node.inputs:
            return node.inputs[n]
    return None

def setin(node, value, *names):
    i = inp(node, *names)
    if i is not None:
        i.default_value = value

def principled(nt):
    return next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')

def novo_mat(nome):
    m = bpy.data.materials.new(nome)
    try:
        m.use_nodes = True
    except Exception:
        pass
    return m

def transparente(m):
    for attr, val in (('blend_method', 'BLEND'), ('surface_render_method', 'BLENDED')):
        try:
            setattr(m, attr, val)
        except Exception:
            pass

def suave(o):
    try:
        for p in o.data.polygons:
            p.use_smooth = True
    except Exception:
        pass
    return o

# ================= materiais =================
def mat_sombra(nome, base, brilho, escala=3.2, fino=0.018, quanto=0.5, forca=3.0, relevo=60.0):
    """Pele de sombra viva: quase preta, com rachaduras que brilham na cor do chefão."""
    m = novo_mat(nome); nt = m.node_tree; L = nt.links; b = principled(nt)
    setin(b, (*base, 1), 'Base Color'); setin(b, 0.55, 'Roughness'); setin(b, 0.35, 'Specular IOR Level', 'Specular')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    ns = nt.nodes.new('ShaderNodeTexNoise'); setin(ns, 3.0, 'Scale'); setin(ns, 8.0, 'Detail')
    sc = nt.nodes.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; setin(sc, 0.15, 'Scale')
    ad = nt.nodes.new('ShaderNodeVectorMath'); ad.operation = 'ADD'
    L.new(ns.outputs['Color'], sc.inputs[0]); L.new(tc.outputs['Object'], ad.inputs[0]); L.new(sc.outputs[0], ad.inputs[1])
    vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; setin(vo, escala, 'Scale')
    L.new(ad.outputs[0], vo.inputs['Vector'])
    rp = nt.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].color = (1, 1, 1, 1); rp.color_ramp.elements[1].position = fino; rp.color_ramp.elements[1].color = (0, 0, 0, 1)
    L.new(vo.outputs['Distance'], rp.inputs['Fac'])
    mk = nt.nodes.new('ShaderNodeTexNoise'); setin(mk, 1.6, 'Scale'); setin(mk, 2.0, 'Detail')
    mr = nt.nodes.new('ShaderNodeValToRGB')
    mr.color_ramp.elements[0].position = 1 - quanto; mr.color_ramp.elements[0].color = (0, 0, 0, 1)
    mr.color_ramp.elements[1].position = min(1, 1.16 - quanto); mr.color_ramp.elements[1].color = (1, 1, 1, 1)
    L.new(tc.outputs['Object'], mk.inputs['Vector']); L.new(mk.outputs['Fac'], mr.inputs['Fac'])
    m1 = nt.nodes.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'
    L.new(rp.outputs['Color'], m1.inputs[0]); L.new(mr.outputs['Color'], m1.inputs[1])
    # contorno de luz (fresnel), igual ao do jogo
    fr = nt.nodes.new('ShaderNodeLayerWeight'); setin(fr, 0.18, 'Blend')
    rim = nt.nodes.new('ShaderNodeMath'); rim.operation = 'MULTIPLY'; rim.inputs[1].default_value = 0.6
    L.new(fr.outputs['Fresnel'], rim.inputs[0])
    soma = nt.nodes.new('ShaderNodeMath'); soma.operation = 'ADD'
    L.new(m1.outputs[0], soma.inputs[0]); L.new(rim.outputs[0], soma.inputs[1])
    em = nt.nodes.new('ShaderNodeMath'); em.operation = 'MULTIPLY'; em.inputs[1].default_value = forca
    L.new(soma.outputs[0], em.inputs[0])
    setin(b, (*brilho, 1), 'Emission Color', 'Emission')
    es = inp(b, 'Emission Strength')
    if es is not None:
        L.new(em.outputs[0], es)
    bp = nt.nodes.new('ShaderNodeBump'); setin(bp, 0.25, 'Strength')
    n2 = nt.nodes.new('ShaderNodeTexNoise'); setin(n2, relevo, 'Scale'); setin(n2, 6.0, 'Detail')
    L.new(n2.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def mat_escama(nome, base, brilho, forca=2.0, escala=40.0):
    """Escamas: células de Voronoi em relevo com brilho entre elas."""
    m = novo_mat(nome); nt = m.node_tree; L = nt.links; b = principled(nt)
    setin(b, (*base, 1), 'Base Color'); setin(b, 0.3, 'Roughness'); setin(b, 0.4, 'Metallic')
    vo = nt.nodes.new('ShaderNodeTexVoronoi'); setin(vo, escala, 'Scale')
    bp = nt.nodes.new('ShaderNodeBump'); setin(bp, 0.6, 'Strength')
    L.new(vo.outputs['Distance'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    ed = nt.nodes.new('ShaderNodeTexVoronoi'); ed.feature = 'DISTANCE_TO_EDGE'; setin(ed, escala, 'Scale')
    rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (1, 1, 1, 1); rp.color_ramp.elements[1].position = 0.018; rp.color_ramp.elements[1].color = (0, 0, 0, 1)
    L.new(ed.outputs['Distance'], rp.inputs['Fac'])
    em = nt.nodes.new('ShaderNodeMath'); em.operation = 'MULTIPLY'; em.inputs[1].default_value = forca
    L.new(rp.outputs['Color'], em.inputs[0])
    setin(b, (*brilho, 1), 'Emission Color', 'Emission')
    es = inp(b, 'Emission Strength')
    if es is not None:
        L.new(em.outputs[0], es)
    return m

def mat_simples(nome, cor, rough=0.5, metal=0.0, emis=None, forca=0.0, alfa=1.0):
    m = novo_mat(nome); b = principled(m.node_tree)
    setin(b, (*cor, 1), 'Base Color'); setin(b, rough, 'Roughness'); setin(b, metal, 'Metallic')
    if emis:
        setin(b, (*emis, 1), 'Emission Color', 'Emission'); setin(b, forca, 'Emission Strength')
    if alfa < 1:
        setin(b, alfa, 'Alpha'); transparente(m)
    return m

def mat_fogo(nome, c1, c2, forca=2.6):
    m = novo_mat(nome); nt = m.node_tree; L = nt.links
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); emi = nt.nodes.new('ShaderNodeEmission'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
    lw = nt.nodes.new('ShaderNodeLayerWeight'); setin(lw, 0.35, 'Blend')
    rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (*c1, 1); rp.color_ramp.elements[1].color = (*c2, 1)
    L.new(lw.outputs['Facing'], rp.inputs['Fac']); L.new(rp.outputs['Color'], emi.inputs['Color']); emi.inputs['Strength'].default_value = min(forca, 2.0)
    L.new(lw.outputs['Facing'], mx.inputs['Fac']); L.new(emi.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs['Surface'])
    transparente(m)
    return m

def mat_olho(nome, cor, forca=12.0):
    forca = min(forca, 5.0)
    return mat_simples(nome, cor, 0.2, 0.0, cor, forca)

# ================= peças =================
def skin(nome, nos, arestas, mat, raiz=0, nivel=2, alisa=0.6, passos=6, rugas=0.0):
    """Cria um corpo orgânico a partir de pontos (x, y, z, raio_x, raio_y) ligados por arestas."""
    me = bpy.data.meshes.new(nome)
    me.from_pydata([n[:3] for n in nos], arestas, [])
    me.update()
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    o.modifiers.new('Skin', 'SKIN')
    for i, sv in enumerate(me.skin_vertices[0].data):
        sv.radius = nos[i][3:5]
    me.skin_vertices[0].data[raiz].use_root = True
    s = o.modifiers.new('Suave', 'SUBSURF'); s.levels = nivel; s.render_levels = nivel + 1
    if alisa:
        l = o.modifiers.new('Arredonda', 'SMOOTH'); l.factor = alisa; l.iterations = passos
    if rugas:
        tx = bpy.data.textures.new(nome + ' rugas', 'CLOUDS'); tx.noise_scale = 0.06; tx.noise_depth = 3
        d = o.modifiers.new('Rugas', 'DISPLACE'); d.texture = tx; d.strength = rugas; d.mid_level = 0.5
    me.materials.append(mat)
    return o

class Grafo:
    def __init__(self):
        self.nos, self.ar = [], []
    def p(self, x, y, z, rx, ry=None):
        self.nos.append((x, y, z, rx, ry if ry is not None else rx)); return len(self.nos) - 1
    def liga(self, *ids):
        for a, b in zip(ids, ids[1:]):
            self.ar.append((a, b))

def bola(nome, loc, raio, mat, esc=(1, 1, 1), seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=raio, location=loc, segments=seg, ring_count=seg // 2)
    o = bpy.context.object; o.name = nome; o.scale = esc; o.data.materials.append(mat); return suave(o)

def cone(nome, loc, r1, r2, h, mat, rot=(0, 0, 0), v=20):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r1, radius2=r2, depth=h, location=loc, rotation=rot)
    o = bpy.context.object; o.name = nome; o.data.materials.append(mat); return suave(o)

def toro(nome, loc, R, r, mat, rot=(0, 0, 0), esc=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot)
    o = bpy.context.object; o.name = nome; o.scale = esc; o.data.materials.append(mat); return suave(o)

def aponta(o, de, para):
    """Gira um objeto (feito em pé no eixo Z) para ir de um ponto a outro."""
    d = Vector(para) - Vector(de)
    o.location = (Vector(de) + Vector(para)) / 2
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    return o

def garra(nome, de, para, r, mat):
    o = cone(nome, (0, 0, 0), r, 0.0, (Vector(para) - Vector(de)).length, mat, v=10)
    return aponta(o, de, para)

_ruido = None
def chama(loc, alt, larg, mat, incl=0.0, giro=None, nome='Chama'):
    global _ruido
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=loc, segments=20, ring_count=10)
    c = bpy.context.object; c.name = nome; c.scale = (larg, larg, alt)
    c.rotation_euler = (math.radians(incl), 0, math.radians(giro if giro is not None else random.uniform(-15, 15)))
    c.data.materials.append(mat)
    for v in c.data.vertices:
        t = (v.co.z + 1) / 2; k = max(0.0, 1 - t) ** 0.8 + 0.05
        v.co.x *= k; v.co.y *= k; v.co.x += math.sin(t * 5 + loc[0] * 10 + loc[1] * 7) * 0.25 * t
    if _ruido is None:
        _ruido = bpy.data.textures.new('ruido_fogo', 'CLOUDS'); _ruido.noise_scale = 0.4
    d = c.modifiers.new('Tremido', 'DISPLACE'); d.texture = _ruido; d.strength = 0.1
    return suave(c)

def luz(nome, tipo, loc, energia, cor, raio=0.1):
    ld = bpy.data.lights.new(nome, tipo); ld.energy = energia; ld.color = cor
    try:
        ld.shadow_soft_size = raio
    except Exception:
        pass
    o = bpy.data.objects.new(nome, ld); bpy.context.collection.objects.link(o); o.location = loc; return o

def olhos(x, y, z, r, mat, sep, pupila=None):
    for s in (-1, 1):
        bola('Olho', (x + s * sep, y, z), r, mat, seg=16)
        if pupila:
            bola('Pupila', (x + s * sep, y + r * 0.85, z), r * 0.45, pupila, esc=(0.45, 0.4, 1.2), seg=12)

def humano(g, a, larg=1.0, barriga=1.0, musc=1.0, pe_tras=False, pernas=2, curvado=0.0, cabeca=0.085, pata=False, braco=1.0):
    """Esqueleto de gente com músculos, mãos de 5 dedos e pés com dedos (olhando para +Y)."""
    m = musc
    def Y(z):
        return curvado * a * max(0.0, z / a - 0.45) * 0.9
    def P(x, z, dy, rx, ry=None):
        return g.p(x, Y(z) + dy * a, z, rx, ry)
    pelve = P(0, 0.5 * a, -0.005, 0.115 * a * larg, 0.085 * a)
    abd = P(0, 0.58 * a, 0.012, 0.112 * a * larg * barriga ** 0.5, 0.088 * a * barriga)
    cost = P(0, 0.665 * a, 0.0, 0.135 * a * larg, 0.095 * a)
    peito = P(0, 0.74 * a, 0.006, 0.158 * a * larg * m ** 0.5, 0.102 * a)
    trap = P(0, 0.805 * a, -0.012, 0.17 * a * larg * m ** 0.5, 0.07 * a)
    pesc = P(0, 0.85 * a, 0.0, 0.043 * a * m ** 0.7)
    zc = 0.855 * a + cabeca * a * 0.9
    base = P(0, zc - cabeca * a * 0.5, 0.0, 0.05 * a * m ** 0.7)
    g.liga(pelve, abd, cost, peito, trap, pesc, base)
    pts = {'pelve': pelve, 'cab': (0, Y(zc) + 0.01 * a, zc), 'r': cabeca * a, 'maos': [], 'dedos': [], 'pes': [], 'unhas_pe': []}
    def dedo(raiz, x0, y0, z0, dx, dy, dz, n, r0, r1, lista):
        prev = raiz; ult = None
        for k in range(1, n + 1):
            t = k / n
            q = g.p(x0 + dx * t, y0 + dy * t, z0 + dz * t, r0 + (r1 - r0) * t)
            g.liga(prev, q); ult, prev = (x0 + dx * (t - 1 / n), y0 + dy * (t - 1 / n), z0 + dz * (t - 1 / n)), q
        lista.append(((x0 + dx, y0 + dy, z0 + dz), ult))
    for s in (-1, 1):
        X = lambda k: s * k * a * larg
        omb = P(X(0.19), 0.79 * a, -0.005, 0.062 * a * m)
        bic = P(X(0.225), 0.71 * a, 0.012, 0.046 * a * m, 0.052 * a * m)
        cot = P(X(0.25), 0.635 * a, -0.012, 0.031 * a)
        ant = P(X(0.265), 0.585 * a, 0.02, 0.04 * a * m, 0.036 * a * m)
        zp = 0.52 * a - (braco - 1) * 0.12 * a
        pul = P(X(0.28), zp, 0.035, 0.024 * a, 0.02 * a)
        zm = zp - 0.04 * a
        palma = P(X(0.287), zm, 0.045, 0.02 * a, 0.03 * a)
        g.liga(trap, omb); g.liga(omb, bic, cot, ant, pul, palma)
        px, py, pz = g.nos[palma][:3]
        pts['maos'].append((px, py, pz))
        for k in range(4):
            comp = (0.052, 0.06, 0.057, 0.046)[k] * a
            dedo(palma, px + s * 0.004 * a, py + (k - 1.5) * 0.013 * a + 0.004 * a, pz - 0.022 * a, s * 0.006 * a, (k - 1.5) * 0.006 * a + 0.006 * a, -comp, 3, 0.0085 * a, 0.0055 * a, pts['dedos'])
        dedo(palma, px - s * 0.004 * a, py + 0.024 * a, pz - 0.004 * a, -s * 0.008 * a, 0.03 * a, -0.022 * a, 2, 0.009 * a, 0.006 * a, pts['dedos'])
    if pernas:
        for s in ((-1, 1) if pernas == 2 else (0,)):
            x = s * 0.082 * a * larg
            ga = g.p(x * 0.8, -0.045 * a, 0.48 * a, 0.058 * a * m ** 0.5, 0.05 * a)  # glúteo
            g.liga(pelve, ga)
            anca = g.p(x, 0.0, 0.46 * a, 0.08 * a * m)
            g.liga(pelve, anca)
            d = -1 if pe_tras else 1
            if pata:
                coxa = g.p(x, 0.03 * a, 0.38 * a, 0.08 * a * m, 0.09 * a * m)
                joe = g.p(x, 0.07 * a, 0.3 * a, 0.045 * a)
                pant = g.p(x, 0.0, 0.22 * a, 0.05 * a * m, 0.06 * a * m)
                jar = g.p(x, -0.07 * a, 0.12 * a, 0.03 * a)
                meta = g.p(x, -0.04 * a, 0.045 * a, 0.03 * a)
                pe = g.p(x, 0.03 * a, 0.022 * a, 0.035 * a, 0.022 * a)
                g.liga(anca, coxa, joe, pant, jar, meta, pe)
                fx, fy, fz = g.nos[pe][:3]
                for k in range(4):
                    dedo(pe, fx + (k - 1.5) * 0.017 * a, fy + 0.01 * a, fz, (k - 1.5) * 0.006 * a, 0.045 * a, -0.01 * a, 2, 0.012 * a, 0.008 * a, pts['unhas_pe'])
            else:
                coxa = g.p(x, 0.012 * a, 0.37 * a, 0.066 * a * m ** 0.7, 0.072 * a * m ** 0.7)
                joe = g.p(x, 0.018 * a, 0.27 * a, 0.044 * a)
                pant = g.p(x, -0.016 * a, 0.19 * a, 0.048 * a * m, 0.055 * a * m)
                tor = g.p(x, 0.0, 0.065 * a, 0.027 * a)
                calc = g.p(x, -d * 0.022 * a, 0.026 * a, 0.03 * a)
                pe = g.p(x, d * 0.05 * a, 0.02 * a, 0.036 * a, 0.02 * a)
                g.liga(anca, coxa, joe, pant, tor, calc); g.liga(tor, pe)
                fx, fy, fz = g.nos[pe][:3]
                for k in range(5):
                    dedo(pe, fx + (k - 2) * 0.014 * a, fy + d * 0.03 * a, fz - 0.004 * a, (k - 2) * 0.003 * a, d * (0.03 - abs(k - 2) * 0.004) * a, -0.004 * a, 2, (0.011 if k else 0.0) * a + (0.013 * a if k == 2 else 0.0) * 0 + 0.008 * a, 0.006 * a, pts['unhas_pe'])
            pts['pes'].append(((fx, fy, fz), d))
    return pts

def rosto(c, r, pele, olho, boca=None, sobr=1.0, queixo=1.0, nariz=True):
    """Cabeça esculpida: crânio, testa, maçãs do rosto, queixo, nariz e olhos fundos."""
    hx, hy, hz = c
    bola('Crânio', (hx, hy - 0.08 * r, hz + 0.12 * r), r, pele, esc=(0.88, 1.0, 1.0))
    bola('Rosto', (hx, hy + 0.32 * r, hz - 0.22 * r), 0.66 * r, pele, esc=(0.95, 0.85, 1.0))
    bola('Queixo', (hx, hy + 0.5 * r, hz - 0.66 * r), 0.34 * r, pele, esc=(1.3 * queixo, 0.85, 0.75))
    bola('Testa', (hx, hy + 0.64 * r, hz + 0.27 * r), 0.2 * r, pele, esc=(3.2, 0.95, 0.7 * sobr))
    for s in (-1, 1):
        bola('Maçã do rosto', (hx + s * 0.42 * r, hy + 0.56 * r, hz - 0.1 * r), 0.2 * r, pele, esc=(1.2, 0.8, 0.8))
        bola('Olho', (hx + s * 0.3 * r, hy + 0.72 * r, hz + 0.06 * r), 0.12 * r, olho, seg=16)
        bola('Orelha', (hx + s * 0.86 * r, hy + 0.0 * r, hz - 0.02 * r), 0.22 * r, pele, esc=(0.35, 0.8, 1.1))
    if nariz:
        bola('Nariz', (hx, hy + 0.9 * r, hz - 0.12 * r), 0.13 * r, pele, esc=(0.8, 1.0, 1.5))
        for s in (-1, 1):
            bola('Narina', (hx + s * 0.08 * r, hy + 0.9 * r, hz - 0.28 * r), 0.07 * r, pele, seg=10)
    if boca:
        bola('Boca', (hx, hy + 0.82 * r, hz - 0.43 * r), 0.2 * r, boca, esc=(1.4, 0.3, 0.22), seg=16)
    return {'topo': (hx, hy - 0.05 * r, hz + 1.05 * r)}

def garras_nos(pontas, comp, r, mat, nome='Garra'):
    for (ponta, antes) in pontas:
        v = Vector(ponta) - Vector(antes)
        if v.length < 1e-6:
            continue
        v = v.normalized()
        fim = Vector(ponta) + v * comp + Vector((0, 0, -comp * 0.3))
        garra(nome, ponta, tuple(fim), r, mat)

def pelo(o, mat, qtd=6000, comp=0.08, cai=0.6):
    """Pelo: milhares de fios finos saindo da pele, caindo um pouco para baixo e para trás."""
    dg = bpy.context.evaluated_depsgraph_get()
    oe = o.evaluated_get(dg); me = oe.to_mesh()
    faces = [(p.center.copy(), p.normal.copy(), p.area) for p in me.polygons]
    oe.to_mesh_clear()
    if not faces:
        return None
    tot = sum(f[2] for f in faces); acc = []; c = 0.0
    for f in faces:
        c += f[2]; acc.append(c)
    import bisect
    vs, fs = [], []
    for _ in range(qtd):
        k = min(bisect.bisect_left(acc, random.uniform(0, tot)), len(faces) - 1)
        cen, n, _a = faces[k]
        L = comp * random.uniform(0.6, 1.3)
        d = (n + Vector((random.uniform(-.3, .3), -cai * 0.5, -cai))).normalized()
        lado = n.cross(Vector((0, 0, 1)))
        if lado.length < 1e-4:
            lado = Vector((1, 0, 0))
        lado = lado.normalized() * comp * 0.06
        b = len(vs)
        meio = cen + d * L * 0.5 + Vector((0, 0, -L * 0.15))
        vs += [tuple(cen - lado), tuple(cen + lado), tuple(meio + lado * 0.5), tuple(meio - lado * 0.5), tuple(cen + d * L + Vector((0, 0, -L * 0.35)))]
        fs += [(b, b + 1, b + 2, b + 3), (b + 3, b + 2, b + 4)]
    m2 = bpy.data.meshes.new(o.name + ' pelo'); m2.from_pydata(vs, [], fs); m2.update()
    po = bpy.data.objects.new(o.name + ' (pelo)', m2); bpy.context.collection.objects.link(po)
    m2.materials.append(mat)
    return po

# ================= cena: coleções por chefão =================
cena = bpy.context.scene
raiz_col = bpy.data.collections.new('Chefões do Lume'); cena.collection.children.link(raiz_col)

def usar_colecao(nome):
    c = bpy.data.collections.new(nome); raiz_col.children.link(c)
    lc = bpy.context.view_layer.layer_collection.children['Chefões do Lume'].children[nome]
    bpy.context.view_layer.active_layer_collection = lc
    return c

def monta(nome, x, giro, faz):
    col = usar_colecao(nome)
    faz()
    alvo = bpy.data.objects.new(nome + ' (mover aqui)', None); col.objects.link(alvo)
    alvo.location = (x, 0, 0); alvo.rotation_euler = (0, 0, math.radians(180 + giro))
    for o in col.objects:
        if o is not alvo and o.parent is None:
            o.parent = alvo
    # nome do chefão no chão
    tc = bpy.data.curves.new(nome, 'FONT'); tc.body = nome; tc.align_x = 'CENTER'; tc.size = 0.32; tc.extrude = 0.01
    t = bpy.data.objects.new('Placa ' + nome, tc); col.objects.link(t); t.location = (x, -1.3 if len(lista) == 1 else -2.3, 0.02)
    t.data.materials.append(mat_simples('Letra ' + nome, (1, 0.85, 0.5), 0.5, 0, (1, 0.7, 0.3), 2.0))
    return col

# ================= 1. Rei das Sombras =================
def rei():
    pele = mat_sombra('Rei - pele', (0.01, 0.005, 0.015), (0.75, 0.1, 1.0), escala=2.4, quanto=0.45, forca=3.5)
    g = Grafo(); pts = humano(g, 3.0, larg=1.2, barriga=0.8, musc=1.3, curvado=0.25, cabeca=0.075, braco=1.25)
    skin('Rei das Sombras', g.nos, g.ar, pele, alisa=0.35, passos=2, rugas=0.02)
    olho = mat_olho('Rei - olhos', (1.0, 0.15, 0.35), 18)
    boca = mat_olho('Rei - boca', (1.0, 0.2, 0.3), 6)
    f = rosto(pts['cab'], pts['r'], pele, olho, boca, sobr=1.6, queixo=1.3)
    hx, hy, hz = pts['cab']; r = pts['r']
    osso = mat_simples('Rei - chifres', (0.06, 0.05, 0.05), 0.4)
    dente = mat_simples('Rei - presas', (0.85, 0.8, 0.75), 0.3)
    for s in (-1, 1):
        for k in range(5):  # chifre curvo em gomos
            t0, t1 = k / 5, (k + 1) / 5
            P = lambda t: (hx + s * (0.45 + t * 0.9) * r, hy - (0.1 + t * t * 0.8) * r, hz + (0.6 + math.sin(t * 2.4) * 1.6) * r)
            o = cone('Chifre', (0, 0, 0), 0.24 * r * (1 - t0) + 0.02, 0.24 * r * (1 - t1) + 0.01, 1, osso, v=12)
            o.scale.z = (Vector(P(t1)) - Vector(P(t0))).length * 1.05; aponta(o, P(t0), P(t1))
        garra('Presa', (hx + s * 0.18 * r, hy + 0.86 * r, hz - 0.4 * r), (hx + s * 0.2 * r, hy + 0.9 * r, hz - 0.05 * r), 0.05 * r, dente)
    garras_nos(pts['dedos'], 0.07, 0.016, osso)
    garras_nos(pts['unhas_pe'], 0.05, 0.014, osso)
    # ombreiras de osso e cicatrizes de cristal no peito
    for s in (-1, 1):
        for k in range(3):
            garra('Espinho do ombro', (s * 0.62, 0.72 + k * 0.08 - 0.1, 2.42 - k * 0.04), (s * (0.85 + k * 0.05), 0.6 + k * 0.1 - 0.1, 2.75 - k * 0.08), 0.05, osso)
    cris = mat_simples('Rei - coroa de cristal', (0.6, 0.05, 0.3), 0.05, 0.0, (1.0, 0.1, 0.45), 6.0, alfa=0.85)
    tx, ty, tz = f['topo']
    for k in range(9):
        a = k / 9 * TAU; h = 0.22 + (k % 3 == 0) * 0.15
        c = cone('Cristal da coroa', (tx + math.cos(a) * 0.6 * r, ty + math.sin(a) * 0.6 * r, tz - 0.1 * r + h / 2), 0.04, 0.0, h, cris, v=6)
        c.rotation_euler = (math.cos(a) * 0.3, -math.sin(a) * 0.3, 0)
    for k in range(5):
        c = cone('Cristal no peito', (random.uniform(-0.25, 0.25), 0.62, random.uniform(1.95, 2.3)), 0.035, 0.0, 0.14, cris, rot=(-1.3, random.uniform(-0.4, 0.4), 0), v=6)
    fum = mat_simples('Rei - fumaça', (0.02, 0.0, 0.03), 1.0, alfa=0.35)
    for k in range(10):
        a = k / 10 * TAU
        bola('Fumaça', (math.cos(a) * 0.55, math.sin(a) * 0.55, 0.15), 0.32, fum, esc=(1.3, 1.3, 0.5), seg=12)
    luz('Luz da coroa', 'POINT', (hx, hy, hz + 0.6), 150, (1.0, 0.2, 0.5), 0.2)

# ================= 2. Curupira =================
def curupira():
    pele = mat_sombra('Curupira - pele', (0.03, 0.012, 0.006), (1.0, 0.35, 0.05), escala=4.5, quanto=0.35, forca=2.5)
    g = Grafo(); pts = humano(g, 1.35, larg=0.88, barriga=0.95, musc=0.85, pe_tras=True, cabeca=0.1)
    skin('Curupira', g.nos, g.ar, pele, alisa=0.3, passos=2, rugas=0.006)
    olho = mat_olho('Curupira - olhos', (1.0, 0.6, 0.1), 12)
    boca = mat_simples('Curupira - boca', (0.02, 0.0, 0.0), 0.6)
    f = rosto(pts['cab'], pts['r'], pele, olho, boca, sobr=1.2)
    hx, hy, hz = pts['cab']; r = pts['r']
    dente = mat_simples('Curupira - dentes', (0.95, 0.92, 0.85), 0.3)
    for s in (-1, 1):
        cone('Dentinho', (hx + s * 0.18 * r, hy + 0.9 * r, hz - 0.5 * r), 0.03 * r, 0.0, 0.18 * r, dente, rot=(math.pi, 0, 0), v=6)
        cone('Orelha pontuda', (hx + s * 0.95 * r, hy - 0.05 * r, hz + 0.15 * r), 0.12 * r, 0.0, 0.7 * r, pele, rot=(0.2, s * 1.15, 0), v=10)
    # saia de folhas em camadas
    folha = mat_simples('Folhas', (0.03, 0.16, 0.02), 0.55)
    folha2 = mat_simples('Folhas secas', (0.12, 0.08, 0.02), 0.6)
    for cam in range(2):
        for k in range(18):
            a = k / 18 * TAU + cam * 0.17
            bpy.ops.mesh.primitive_plane_add(size=1, location=(math.cos(a) * 0.13, math.sin(a) * 0.12, 0.63 - cam * 0.05))
            fo = bpy.context.object; fo.name = 'Folha'; fo.scale = (0.05, 0.13, 1)
            fo.rotation_euler = (math.radians(70 + cam * 8), 0, a + math.pi / 2); fo.data.materials.append(folha if (k + cam) % 3 else folha2)
            bd = fo.modifiers.new('Curva', 'SIMPLE_DEFORM'); bd.deform_method = 'BEND'; bd.angle = 0.6; bd.deform_axis = 'X'
    cip = mat_simples('Cipó', (0.08, 0.05, 0.02), 0.7)
    toro('Cinto de cipó', (0, 0.0, 0.66), 0.13, 0.012, cip, esc=(1, 0.85, 1))
    sem = mat_simples('Sementes', (0.5, 0.08, 0.03), 0.3)
    for k in range(14):
        a = k / 14 * TAU
        bola('Semente', (math.cos(a) * 0.1, math.sin(a) * 0.075 + 0.01, 1.08 - abs(math.sin(a)) * 0.015), 0.013, sem, seg=10)
    fogo = mat_fogo('Curupira - cabelo de fogo', (1.0, 0.28, 0.02), (0.8, 0.03, 0.0), 2.0)
    tx, ty, tz = f['topo']
    for k in range(15):
        a = k / 15 * TAU
        chama((tx + math.cos(a) * 0.55 * r, ty + math.sin(a) * 0.6 * r - 0.2 * r, tz - 0.25 * r), random.uniform(0.12, 0.22), 0.035, fogo, incl=-math.sin(a) * 25 - 15, giro=-math.degrees(a) * 0.1)
    luz('Luz do cabelo', 'POINT', (hx, hy, hz + 0.3), 60, (1.0, 0.45, 0.1), 0.15)

# ================= 3. Saci-Pererê =================
def saci():
    pele = mat_sombra('Saci - pele', (0.02, 0.01, 0.008), (1.0, 0.15, 0.08), escala=4.5, quanto=0.35, forca=2.5)
    g = Grafo(); pts = humano(g, 1.25, larg=0.82, barriga=0.85, musc=0.8, pernas=1, cabeca=0.095)
    skin('Saci', g.nos, g.ar, pele, alisa=0.3, passos=2, rugas=0.006)
    olho = mat_olho('Saci - olhos', (1.0, 0.9, 0.4), 10)
    dente = mat_simples('Saci - sorriso', (0.95, 0.95, 0.9), 0.3, 0, (1, 1, 1), 0.3)
    rosto(pts['cab'], pts['r'], pele, olho, dente, sobr=0.9)
    hx, hy, hz = pts['cab']; r = pts['r']
    # gorro vermelho dobrado
    gorro = mat_simples('Gorro vermelho', (0.55, 0.01, 0.01), 0.65, 0, (1.0, 0.05, 0.02), 0.6)
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.95 * r, radius2=0.0, depth=3.0 * r, location=(hx, hy - 0.1 * r, hz + 1.9 * r))
    gc = bpy.context.object; gc.name = 'Gorro'; gc.data.materials.append(gorro)
    bd = gc.modifiers.new('Dobra', 'SIMPLE_DEFORM'); bd.deform_method = 'BEND'; bd.angle = math.radians(-110); bd.deform_axis = 'X'
    suave(gc)
    toro('Barra do gorro', (hx, hy - 0.1 * r, hz + 0.55 * r), 0.92 * r, 0.13 * r, gorro)
    # bermuda rasgada
    pano = mat_simples('Bermuda', (0.12, 0.09, 0.06), 0.8)
    bola('Bermuda', (0, -0.005, 0.6), 0.125, pano, esc=(1.05, 0.85, 0.55))
    # cachimbo com fumaça
    mad = mat_simples('Cachimbo', (0.15, 0.06, 0.02), 0.5)
    bx, by, bz = hx + 0.2 * r, hy + 0.85 * r, hz - 0.45 * r
    garra('Cabo do cachimbo', (bx, by, bz), (bx + 0.08, by + 0.1, bz - 0.03), 0.008, mad)
    cone('Fornilho', (bx + 0.09, by + 0.11, bz + 0.0), 0.022, 0.028, 0.06, mad)
    brasa = mat_olho('Brasa do cachimbo', (1.0, 0.3, 0.05), 15)
    bola('Brasa', (bx + 0.09, by + 0.11, bz + 0.03), 0.018, brasa, seg=10)
    fum = mat_simples('Fumaça do cachimbo', (0.6, 0.6, 0.6), 1.0, alfa=0.3)
    for k in range(6):
        bola('Fumacinha', (bx + 0.09 + math.sin(k) * 0.04, by + 0.11, bz + 0.1 + k * 0.07), 0.03 + k * 0.01, fum, seg=10)
    vento = mat_simples('Redemoinho', (0.5, 0.4, 0.3), 1.0, alfa=0.25)
    for k in range(5):
        toro('Redemoinho', (0, 0, 0.08 + k * 0.1), 0.18 + k * 0.06, 0.012, vento)

# ================= 4. Iara =================
def iara():
    pele = mat_sombra('Iara - pele', (0.02, 0.012, 0.01), (0.2, 1.0, 0.85), escala=4.0, quanto=0.3, forca=2.0)
    esc = mat_escama('Iara - cauda', (0.01, 0.06, 0.05), (0.15, 1.0, 0.8), 2.5, 45.0)
    # pedra onde ela canta
    pedra = mat_simples('Pedra molhada', (0.05, 0.06, 0.06), 0.25)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.5, location=(0, 0, 0.3))
    pd = bpy.context.object; pd.name = 'Pedra'; pd.scale = (1.2, 0.9, 0.85); pd.data.materials.append(pedra)
    dd = pd.modifiers.new('Rocha', 'DISPLACE'); tx = bpy.data.textures.new('rocha', 'VORONOI'); tx.noise_scale = 0.5; dd.texture = tx; dd.strength = 0.18
    suave(pd)
    g = Grafo(); pts = humano(g, 1.62, larg=0.85, barriga=0.8, musc=0.75, pernas=0, cabeca=0.068)
    skin('Iara (corpo)', g.nos, g.ar, pele, alisa=0.3, passos=2)
    olho = mat_olho('Iara - olhos', (0.4, 1.0, 0.9), 12)
    boca = mat_simples('Iara - boca', (0.05, 0.2, 0.18), 0.3)
    rosto(pts['cab'], pts['r'], pele, olho, boca, sobr=0.6, queixo=0.8)
    CX, CY, CZ = pts['cab']; CR = pts['r']
    # cauda de peixe curvada sobre a pedra
    t = Grafo(); prev = None; pts = []
    for k in range(10):
        u = k / 9
        x = math.sin(u * 2.2) * 0.65; y = -u * 0.5 + math.sin(u * 3) * 0.2; z = 0.8 - u * 0.55
        n = t.p(x, y, z, 0.13 * (1 - u * 0.8) + 0.02, 0.1 * (1 - u * 0.8) + 0.02)
        if prev is not None:
            t.liga(prev, n)
        prev = n; pts.append((x, y, z))
    skin('Iara (cauda)', t.nos, t.ar, esc)
    bat = mat_simples('Barbatana', (0.05, 0.35, 0.3), 0.2, 0.2, (0.15, 0.9, 0.75), 1.5, alfa=0.7)
    ex, ey, ez = pts[-1]
    for s in (-1, 1):
        bpy.ops.mesh.primitive_plane_add(size=1, location=(ex + s * 0.15, ey - 0.08, ez - 0.05))
        b = bpy.context.object; b.name = 'Barbatana'; b.scale = (0.3, 0.18, 1); b.rotation_euler = (0.3, 0, s * 0.6); b.data.materials.append(bat)
    # cabelo comprido escorrendo pelas costas
    cab_m = mat_simples('Cabelo', (0.005, 0.005, 0.008), 0.35, 0.2, (0.1, 0.6, 0.5), 0.3)
    for k in range(14):
        a = (k / 13 - 0.5) * 2.4
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.025, depth=0.62, location=(CX + math.sin(a) * 0.09, CY - 0.07 - abs(math.cos(a)) * 0.03, CZ - 0.22))
        h = bpy.context.object; h.name = 'Mecha'; h.data.materials.append(cab_m)
        h.rotation_euler = (math.radians(14 + random.uniform(0, 8)), math.sin(a) * 0.3, 0); h.scale = (1, 0.6, 1)
        bd = h.modifiers.new('Onda', 'SIMPLE_DEFORM'); bd.deform_method = 'BEND'; bd.angle = math.radians(random.uniform(-40, 40)); bd.deform_axis = 'Y'
        suave(h)
    # colar de conchas e água em volta
    concha = mat_simples('Conchas', (0.95, 0.85, 0.8), 0.2, 0.3)
    for k in range(9):
        a = math.pi * 0.15 + k / 8 * math.pi * 0.7
        bola('Concha', (math.cos(a) * 0.09, CY - 0.02 + math.sin(a) * 0.07, CZ - 0.2), 0.012, concha, seg=10)
    agua = mat_simples('Água da lagoa', (0.01, 0.05, 0.05), 0.04, 0.0, alfa=0.8)
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=1.9, fill_type='NGON', location=(0, 0, 0.05))
    w = bpy.context.object; w.name = 'Lagoa'; w.data.materials.append(agua)
    luz('Brilho da Iara', 'POINT', (0, 0.6, 1.5), 50, (0.3, 1.0, 0.85), 0.3)

# ================= 5. Boitatá =================
def boitata():
    esc = mat_escama('Boitatá - escamas', (0.015, 0.005, 0.0), (1.0, 0.2, 0.01), 0.7, 14.0)
    g = Grafo(); prev = None; pts = []
    N = 26
    for k in range(N):
        u = k / (N - 1)
        x = math.sin(u * TAU * 1.2) * 1.0 * (1 - u * 0.3); y = -u * 2.4 + 0.9; z = 0.28 + max(0, 0.6 - u * 2.5) * 1.6 + 0.05 * math.sin(u * 20)
        r = 0.32 * (1 - u) ** 0.7 + 0.03
        if k == 0:
            r = 0.3
        n = g.p(x, y, z, r, r * 0.85)
        if prev is not None:
            g.liga(prev, n)
        prev = n; pts.append((x, y, z, r))
    corpo = skin('Boitatá', g.nos, g.ar, esc)
    # cabeça de cobra
    hx, hy, hz, _ = pts[0]
    cab = bola('Cabeça', (hx, hy + 0.3, hz + 0.05), 0.3, esc, esc=(0.9, 1.4, 0.6))
    ol = mat_olho('Boitatá - olhos de fogo', (1.0, 0.55, 0.05), 30)
    pup = mat_simples('Pupila de cobra', (0.0, 0.0, 0.0), 0.2)
    for s in (-1, 1):
        bola('Olho de fogo', (hx + s * 0.19, hy + 0.45, hz + 0.15), 0.065, ol, seg=16)
        bola('Pupila', (hx + s * 0.235, hy + 0.47, hz + 0.15), 0.03, pup, esc=(0.35, 0.5, 1.6), seg=12)
        bola('Sobrancelha de osso', (hx + s * 0.17, hy + 0.42, hz + 0.23), 0.08, esc, esc=(1.1, 1.6, 0.45))
        bola('Narina', (hx + s * 0.06, hy + 0.7, hz + 0.1), 0.018, pup, seg=10)
    lingua = mat_simples('Língua', (0.6, 0.02, 0.02), 0.4)
    garra('Língua', (hx, hy + 0.68, hz - 0.02), (hx, hy + 0.98, hz - 0.08), 0.015, lingua)
    dente = mat_simples('Presas', (0.95, 0.9, 0.8), 0.3)
    for s in (-1, 1):
        garra('Presa', (hx + s * 0.08, hy + 0.62, hz - 0.03), (hx + s * 0.08, hy + 0.64, hz - 0.18), 0.022, dente)
    # chamas pelas costas
    fogo = mat_fogo('Boitatá - fogo', (1.0, 0.3, 0.02), (0.8, 0.04, 0.0), 2.0)
    for k, (x, y, z, r) in enumerate(pts[1:-2:2]):
        chama((x, y, z + r * 0.8), r * 1.1 + 0.08, r * 0.35 + 0.02, fogo, incl=-20)
    luz('Luz do Boitatá', 'POINT', (hx, hy + 0.6, hz + 0.6), 250, (1.0, 0.45, 0.1), 0.3)
    luz('Brasa no chão', 'POINT', (0, -0.6, 0.5), 120, (1.0, 0.3, 0.05), 0.5)

# ================= 6. Lobisomem =================
def lobisomem():
    pele = mat_sombra('Lobisomem - pele', (0.02, 0.018, 0.02), (0.45, 0.7, 1.0), escala=3.5, quanto=0.3, forca=2.0, relevo=180.0)
    g = Grafo(); pts = humano(g, 2.4, larg=1.12, barriga=0.9, musc=1.3, curvado=0.4, cabeca=0.06, pata=True, braco=1.2)
    corpo = skin('Lobisomem', g.nos, g.ar, pele, alisa=0.3, passos=2, rugas=0.012)
    hx, hy, hz = pts['cab']; hz -= 0.03
    bola('Crânio', (hx, hy - 0.02, hz + 0.02), 0.15, pele, esc=(0.95, 1.1, 0.9))
    f = Grafo(); a = f.p(hx, hy + 0.05, hz - 0.02, 0.12, 0.11); b = f.p(hx, hy + 0.22, hz - 0.06, 0.075, 0.07); c = f.p(hx, hy + 0.36, hz - 0.08, 0.045, 0.04); f.liga(a, b, c)
    skin('Focinho', f.nos, f.ar, pele, alisa=0.3, passos=2)
    j = Grafo(); a = j.p(hx, hy + 0.06, hz - 0.1, 0.08, 0.06); b = j.p(hx, hy + 0.3, hz - 0.16, 0.04, 0.03); j.liga(a, b)
    skin('Mandíbula', j.nos, j.ar, pele, alisa=0.3, passos=2)
    for s in (-1, 1):
        bola('Sobrancelha', (hx + s * 0.07, hy + 0.12, hz + 0.06), 0.045, pele, esc=(1.4, 0.9, 0.6))
    nariz = mat_simples('Nariz', (0.005, 0.005, 0.005), 0.15)
    bola('Nariz', (hx, hy + 0.41, hz - 0.06), 0.035, nariz, esc=(1.2, 0.8, 0.8))
    olho = mat_olho('Lobisomem - olhos', (1.0, 0.8, 0.15), 18)
    olhos(hx, hy + 0.14, hz + 0.03, 0.025, olho, 0.075)
    boca = mat_olho('Lobisomem - goela', (0.6, 0.05, 0.05), 1.5)
    bola('Goela', (hx, hy + 0.2, hz - 0.12), 0.06, boca, esc=(0.9, 2.2, 0.4))
    for s in (-1, 1):
        cone('Orelha', (hx + s * 0.1, hy - 0.06, hz + 0.18), 0.06, 0.0, 0.22, pele, rot=(-0.35, s * 0.3, 0), v=10)
    dente = mat_simples('Presas', (0.92, 0.88, 0.78), 0.3)
    for k in range(10):
        s = -1 if k < 5 else 1; jj = k % 5
        cone('Dente', (hx + s * (0.032 + jj * 0.008), hy + 0.36 - jj * 0.045, hz - 0.1), 0.01 + (jj == 1) * 0.006, 0.0, 0.04 + (jj == 1) * 0.03, dente, rot=(math.pi, 0, 0), v=6)
        cone('Dente de baixo', (hx + s * (0.028 + jj * 0.008), hy + 0.32 - jj * 0.045, hz - 0.15), 0.008, 0.0, 0.03, dente, v=6)
    unha = mat_simples('Garras', (0.08, 0.07, 0.06), 0.35)
    garras_nos(pts['dedos'], 0.09, 0.013, unha)
    garras_nos(pts['unhas_pe'], 0.07, 0.014, unha)
    # pelo de verdade no corpo todo
    fio = mat_simples('Lobisomem - pelo', (0.03, 0.03, 0.035), 0.6, 0.0, (0.3, 0.45, 0.8), 0.08)
    pelo(corpo, fio, 9000, 0.09)
    for k in range(22):
        a = k / 22 * math.pi - math.pi / 2
        garra('Tufo da juba', (math.sin(a) * 0.2, hy - 0.3, hz - 0.2 - abs(math.cos(a)) * 0.05), (math.sin(a) * 0.38, hy - 0.5, hz - 0.38 + random.uniform(0, 0.15)), 0.05, pele)
    cauda = Grafo(); c1 = cauda.p(0, -0.18, 1.12, 0.08); c2 = cauda.p(0, -0.55, 0.98, 0.11); c3 = cauda.p(0, -0.85, 0.72, 0.09); c4 = cauda.p(0, -0.98, 0.5, 0.03); cauda.liga(c1, c2, c3, c4)
    rabo = skin('Cauda', cauda.nos, cauda.ar, pele)
    pelo(rabo, fio, 1500, 0.13, 0.9)
    lua = mat_olho('Lua cheia', (0.9, 0.92, 1.0), 4)
    bola('Lua cheia', (0.6, -3.0, 4.2), 0.55, lua, seg=24)

# ================= 7. Mula sem Cabeça =================
def mula():
    pele = mat_sombra('Mula - pele', (0.012, 0.009, 0.008), (1.0, 0.25, 0.03), escala=3.2, quanto=0.5, forca=3.0)
    g = Grafo()
    cp = g.p(0, -1.2, 0.72, 0.035); cm = g.p(0, -1.12, 1.0, 0.06); ca = g.p(0, -1.0, 1.32, 0.1)
    garupa = g.p(0, -0.72, 1.4, 0.42, 0.44); lombo = g.p(0, -0.3, 1.36, 0.45, 0.5); barriga = g.p(0, 0.15, 1.34, 0.46, 0.52)
    cern = g.p(0, 0.55, 1.42, 0.42, 0.48); peito = g.p(0, 0.8, 1.3, 0.36, 0.42)
    p1 = g.p(0, 1.0, 1.62, 0.3, 0.34); p2 = g.p(0, 1.22, 1.84, 0.24, 0.27); p3 = g.p(0, 1.36, 1.96, 0.2, 0.21)
    g.liga(cp, cm, ca, garupa, lombo, barriga, cern, peito); g.liga(cern, p1, p2, p3)
    cascos = []
    for s in (-1, 1):
        x = 0.22 * s
        o1 = g.p(x, 0.7, 1.12, 0.2, 0.25); o2 = g.p(x, 0.68, 0.82, 0.12, 0.13); o3 = g.p(x, 0.66, 0.48, 0.08, 0.085); o4 = g.p(x, 0.69, 0.17, 0.065, 0.07); o5 = g.p(x, 0.71, 0.08, 0.05)
        g.liga(peito, o1, o2, o3, o4, o5); cascos.append((x, 0.72))
        t1 = g.p(x, -0.68, 1.15, 0.24, 0.3); t2 = g.p(x, -0.55, 0.84, 0.15, 0.17); t3 = g.p(x, -0.8, 0.5, 0.08, 0.09); t4 = g.p(x, -0.74, 0.17, 0.065, 0.07); t5 = g.p(x, -0.7, 0.08, 0.055)
        g.liga(garupa, t1, t2, t3, t4, t5); cascos.append((x, -0.69))
    skin('Mula sem Cabeça', g.nos, g.ar, pele, raiz=barriga)
    casco = mat_simples('Casco', (0.02, 0.018, 0.016), 0.35)
    ferro = mat_simples('Ferradura de prata', (0.85, 0.85, 0.9), 0.18, 1.0, (1.0, 0.35, 0.05), 0.6)
    for (x, y) in cascos:
        cone('Casco', (x, y, 0.06), 0.085, 0.065, 0.12, casco)
        toro('Ferradura', (x, y, 0.012), 0.075, 0.014, ferro, esc=(1, 1.15, 0.6))
    brasa = mat_olho('Pescoço em brasa', (1.0, 0.3, 0.05), 25)
    cone('Pescoço em brasa', (0, 1.42, 2.0), 0.16, 0.14, 0.05, brasa, rot=(math.radians(-40), 0, 0))
    couro = mat_simples('Sela de couro', (0.09, 0.035, 0.015), 0.55)
    bola('Sela', (0, 0.2, 1.66), 0.38, couro, esc=(1.05, 1.0, 0.28), seg=32)
    toro('Cilha', (0, 0.3, 1.35), 0.46, 0.035, couro, rot=(0, math.radians(90), 0))
    corr = mat_simples('Corrente', (0.35, 0.33, 0.32), 0.3, 1.0)
    for s in (-1, 1):
        for k in range(9):
            toro('Elo', (0.47 * s, 0.2 + math.sin(k * 0.7) * 0.02, 1.55 - k * 0.075), 0.028, 0.008, corr, rot=(math.radians(90), 0, math.radians(90 if k % 2 else 0)), esc=(1, 1.5, 1))
    fogo = mat_fogo('Mula - fogo', (1.0, 0.42, 0.05), (0.9, 0.06, 0.0), 2.6)
    chama((0, 1.5, 2.35), 0.42, 0.15, fogo, incl=-25)
    for k in range(6):
        a = k / 6 * TAU
        chama((math.cos(a) * 0.07, 1.48 + math.sin(a) * 0.07, 2.25 + random.uniform(0, 0.1)), random.uniform(0.22, 0.34), random.uniform(0.06, 0.09), fogo, incl=-25 + random.uniform(-15, 15))
    for k in range(7):
        t = k / 6
        chama((0, 1.3 - t * 0.6, 2.17 - t * 0.35), 0.16 - t * 0.04, 0.045, fogo, incl=-45)
    for k in range(5):
        t = k / 4
        chama((0, -1.08 - t * 0.1, 1.2 - t * 0.4), 0.14, 0.05, fogo, incl=135)
    luz('Luz do fogo', 'POINT', (0, 1.55, 2.5), 700, (1.0, 0.45, 0.12), 0.3)

# ================= monta todos em fila =================
CHEFOES = [('rei', 'Rei das Sombras', rei, 0, 3.4), ('curupira', 'Curupira', curupira, 15, 1.5), ('saci', 'Saci', saci, -10, 1.5), ('iara', 'Iara', iara, 20, 1.6),
           ('boitata', 'Boitatá', boitata, 25, 1.6), ('lobisomem', 'Lobisomem', lobisomem, -15, 2.6), ('mula', 'Mula sem Cabeça', mula, -65, 2.6)]
lista = [c for c in CHEFOES if MOSTRAR in ('todos', c[0])] or CHEFOES
ESP = 4.2
for k, (cid, nome, faz, giro, alt) in enumerate(lista):
    x = (k - (len(lista) - 1) / 2) * ESP
    monta(nome, x, giro, faz)

# volta para a coleção principal e cria chão, luzes e câmera
bpy.context.view_layer.active_layer_collection = bpy.context.view_layer.layer_collection
lar = max(8.0, len(lista) * ESP + 4)
chao = mat_simples('Chão escuro', (0.02, 0.015, 0.013), 0.85)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); ch = bpy.context.object; ch.name = 'Chão'; ch.scale = (lar, 14, 1); ch.data.materials.append(chao)
lua = luz('Luar', 'SUN', (0, 0, 10), 1.0, (0.55, 0.65, 1.0)); lua.rotation_euler = (math.radians(55), 0, math.radians(-30))
luz('Luz da frente', 'AREA', (0, -6, 5), 70 * len(lista), (0.8, 0.85, 1.0), lar / 2)
cam_d = bpy.data.cameras.new('Camera'); cam_d.lens = 35
cam = bpy.data.objects.new('Camera', cam_d); cena.collection.objects.link(cam)
dist = 6.0 if len(lista) == 1 else 5.0 + len(lista) * ESP * 0.95
ALT = lista[0][4] if len(lista) == 1 else 2.0
if len(lista) == 1:
    dist = ALT * 1.9 + 1.2
cam.location = (0, -dist, ALT * 0.75 if len(lista) == 1 else 1.6 + len(lista) * 0.5)
alvo = bpy.data.objects.new('Alvo da câmera', None); cena.collection.objects.link(alvo); alvo.location = (0, 0, ALT * 0.48 if len(lista) == 1 else 1.1)
tr = cam.constraints.new('TRACK_TO'); tr.target = alvo; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
cena.camera = cam

w = cena.world or bpy.data.worlds.new('Mundo'); cena.world = w
try:
    w.use_nodes = True
except Exception:
    pass
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.008, 0.01, 0.025, 1); bg.inputs['Strength'].default_value = 1.0
for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        cena.render.engine = eng; break
    except Exception:
        pass
try:
    cena.view_settings.view_transform = 'AgX'
except Exception:
    pass
cena.render.resolution_x, cena.render.resolution_y = 1920, 1080
print('Chefões do Lume prontos! Aperte F12 para renderizar.')
