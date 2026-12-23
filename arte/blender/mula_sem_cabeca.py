# Mula sem Cabeça - Lume (Thunderhill Games)
# Como usar: Blender > aba Scripting > New > cole este código > Run Script (botão de play)
# Depois aperte F12 para renderizar uma foto, ou Z > Rendered para ver ao vivo.
import bpy, math, random

random.seed(7)

# ---------- limpa a cena ----------
if bpy.context.object and bpy.context.object.mode != 'OBJECT':
    bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.curves):
    for b in list(blk):
        if b.users == 0:
            blk.remove(b)

col = bpy.data.collections.new('Mula sem Cabeca')
bpy.context.scene.collection.children.link(col)

def put(obj):
    col.objects.link(obj)
    return obj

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

# ---------- materiais ----------
def mat_pele():
    """Pele preta com rachaduras de lava brilhando por dentro."""
    m = bpy.data.materials.new('Pele de sombra')
    m.use_nodes = True
    nt = m.node_tree; L = nt.links; b = principled(nt)
    setin(b, (0.012, 0.009, 0.008, 1), 'Base Color')
    setin(b, 0.55, 'Roughness')
    setin(b, 0.35, 'Specular IOR Level', 'Specular')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    # rachaduras: Voronoi (distância até a borda)
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.feature = 'DISTANCE_TO_EDGE'
    setin(vo, 3.2, 'Scale')
    setin(vo, 1.0, 'Randomness')
    ns = nt.nodes.new('ShaderNodeTexNoise')
    setin(ns, 3.0, 'Scale'); setin(ns, 8.0, 'Detail')
    mix = nt.nodes.new('ShaderNodeVectorMath'); mix.operation = 'ADD'
    sc = nt.nodes.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'
    setin(sc, 0.15, 'Scale')
    L.new(ns.outputs['Color'], sc.inputs[0])
    L.new(tc.outputs['Object'], mix.inputs[0])
    L.new(sc.outputs[0], mix.inputs[1])
    L.new(mix.outputs[0], vo.inputs['Vector'])
    rp = nt.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].position = 0.0
    rp.color_ramp.elements[0].color = (1, 1, 1, 1)
    rp.color_ramp.elements[1].position = 0.018
    rp.color_ramp.elements[1].color = (0, 0, 0, 1)
    L.new(vo.outputs['Distance'], rp.inputs['Fac'])
    # cor da lava: laranja no meio, amarelo nas partes mais quentes
    lv = nt.nodes.new('ShaderNodeValToRGB')
    lv.color_ramp.elements[0].color = (1.0, 0.12, 0.01, 1)
    lv.color_ramp.elements[1].color = (1.0, 0.45, 0.06, 1)
    L.new(ns.outputs['Fac'], lv.inputs['Fac'])
    # só parte das rachaduras brilha (as outras ficam apagadas, como lava esfriando)
    mk = nt.nodes.new('ShaderNodeTexNoise'); setin(mk, 1.6, 'Scale'); setin(mk, 2.0, 'Detail')
    mr = nt.nodes.new('ShaderNodeValToRGB')
    mr.color_ramp.elements[0].position = 0.5; mr.color_ramp.elements[0].color = (0, 0, 0, 1)
    mr.color_ramp.elements[1].position = 0.66; mr.color_ramp.elements[1].color = (1, 1, 1, 1)
    L.new(tc.outputs['Object'], mk.inputs['Vector'])
    L.new(mk.outputs['Fac'], mr.inputs['Fac'])
    m1 = nt.nodes.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'
    L.new(rp.outputs['Color'], m1.inputs[0]); L.new(mr.outputs['Color'], m1.inputs[1])
    em = nt.nodes.new('ShaderNodeMath'); em.operation = 'MULTIPLY'
    em.inputs[1].default_value = 3.0
    L.new(m1.outputs[0], em.inputs[0])
    ec = inp(b, 'Emission Color', 'Emission')
    L.new(lv.outputs['Color'], ec)
    es = inp(b, 'Emission Strength')
    if es is not None:
        L.new(em.outputs[0], es)
    # relevo da pele (músculos e pelos curtos)
    bp = nt.nodes.new('ShaderNodeBump'); setin(bp, 0.25, 'Strength')
    n2 = nt.nodes.new('ShaderNodeTexNoise'); setin(n2, 60.0, 'Scale'); setin(n2, 6.0, 'Detail')
    L.new(n2.outputs['Fac'], bp.inputs['Height'])
    L.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def mat_simples(nome, cor, rough=0.5, metal=0.0, emis=None, forca=0.0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = principled(m.node_tree)
    setin(b, (*cor, 1), 'Base Color'); setin(b, rough, 'Roughness'); setin(b, metal, 'Metallic')
    if emis:
        setin(b, (*emis, 1), 'Emission Color', 'Emission'); setin(b, forca, 'Emission Strength')
    return m

def mat_fogo():
    """Fogo: brilha forte, amarelo no meio e vermelho nas bordas, meio transparente."""
    m = bpy.data.materials.new('Fogo')
    m.use_nodes = True
    nt = m.node_tree; L = nt.links
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    emi = nt.nodes.new('ShaderNodeEmission')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader')
    lw = nt.nodes.new('ShaderNodeLayerWeight'); setin(lw, 0.35, 'Blend')
    rp = nt.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].color = (1.0, 0.42, 0.05, 1)
    rp.color_ramp.elements[1].color = (0.9, 0.06, 0.0, 1)
    L.new(lw.outputs['Facing'], rp.inputs['Fac'])
    L.new(rp.outputs['Color'], emi.inputs['Color'])
    emi.inputs['Strength'].default_value = 2.6
    L.new(lw.outputs['Facing'], mx.inputs['Fac'])
    L.new(emi.outputs[0], mx.inputs[1])
    L.new(tr.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], out.inputs['Surface'])
    for attr, val in (('blend_method', 'BLEND'), ('surface_render_method', 'BLENDED')):
        try:
            setattr(m, attr, val)
        except Exception:
            pass
    return m

