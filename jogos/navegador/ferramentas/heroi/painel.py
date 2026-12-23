"""Painel 'Heroi' no lado direito da vista 3D: um botao por movimento. blender mestre2.blend --python painel.py [-- foto.png]"""
import bpy, sys
ACOES = [("tudo", "Tudo seguido", "PLAY"), ("rosto", "Rosto: olhos, boca, dentes", "HIDE_OFF"), ("andar", "Andar", "FORWARD"), ("correr", "Correr", "FF"), ("saltar", "Pular", "TRIA_UP"), ("bracos", "Braços", "ARMATURE_DATA"), ("dedos", "Dedos", "VIEW_PAN"), ("pes", "Pés", "MOD_DYNAMICPAINT"), ("agachar", "Agachar com pés presos", "TRIA_DOWN"), ("festejar", "Festejar", "FUND"), ("parado", "Parado", "PAUSE")]
heroi = lambda: bpy.data.objects["Heroi"]


def vista(rosto=None):
    from mathutils import Vector, Quaternion
    arm = heroi(); ol = arm.data.bones["olhoE"].head_local
    for w in bpy.context.window_manager.windows:
        for ar in w.screen.areas:
            if ar.type != "VIEW_3D": continue
            sp = ar.spaces.active; r = sp.region_3d; r.view_perspective = "PERSP"; r.view_rotation = Quaternion((.7071, .7071, 0, 0)) if rosto else Quaternion((0, 0, 1), .45) @ Quaternion((.7071, .7071, 0, 0)); sp.lens = 60
            r.view_location = Vector((0, 0, ol.z * (.98 if rosto else .72))); r.view_distance = ol.z * (1.0 if rosto else 3.0)


class HEROI_OT_tocar(bpy.types.Operator):
    bl_idname = "heroi.tocar"; bl_label = "Tocar"; bl_description = "Mostra este movimento"; nome: bpy.props.StringProperty()
    def execute(self, c):
        ac = bpy.data.actions[self.nome]; ad = heroi().animation_data; ad.action = ac; ad.action_slot = ac.slots[0]; c.scene.frame_start, c.scene.frame_end = 1, int(ac.frame_end); c.scene.frame_set(1)
        if self.nome == "rosto": vista(True)
        if not c.screen.is_animation_playing: bpy.ops.screen.animation_play()
        return {"FINISHED"}


class HEROI_OT_posar(bpy.types.Operator):
    bl_idname = "heroi.posar"; bl_label = "Posar à mão"; bl_description = "Para tudo e deixa puxar mãos, pés e cara com o rato (tecla G)"
    def execute(self, c):
        if c.screen.is_animation_playing: bpy.ops.screen.animation_cancel(restore_frame=False)
        arm = heroi(); arm.animation_data.action = None
        for b in arm.pose.bones: b.matrix_basis.identity()
        for p in ("sorriso", "triste", "redonda", "sobe", "brava", "riso", "arregala"): arm[p] = 0.0
        arm["ik_bracos"] = arm["ik_pernas"] = 1.0; arm.update_tag(); return {"FINISHED"}


class HEROI_OT_ver(bpy.types.Operator):
    bl_idname = "heroi.ver"; bl_label = "Ver"; rosto: bpy.props.BoolProperty()
    def execute(self, c): vista(self.rosto); return {"FINISHED"}


