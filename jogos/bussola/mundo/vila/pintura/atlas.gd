extends RefCounted
## Atlas de pintura. No PC fica carregado como antes. No celular o perfil leve
## solta o recurso quando nenhuma cena visível o usa.

const CAMINHO := "res://mundo/vila/pintura/tintas.res"
static var _tex: Texture2DArray


static func obter() -> Texture2DArray:
	if _tex == null:
		_tex = load(CAMINHO) as Texture2DArray
	return _tex


static func largar() -> void:
	_tex = null


static func carregado() -> bool:
	return _tex != null