PELE = mat_pele()
CASCO = mat_simples('Casco', (0.02, 0.018, 0.016), 0.35)
FERRO = mat_simples('Ferradura de prata', (0.85, 0.85, 0.9), 0.18, 1.0, (1.0, 0.35, 0.05), 0.6)
COURO = mat_simples('Sela de couro', (0.09, 0.035, 0.015), 0.55)
CORRENTE = mat_simples('Corrente', (0.35, 0.33, 0.32), 0.3, 1.0)
BRASA = mat_simples('Pescoço em brasa', (1.0, 0.3, 0.05), 0.4, 0.0, (1.0, 0.35, 0.03), 25.0)
FOGO = mat_fogo()
CHAO = mat_simples('Terra do cerrado', (0.32, 0.12, 0.05), 0.95)

# ---------- corpo: esqueleto de pontos com Skin + Subdivision ----------
# (x = lado, y = frente, z = altura), em metros
pts, arestas, raio = [], [], []
def p(x, y, z, r):
    pts.append((x, y, z)); raio.append(r); return len(pts) - 1
def liga(*ids):
    for a, b in zip(ids, ids[1:]):
        arestas.append((a, b))

cauda_ponta = p(0, -1.2, 0.72, (0.035, 0.035))
cauda_meio = p(0, -1.12, 1.0, (0.06, 0.06))
cauda = p(0, -1.0, 1.32, (0.1, 0.1))
garupa = p(0, -0.72, 1.4, (0.42, 0.44))
lombo = p(0, -0.3, 1.36, (0.45, 0.5))
barriga = p(0, 0.15, 1.34, (0.46, 0.52))
cernelha = p(0, 0.55, 1.42, (0.42, 0.48))
peito = p(0, 0.8, 1.3, (0.36, 0.42))
pesc1 = p(0, 1.0, 1.62, (0.3, 0.34))
pesc2 = p(0, 1.22, 1.84, (0.24, 0.27))
pesc3 = p(0, 1.36, 1.96, (0.2, 0.21))
liga(cauda_ponta, cauda_meio, cauda, garupa, lombo, barriga, cernelha, peito)
liga(cernelha, pesc1, pesc2, pesc3)

