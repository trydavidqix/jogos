extends Node3D

func _caixa(p:Vector3,s:Vector3) -> void:
	var f := CollisionShape3D.new()
	var b := BoxShape3D.new()
	b.size=s
	f.shape=b
	f.position=p
	paredes.add_child(f)

var paredes := StaticBody3D.new()

func _ready() -> void:
	add_child(paredes)
	preload("sotao.gd").new().montar(self)
	_caixa(Vector3(0,-.12,0),Vector3(8.8,.24,9))
	for i in [-1,1]:
		_caixa(Vector3(i*4.3,1.7,0),Vector3(.2,3.4,9))
		_caixa(Vector3(0,1.9,i*4.44),Vector3(8.8,3.8,.16))
		_caixa(Vector3(i*2.6,1,-4),Vector3(3.6,2,.4))
	_caixa(Vector3(2.84,.46,2.4),Vector3(1.7,.92,3.4))
	_caixa(Vector3(-2.74,.5,2.4),Vector3(1.83,1,3.5))
	_caixa(Vector3(1.339,.36,3.331),Vector3(1.09,.72,.83))
	_caixa(Vector3(-1.57,.29,1.76),Vector3(.47,.58,.47))
	_caixa(Vector3(1.75,.22,-.033),Vector3(.54,.44,.54))
	for i in [-1,1]:
		_caixa(Vector3(2.23*i,3.36,0),Vector3(5.58,.22,9))
		paredes.get_child(-1).rotation.z=-i*.636
