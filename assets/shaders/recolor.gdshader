shader_type canvas_item;
// Recolours a layer (the hair, a starter top) to the colour picked, keeping how it was drawn. Each pixel's
// brightness is compared with the piece's usual brightness (base, worked out from its art by Avatar.base_light):
// pixels that bright become the picked colour, darker ones its shades (down to a quarter of it), lighter ones
// its highlights (part way to white). Avatar.recolor_rgb does the same for shop icons, so tiles match the body.
uniform vec4 tint : source_color = vec4(1.0);
// 0 = as drawn, 1 = recoloured. A float rather than a bool: some phone GPUs read a bool in a uniform block as false
uniform float amount = 0.0;
uniform float base = 0.5;
varying vec4 v_mod;

void vertex() {
	v_mod = COLOR;      // the modulate alone: in fragment() COLOR already has the texture's colour multiplied in
}

void fragment() {
	vec4 c = texture(TEXTURE, UV);
	float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
	float b = clamp(base, 0.05, 0.95);
	vec3 t = tint.rgb;
	vec3 shade = mix(t * 0.25, t, clamp(l / b, 0.0, 1.0));
	vec3 lit = mix(t, vec3(1.0), clamp((l - b) / (1.0 - b), 0.0, 1.0) * 0.5);
	c.rgb = mix(c.rgb, mix(shade, lit, step(b, l)), amount);
	COLOR = c * v_mod;
}