cascos = []
for s in (-1, 1):
    x = 0.22 * s
    # pata da frente
    ombro = p(x, 0.7, 1.12, (0.2, 0.25))
    cotov = p(x, 0.68, 0.82, (0.12, 0.13))
    joelho = p(x, 0.66, 0.48, (0.08, 0.085))
    boleto = p(x, 0.69, 0.17, (0.065, 0.07))
    quart = p(x, 0.71, 0.08, (0.05, 0.05))
    liga(peito, ombro, cotov, joelho, boleto, quart)
    cascos.append((x, 0.72, 0.0))
    # pata de trás
    anca = p(x, -0.68, 1.15, (0.24, 0.3))
    soldra = p(x, -0.55, 0.84, (0.15, 0.17))
    jarrete = p(x, -0.8, 0.5, (0.08, 0.09))
    boleto2 = p(x, -0.74, 0.17, (0.065, 0.07))
    quart2 = p(x, -0.7, 0.08, (0.055, 0.055))
    liga(garupa, anca, soldra, jarrete, boleto2, quart2)
    cascos.append((x, -0.69, 0.0))

me = bpy.data.meshes.new('Mula')
me.from_pydata(pts, arestas, [])
me.update()
corpo = put(bpy.data.objects.new('Mula - corpo', me))
corpo.modifiers.new('Skin', 'SKIN')
for i, sv in enumerate(me.skin_vertices[0].data):
    sv.radius = raio[i]
me.skin_vertices[0].data[barriga].use_root = True
sub = corpo.modifiers.new('Suave', 'SUBSURF'); sub.levels = 2; sub.render_levels = 3
lis = corpo.modifiers.new('Arredonda', 'SMOOTH'); lis.factor = 0.6; lis.iterations = 6
me.materials.append(PELE)
for poly in me.polygons:
    poly.use_smooth = True
bpy.context.view_layer.objects.active = corpo
try:
    bpy.ops.object.shade_smooth()
except Exception:
    pass

# ---------- cascos e ferraduras ----------
def cil(nome, loc, r1, r2, h, mat, rot=(0, 0, 0), v=24):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r1, radius2=r2, depth=h, location=loc, rotation=rot)
    o = bpy.context.object; o.name = nome; o.data.materials.append(mat)
    bpy.ops.object.shade_smooth(); return o

for (x, y, z) in cascos:
    cil('Casco', (x, y, 0.06), 0.085, 0.065, 0.12, CASCO)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.075, minor_radius=0.014, location=(x, y, 0.012))
    f = bpy.context.object; f.name = 'Ferradura'; f.scale = (1, 1.15, 0.6); f.data.materials.append(FERRO)
    # corta a parte de trás da ferradura (fica em forma de U)
    bf = f.modifiers.new('Abre', 'BOOLEAN')
    bpy.ops.mesh.primitive_cube_add(size=0.12, location=(x, y - 0.09, 0.012)); cut = bpy.context.object; cut.name = 'corte'; cut.hide_render = True; cut.display_type = 'WIRE'; cut.hide_viewport = True
    bf.object = cut; bf.operation = 'DIFFERENCE'

# ---------- toco do pescoço em brasa ----------
toco = cil('Pescoço em brasa', (0, 1.42, 2.0), 0.16, 0.14, 0.05, BRASA, rot=(math.radians(-40), 0, 0))

# ---------- sela, cilha e correntes ----------
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.38, location=(0, 0.2, 1.66), segments=32, ring_count=16)
sela = bpy.context.object; sela.name = 'Sela'; sela.scale = (1.05, 1.0, 0.28); sela.data.materials.append(COURO); bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_torus_add(major_radius=0.46, minor_radius=0.035, location=(0, 0.3, 1.35), rotation=(0, math.radians(90), 0))
cilha = bpy.context.object; cilha.name = 'Cilha'; cilha.scale = (1.05, 1, 1.0); cilha.data.materials.append(COURO)
for s in (-1, 1):
    for k in range(9):
        z = 1.55 - k * 0.075
        bpy.ops.mesh.primitive_torus_add(major_radius=0.028, minor_radius=0.008, location=(0.47 * s, 0.2 + math.sin(k * 0.7) * 0.02, z),
                                         rotation=(math.radians(90), 0, math.radians(90 if k % 2 else 0)))
        e = bpy.context.object; e.name = 'Elo'; e.scale = (1, 1.5, 1); e.data.materials.append(CORRENTE)

