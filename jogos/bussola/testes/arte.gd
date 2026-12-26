extends SceneTree
# O próprio braço orbital da vila, distância e inclinação de fábrica.
func _initialize():
    iniciar.call_deferred()

func iniciar():
    seed(1984)
    root.size=Vector2i(1920,1080)
    var pasta:String=OS.get_cmdline_user_args()[0]+"/"
    DirAccess.make_dir_recursive_absolute(pasta)
    var porto:Node3D=load("res://mundo/porto.tscn").instantiate()
    root.add_child(porto)
    var hora:=preload("res://ceu/hora.gd").new()
    var v:Node3D=porto.vila
    for j in 22: await physics_frame
    for b in [v.menino,v.mico]:
        b.set_physics_process(false)
        b.position=Vector3(-1.3,1.624,4.24) if b==v.menino else Vector3(-.52,1.624,4.4)
        b.corpo.rotation.y=PI-.16 if b==v.menino else PI-.12
        b.estado=0
        b.angulo_frente=b.corpo.rotation.y
        b.velocidade_plana=0.
        b.reset_physics_interpolation()
        # A mesma pose e nenhum piscar sobre a foto, inclusive na versão antiga.
        for no in b.get_children():
            if no is not Node3D: no.set_process(false)
        var clipe:AnimationPlayer=b.corpo.find_children("*","AnimationPlayer",true,false)[0]
        # Pausa também os movimentos espontâneos dos modificadores para
        # que as duas versões compartilhem o mesmo instante de "parado".
        for mod in b.corpo.esqueleto.get_children():
            if mod is SkeletonModifier3D: mod.active=false
        clipe.play("parado",0.)
        clipe.seek(.38,true)
        clipe.pause()
        b.corpo.set_process(false)
        b.corpo.material.set_shader_parameter("piscar",0.)
        for filho in b.corpo.get_children():
            if filho is not Node3D: filho.set_process(false)
    var orb=v.camera
    orb._guinada=0.
    orb.teletransportar()
    var cam:Camera3D=orb.camera
    cam.current=true
    for h in 3:
        hora.hora(porto,float(h))
        for j in 30: await physics_frame
        await RenderingServer.frame_post_draw
        print(h," ",cam.global_position," FOV ",cam.fov," base ",orb.distancia_base," rostos ",cam.unproject_position(v.menino.global_position+Vector3.UP*1.07)," e ",cam.unproject_position(v.mico.global_position+Vector3.UP*.51))
        if root.get_texture().get_image().save_png(pasta+"jogo"+str(h)+".png")!=OK:
            quit(1)
            return
    hora.hora(porto,0.)
    hora.free()
    quit()
