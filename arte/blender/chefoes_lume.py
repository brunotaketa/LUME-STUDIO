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
def skin(nome, nos, arestas, mat, raiz=0, nivel=2, alisa=0.6):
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
        l = o.modifiers.new('Arredonda', 'SMOOTH'); l.factor = alisa; l.iterations = 6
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

def humano(g, alt, larg=1.0, barriga=1.0, pe_tras=False, uma_perna=False, curvado=0.0, bracos=1.0):
    """Esqueleto de gente (de pé, olhando para +Y). Devolve pontos úteis."""
    a = alt
    quadril = g.p(0, -curvado * 0.3 * a, 0.52 * a, 0.12 * a * larg, 0.1 * a * barriga)
    cint = g.p(0, curvado * 0.05 * a, 0.62 * a, 0.11 * a * larg, 0.1 * a * barriga)
    peito = g.p(0, curvado * 0.25 * a, 0.74 * a, 0.14 * a * larg, 0.1 * a)
    pesc = g.p(0, curvado * 0.4 * a, 0.84 * a, 0.045 * a)
    cab = g.p(0, curvado * 0.45 * a, 0.92 * a, 0.08 * a, 0.085 * a)
    g.liga(quadril, cint, peito, pesc, cab)
    pts = {'quadril': quadril, 'peito': peito, 'cab': g.nos[cab][:3], 'maos': [], 'pes': []}
    for s in (-1, 1):
        omb = g.p(s * 0.2 * a * larg, curvado * 0.3 * a, 0.8 * a, 0.055 * a)
        cot = g.p(s * 0.27 * a * larg, curvado * 0.3 * a + 0.02 * a, 0.64 * a * bracos + (1 - bracos) * 0.8 * a, 0.04 * a)
        pul = g.p(s * 0.3 * a * larg, curvado * 0.35 * a + 0.06 * a, (0.5 * a) * bracos + (1 - bracos) * 0.7 * a, 0.032 * a)
        mao = g.p(s * 0.31 * a * larg, curvado * 0.37 * a + 0.08 * a, (0.44 * a) * bracos + (1 - bracos) * 0.66 * a, 0.04 * a, 0.025 * a)
        g.liga(peito, omb, cot, pul, mao); pts['maos'].append(g.nos[mao][:3])
        if uma_perna and s == 1:
            continue
        x = 0.0 if uma_perna else s * 0.085 * a * larg
        anc = g.p(x, 0, 0.48 * a, 0.075 * a)
        joe = g.p(x, 0.02 * a, 0.27 * a, 0.05 * a)
        tor = g.p(x, 0, 0.05 * a, 0.035 * a)
        dir_pe = -1 if pe_tras else 1
        dedo = g.p(x, dir_pe * 0.1 * a, 0.02 * a, 0.035 * a, 0.02 * a)
        g.liga(quadril, anc, joe, tor, dedo); pts['pes'].append((g.nos[dedo][:3], dir_pe))
    return pts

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
    g = Grafo(); pts = humano(g, 3.0, larg=1.35, barriga=1.2, curvado=0.25, bracos=0.75)
    skin('Rei das Sombras', g.nos, g.ar, pele)
    hx, hy, hz = pts['cab']
    bola('Cabeça', (hx, hy, hz), 0.22, pele, esc=(1.0, 0.95, 1.05))
    olho = mat_olho('Rei - olhos', (1.0, 0.15, 0.35), 18)
    olhos(hx, hy + 0.2, hz + 0.02, 0.055, olho, 0.11)
    boca = mat_olho('Rei - boca', (1.0, 0.2, 0.3), 6)
    bola('Boca', (hx, hy + 0.22, hz - 0.12), 0.1, boca, esc=(1.2, 0.4, 0.35))
    osso = mat_simples('Rei - chifres', (0.06, 0.05, 0.05), 0.4)
    for s in (-1, 1):
        garra('Chifre', (hx + s * 0.13, hy, hz + 0.12), (hx + s * 0.42, hy - 0.1, hz + 0.6), 0.06, osso)
        for (mx, my, mz) in pts['maos'][(s + 1) // 2:(s + 1) // 2 + 1]:
            for k in range(4):
                garra('Garra', (mx + (k - 1.5) * 0.04, my + 0.03, mz - 0.03), (mx + (k - 1.5) * 0.06, my + 0.2, mz - 0.25), 0.02, osso)
    cris = mat_simples('Rei - coroa de cristal', (0.6, 0.05, 0.3), 0.05, 0.0, (1.0, 0.1, 0.45), 6.0, alfa=0.85)
    for k in range(9):
        a = k / 9 * TAU; h = 0.25 + (k % 3 == 0) * 0.15
        c = cone('Cristal da coroa', (hx + math.cos(a) * 0.17, hy + math.sin(a) * 0.17, hz + 0.18 + h / 2), 0.045, 0.0, h, cris, v=6)
        c.rotation_euler = (math.cos(a) * 0.3, -math.sin(a) * 0.3, 0)
    fum = mat_simples('Rei - fumaça', (0.02, 0.0, 0.03), 1.0, alfa=0.35)
    for k in range(10):
        a = k / 10 * TAU
        bola('Fumaça', (math.cos(a) * 0.55, math.sin(a) * 0.55, 0.15), 0.32, fum, esc=(1.3, 1.3, 0.5), seg=12)
    luz('Luz da coroa', 'POINT', (hx, hy, hz + 0.6), 150, (1.0, 0.2, 0.5), 0.2)

# ================= 2. Curupira =================
def curupira():
    pele = mat_sombra('Curupira - pele', (0.03, 0.012, 0.006), (1.0, 0.35, 0.05), escala=4.5, quanto=0.35, forca=2.5)
    g = Grafo(); pts = humano(g, 1.35, larg=0.9, barriga=0.9, pe_tras=True)
    skin('Curupira', g.nos, g.ar, pele)
    hx, hy, hz = pts['cab']
    bola('Cabeça', (hx, hy, hz), 0.105, pele, esc=(0.92, 1.0, 1.05))
    olho = mat_olho('Curupira - olhos', (1.0, 0.6, 0.1), 12)
    olhos(hx, hy + 0.1, hz + 0.01, 0.022, olho, 0.045)
    dente = mat_simples('Curupira - dentes', (0.95, 0.92, 0.85), 0.3)
    for s in (-1, 1):
        cone('Dentinho', (hx + s * 0.025, hy + 0.11, hz - 0.055), 0.008, 0.0, 0.03, dente, rot=(math.pi, 0, 0), v=6)
        cone('Orelha pontuda', (hx + s * 0.11, hy - 0.01, hz + 0.03), 0.025, 0.0, 0.12, pele, rot=(0, s * 1.2, 0), v=8)
    # pés virados para trás: dedos marcados
    for (px, py, pz), d in pts['pes']:
        for k in range(4):
            bola('Dedo', (px + (k - 1.5) * 0.022, py + d * 0.04, pz), 0.015, pele, esc=(1, 1.6, 0.8), seg=10)
    # saia de folhas
    folha = mat_simples('Folhas', (0.05, 0.25, 0.03), 0.6)
    for k in range(16):
        a = k / 16 * TAU
        bpy.ops.mesh.primitive_plane_add(size=1, location=(math.cos(a) * 0.15, math.sin(a) * 0.15, 0.62))
        f = bpy.context.object; f.name = 'Folha'; f.scale = (0.07, 0.16, 1)
        f.rotation_euler = (math.radians(75), 0, a + math.pi / 2); f.data.materials.append(folha)
    # colar de sementes
    sem = mat_simples('Sementes', (0.5, 0.08, 0.03), 0.3)
    for k in range(12):
        a = k / 12 * TAU
        bola('Semente', (math.cos(a) * 0.12, math.sin(a) * 0.09 + 0.02, 1.08 - abs(math.sin(a)) * 0.02), 0.016, sem, seg=10)
    # cabelo de fogo
    fogo = mat_fogo('Curupira - cabelo de fogo', (1.0, 0.28, 0.02), (0.8, 0.03, 0.0), 2.0)
    for k in range(11):
        a = k / 11 * TAU
        chama((hx + math.cos(a) * 0.07, hy + math.sin(a) * 0.07 - 0.03, hz + 0.1), random.uniform(0.12, 0.2), 0.04, fogo, incl=-math.sin(a) * 25 - 10, giro=-math.degrees(a) * 0.1)
    luz('Luz do cabelo', 'POINT', (hx, hy, hz + 0.3), 60, (1.0, 0.45, 0.1), 0.15)

# ================= 3. Saci-Pererê =================
def saci():
    pele = mat_sombra('Saci - pele', (0.02, 0.01, 0.008), (1.0, 0.15, 0.08), escala=4.5, quanto=0.35, forca=2.5)
    g = Grafo(); pts = humano(g, 1.25, larg=0.85, barriga=0.85, uma_perna=True)
    skin('Saci', g.nos, g.ar, pele)
    hx, hy, hz = pts['cab']
    bola('Cabeça', (hx, hy, hz), 0.1, pele, esc=(0.95, 1.0, 1.05))
    olho = mat_olho('Saci - olhos', (1.0, 0.9, 0.4), 10)
    olhos(hx, hy + 0.095, hz + 0.01, 0.02, olho, 0.04)
    dente = mat_simples('Saci - sorriso', (0.95, 0.95, 0.9), 0.3, 0, (1, 1, 1), 0.3)
    bola('Sorriso', (hx, hy + 0.09, hz - 0.045), 0.045, dente, esc=(1.2, 0.3, 0.3), seg=12)
    # gorro vermelho dobrado
    gorro = mat_simples('Gorro vermelho', (0.55, 0.01, 0.01), 0.65, 0, (1.0, 0.05, 0.02), 0.6)
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.1, radius2=0.0, depth=0.34, location=(hx, hy - 0.02, hz + 0.2))
    gc = bpy.context.object; gc.name = 'Gorro'; gc.data.materials.append(gorro)
    bd = gc.modifiers.new('Dobra', 'SIMPLE_DEFORM'); bd.deform_method = 'BEND'; bd.angle = math.radians(-110); bd.deform_axis = 'X'
    suave(gc)
    toro('Barra do gorro', (hx, hy - 0.02, hz + 0.05), 0.095, 0.015, gorro)
    # cachimbo com fumaça
    mad = mat_simples('Cachimbo', (0.15, 0.06, 0.02), 0.5)
    garra('Cabo do cachimbo', (hx + 0.03, hy + 0.1, hz - 0.05), (hx + 0.12, hy + 0.2, hz - 0.08), 0.008, mad)
    cone('Fornilho', (hx + 0.13, hy + 0.21, hz - 0.05), 0.022, 0.028, 0.06, mad)
    brasa = mat_olho('Brasa do cachimbo', (1.0, 0.3, 0.05), 15)
    bola('Brasa', (hx + 0.13, hy + 0.21, hz - 0.02), 0.018, brasa, seg=10)
    fum = mat_simples('Fumaça do cachimbo', (0.6, 0.6, 0.6), 1.0, alfa=0.3)
    for k in range(6):
        bola('Fumacinha', (hx + 0.13 + math.sin(k) * 0.04, hy + 0.21, hz + 0.05 + k * 0.07), 0.03 + k * 0.01, fum, seg=10)
    # redemoinho em volta da perna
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
    g = Grafo()
    quadril = g.p(0, 0, 0.82, 0.13, 0.1); cint = g.p(0, 0.02, 0.95, 0.11, 0.085); peito = g.p(0, 0.03, 1.1, 0.14, 0.1)
    pesc = g.p(0, 0.04, 1.24, 0.045); cab = g.p(0, 0.06, 1.34, 0.09, 0.1)
    g.liga(quadril, cint, peito, pesc, cab)
    for s in (-1, 1):
        omb = g.p(s * 0.18, 0.03, 1.17, 0.05); cot = g.p(s * 0.3, 0.12, 1.02, 0.035); mao = g.p(s * 0.32, 0.3, 0.9, 0.03, 0.02)
        g.liga(peito, omb, cot, mao)
    skin('Iara (corpo)', g.nos, g.ar, pele)
    bola('Cabeça', (0, 0.06, 1.35), 0.1, pele, esc=(0.9, 1.0, 1.1))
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
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.028, depth=0.6, location=(math.sin(a) * 0.09, -0.07 - abs(math.cos(a)) * 0.03, 1.08))
        h = bpy.context.object; h.name = 'Mecha'; h.data.materials.append(cab_m)
        h.rotation_euler = (math.radians(14 + random.uniform(0, 8)), math.sin(a) * 0.3, 0); h.scale = (1, 0.6, 1)
        bd = h.modifiers.new('Onda', 'SIMPLE_DEFORM'); bd.deform_method = 'BEND'; bd.angle = math.radians(random.uniform(-40, 40)); bd.deform_axis = 'Y'
        suave(h)
    olho = mat_olho('Iara - olhos', (0.4, 1.0, 0.9), 12)
    olhos(0, 0.155, 1.36, 0.016, olho, 0.035)
    # colar de conchas e água em volta
    concha = mat_simples('Conchas', (0.95, 0.85, 0.8), 0.2, 0.3)
    for k in range(9):
        a = math.pi * 0.15 + k / 8 * math.pi * 0.7
        bola('Concha', (math.cos(a) * 0.1, 0.04 + math.sin(a) * 0.08, 1.2), 0.014, concha, seg=10)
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
    for s in (-1, 1):
        bola('Olho de fogo', (hx + s * 0.2, hy + 0.48, hz + 0.18), 0.09, ol, seg=16)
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
    pele = mat_sombra('Lobisomem - pelo', (0.02, 0.018, 0.02), (0.45, 0.7, 1.0), escala=3.5, quanto=0.3, forca=2.0, relevo=180.0)
    g = Grafo(); pts = humano(g, 2.4, larg=1.15, barriga=1.0, curvado=0.35, bracos=0.85)
    # pernas de lobo: troca os pés por patas compridas (já vêm do esqueleto)
    corpo = skin('Lobisomem', g.nos, g.ar, pele)
    hx, hy, hz = pts['cab']
    bola('Cabeça', (hx, hy, hz), 0.16, pele, esc=(0.95, 1.05, 0.95))
    # focinho comprido
    f = Grafo(); a = f.p(hx, hy, hz, 0.14, 0.13); b = f.p(hx, hy + 0.22, hz - 0.04, 0.09, 0.08); c = f.p(hx, hy + 0.38, hz - 0.07, 0.05, 0.045); f.liga(a, b, c)
    skin('Focinho', f.nos, f.ar, pele)
    nariz = mat_simples('Nariz', (0.005, 0.005, 0.005), 0.15)
    bola('Nariz', (hx, hy + 0.43, hz - 0.06), 0.035, nariz, esc=(1.2, 0.8, 0.8))
    olho = mat_olho('Lobisomem - olhos', (1.0, 0.8, 0.15), 18)
    olhos(hx, hy + 0.14, hz + 0.06, 0.03, olho, 0.08)
    for s in (-1, 1):
        cone('Orelha', (hx + s * 0.1, hy - 0.04, hz + 0.18), 0.06, 0.0, 0.2, pele, rot=(-0.2, s * 0.25, 0), v=8)
    dente = mat_simples('Presas', (0.92, 0.88, 0.78), 0.3)
    for k in range(6):
        s = -1 if k < 3 else 1; j = k % 3
        cone('Dente', (hx + s * (0.03 + j * 0.015), hy + 0.36 - j * 0.07, hz - 0.11), 0.012, 0.0, 0.05, dente, rot=(math.pi, 0, 0), v=6)
    unha = mat_simples('Garras', (0.08, 0.07, 0.06), 0.35)
    for (mx, my, mz) in pts['maos']:
        for k in range(4):
            garra('Garra', (mx + (k - 1.5) * 0.03, my + 0.03, mz - 0.03), (mx + (k - 1.5) * 0.045, my + 0.16, mz - 0.2), 0.015, unha)
    # tufos de pelo (juba e cauda)
    for k in range(18):
        a = k / 18 * math.pi - math.pi / 2
        garra('Tufo da juba', (math.sin(a) * 0.18, hy - 0.25, hz - 0.15 - abs(math.cos(a)) * 0.05), (math.sin(a) * 0.32, hy - 0.42, hz - 0.3 + random.uniform(0, 0.15)), 0.05, pele)
    cauda = Grafo(); c1 = cauda.p(0, -0.35, 1.2, 0.09); c2 = cauda.p(0, -0.75, 1.05, 0.11); c3 = cauda.p(0, -1.05, 0.8, 0.05); cauda.liga(c1, c2, c3)
    skin('Cauda', cauda.nos, cauda.ar, pele)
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