# ---------- fogo saindo do pescoço, crina e rabo de fogo ----------
def chama(loc, alt, larg, incl=0.0, nome='Chama'):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=loc, segments=24, ring_count=12)
    c = bpy.context.object; c.name = nome; c.scale = (larg, larg, alt)
    c.rotation_euler = (math.radians(-25 + incl), 0, math.radians(random.uniform(-15, 15)))
    c.data.materials.append(FOGO)
    # deixa a ponta fina e torta, como fogo de verdade
    for v in c.data.vertices:
        t = (v.co.z + 1) / 2
        k = max(0.0, 1 - t) ** 0.8 + 0.05
        v.co.x *= k; v.co.y *= k
        v.co.x += math.sin(t * 5 + loc[0] * 10) * 0.25 * t
    d = c.modifiers.new('Tremido', 'DISPLACE')
    tx = bpy.data.textures.new('ruido_fogo', 'CLOUDS'); tx.noise_scale = 0.4
    d.texture = tx; d.strength = 0.12
    bpy.ops.object.shade_smooth()
    return c

base = (0, 1.45, 2.03)
chama((0, 1.5, 2.35), 0.42, 0.15, 0, 'Fogo do pescoço')
for k in range(6):
    a = k / 6 * math.tau
    chama((base[0] + math.cos(a) * 0.07, base[1] + math.sin(a) * 0.07 + 0.03, base[2] + 0.22 + random.uniform(0, 0.1)),
          random.uniform(0.22, 0.34), random.uniform(0.06, 0.09), random.uniform(-15, 15))
for k in range(7):
    t = k / 6
    chama((0, 1.3 - t * 0.6, 2.05 - t * 0.35 + 0.12), 0.16 - t * 0.04, 0.045, -20, 'Crina de fogo')
for k in range(5):
    t = k / 4
    chama((0, -1.08 - t * 0.1, 1.2 - t * 0.4), 0.14, 0.05, 160, 'Rabo de fogo')

# ---------- luzes, chão e câmera ----------
def luz(nome, tipo, loc, energia, cor, raio=0.1):
    ld = bpy.data.lights.new(nome, tipo); ld.energy = energia; ld.color = cor
    try:
        ld.shadow_soft_size = raio
    except Exception:
        pass
    o = put(bpy.data.objects.new(nome, ld)); o.location = loc; return o

luz('Luz do fogo', 'POINT', (0, 1.55, 2.5), 700, (1.0, 0.45, 0.12), 0.3)
lua = luz('Luar', 'SUN', (0, 0, 10), 1.2, (0.55, 0.65, 1.0))
lua.rotation_euler = (math.radians(50), 0, math.radians(-35))
luz('Contraluz', 'AREA', (-2.5, -2.5, 3), 250, (0.4, 0.5, 1.0), 2)

bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
chao = bpy.context.object; chao.name = 'Chão'; chao.data.materials.append(CHAO)

cam_d = bpy.data.cameras.new('Camera'); cam_d.lens = 38
cam = put(bpy.data.objects.new('Camera', cam_d))
cam.location = (5.2, 2.6, 1.7)
tg = put(bpy.data.objects.new('alvo', None)); tg.location = (0, 0.2, 1.3)
tr = cam.constraints.new('TRACK_TO'); tr.target = tg; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
sc = bpy.context.scene; sc.camera = cam

# noite escura no fundo
w = sc.world or bpy.data.worlds.new('Mundo'); sc.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.008, 0.01, 0.025, 1); bg.inputs['Strength'].default_value = 1.0

# motor de render: Eevee (rápido); funciona em várias versões do Blender
for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        sc.render.engine = eng; break
    except Exception:
        pass
try:
    sc.view_settings.view_transform = 'AgX'
except Exception:
    sc.view_settings.view_transform = 'Filmic'
sc.render.resolution_x, sc.render.resolution_y = 1600, 1000
try:
    sc.eevee.use_bloom = True
except Exception:
    pass

# junta tudo que foi criado com bpy.ops na coleção da mula
for o in list(bpy.context.scene.collection.objects):
    if o.name not in col.objects:
        col.objects.link(o)
        bpy.context.scene.collection.objects.unlink(o)

print('Mula sem Cabeça pronta! Aperte F12 para renderizar.')