class HEROI_PT_painel(bpy.types.Panel):
    bl_label = "Herói"; bl_space_type = "VIEW_3D"; bl_region_type = "UI"; bl_category = "Item"; bl_order = -10
    def draw(self, c):
        l = self.layout; arm = heroi(); r = l.row(align=True); r.scale_y = 1.3; r.operator("heroi.ver", text="Ver rosto").rosto = True; r.operator("heroi.ver", text="Ver corpo").rosto = False
        r = l.row(); r.scale_y = 1.3; r.operator("screen.animation_play", text="Pausa" if c.screen.is_animation_playing else "Tocar", icon="PAUSE" if c.screen.is_animation_playing else "PLAY")
        b = l.box(); b.label(text="Movimentos"); k = b.column(align=True); k.scale_y = 1.2
        for n, t, i in ACOES: k.operator("heroi.tocar", text=t, icon=i, depress=bool(arm.animation_data.action and arm.animation_data.action.name == n)).nome = n
        b = l.box(); b.label(text="Mostrar"); g = b.grid_flow(columns=2, align=True)
        for n in ("Rosto", "Corpo", "Dedos", "Molas", "Controles"): g.prop(arm.data.collections[n], "is_visible", text={"Molas": "Física"}.get(n, n), toggle=True)
        g.prop(bpy.data.collections["Pele"], "hide_viewport", text="Esconder pele", toggle=True)
        b = l.box(); b.operator("heroi.posar", icon="POSE_HLT"); k = b.column(align=True)
        for p, t in (("sorriso", "Sorriso"), ("riso", "Riso"), ("triste", "Triste"), ("brava", "Bravo"), ("sobe", "Sobrancelhas"), ("redonda", "Boca em O"), ("arregala", "Olhos arregalados")): k.prop(arm, f'["{p}"]', text=t, slider=True)


def pele():
    if "Pele" in bpy.data.collections: return
    p = bpy.data.collections.new("Pele"); bpy.context.scene.collection.children.link(p)
    for o in [o for o in bpy.context.scene.collection.objects if o.type == "MESH"]: bpy.context.scene.collection.objects.unlink(o); p.objects.link(o)


def arrumar():
    w = bpy.context.window_manager.windows[0]; pele(); arm = heroi()
    areas = sorted(w.screen.areas, key=lambda a: -a.width * a.height); v = next(a for a in areas if a.type == "VIEW_3D"); reg = next(r for r in v.regions if r.type == "WINDOW")
    with bpy.context.temp_override(window=w, area=v, region=reg):
        bpy.context.view_layer.objects.active = arm; arm.select_set(True)
        if arm.mode != "POSE": bpy.ops.object.mode_set(mode="POSE")
        bpy.ops.pose.select_all(action="DESELECT")
        if len(w.screen.areas) > 1: bpy.ops.screen.screen_full_area(use_hide_panels=False)
    bpy.app.timers.register(aspeto, first_interval=.6)


def aspeto():
    w = bpy.context.window_manager.windows[0]; v = next(a for a in w.screen.areas if a.type == "VIEW_3D"); sp = v.spaces.active; sh = sp.shading; sh.type = "SOLID"; sh.light = "STUDIO"; sh.color_type = "MATERIAL"; sh.show_xray = False; sh.show_cavity = True; sh.show_object_outline = False
    o = sp.overlay; o.show_floor = True; o.show_axis_x = o.show_axis_y = False; o.show_cursor = o.show_object_origins = o.show_relationship_lines = o.show_extras = False; o.show_text = False; sp.show_region_ui = True; sp.show_region_toolbar = False; sp.show_gizmo_object_translate = False
    vista(False); reg = next(r for r in v.regions if r.type == "WINDOW")
    with bpy.context.temp_override(window=w, area=v, region=reg, screen=w.screen):
        if not w.screen.is_animation_playing and not FOTO: bpy.ops.screen.animation_play()
    if FOTO: bpy.app.timers.register(foto, first_interval=1.0)


PASSOS = [("corpo", "tudo", 210), ("rosto", "rosto", 277), ("salto", "saltar", 28)]
def foto():
    w = bpy.context.window_manager.windows[0]; v = next(a for a in w.screen.areas if a.type == "VIEW_3D")
    if foto.i % 2 == 0:
        if foto.i // 2 >= len(PASSOS): bpy.ops.wm.quit_blender(); return
        n, ac, f = PASSOS[foto.i // 2]; ad = heroi().animation_data; ad.action = bpy.data.actions[ac]; ad.action_slot = ad.action.slots[0]; bpy.context.scene.frame_set(f); vista(n == "rosto")
    else:
        with bpy.context.temp_override(window=w, screen=w.screen, area=v): bpy.ops.screen.screenshot(filepath=f"{FOTO}_{PASSOS[foto.i // 2][0]}.png")
    foto.i += 1; return .8
foto.i = 0
FOTO = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else None
for c in (HEROI_OT_tocar, HEROI_OT_posar, HEROI_OT_ver, HEROI_PT_painel): bpy.utils.register_class(c)
bpy.app.timers.register(arrumar, first_interval=.8)
