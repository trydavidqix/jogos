shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_mix;

uniform sampler2D textura : source_color, filter_linear, repeat_disable;
uniform float opacidade : hint_range(0.0, 1.0) = 1.0;

varying vec4 v_custom;

void vertex() {
	v_custom = INSTANCE_CUSTOM;
	float sx = length(MODEL_MATRIX[0].xyz);
	float sy = length(MODEL_MATRIX[1].xyz);
	float ang = INSTANCE_CUSTOM.y;
	float c = cos(ang);
	float s = sin(ang);
	vec3 dir_x = INV_VIEW_MATRIX[0].xyz * c + INV_VIEW_MATRIX[1].xyz * s;
	vec3 dir_y = -INV_VIEW_MATRIX[0].xyz * s + INV_VIEW_MATRIX[1].xyz * c;
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(
		vec4(dir_x * sx, 0.0),
		vec4(dir_y * sy, 0.0),
		vec4(INV_VIEW_MATRIX[2].xyz, 0.0),
		MODEL_MATRIX[3]
	);
}

void fragment() {
	vec4 tex = texture(textura, UV);
	float cintila = 0.72 + 0.28 * sin(TIME * 2.2 + v_custom.z * 6.2831853);
	float a = tex.a * COLOR.a * v_custom.x * opacidade * mix(1.0, cintila, v_custom.w);
	if (a < 0.01) {
		discard;
	}
	ALBEDO = COLOR.rgb * tex.rgb;
	ALPHA = clamp(a, 0.0, 1.0);
}
