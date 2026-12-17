shader_type canvas_item;
// Recolours a generated piece (hair, top) by its own shading: dark lines stay dark, light parts move
// toward the chosen colour. Only changes colours, nothing is drawn.
uniform vec4 tint : source_color = vec4(1.0);
uniform bool on = false;

void fragment() {
	vec4 c = texture(TEXTURE, UV);
	if (on) {
		float l = clamp(dot(c.rgb, vec3(0.299, 0.587, 0.114)) * 1.35, 0.0, 1.0);
		vec3 t = tint.rgb;
		c.rgb = l < 0.6 ? mix(t * 0.18, t, l / 0.6) : mix(t, vec3(1.0), (l - 0.6) / 0.4 * 0.45);
	}
	COLOR = c * COLOR;
}
