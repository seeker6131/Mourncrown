shader_type canvas_item;
// The aura of a premium piece, along the wearer's outline (owner, 2026-12-21: a thin glow that follows the character,
// not a big cloud: a hundred players in one map must not cover each other). Each piece worn has a copy of itself
// drawn behind the whole body with this shader: every pixel next to the piece's own pixels lights up, so only a rim
// one to two pixels wide shows around the body (the body covers the rest). It breathes slowly and shimmers upwards.
uniform vec4 inner : source_color = vec4(1.0, 0.9, 0.5, 0.9);   // the pixel right on the outline
uniform vec4 outer : source_color = vec4(1.0, 0.6, 0.1, 0.6);   // one more pixel out, fainter
uniform float speed = 2.2;

void fragment() {
	vec2 p = TEXTURE_PIXEL_SIZE;
	float near = texture(TEXTURE, UV).a;
	near = max(near, texture(TEXTURE, UV + vec2(p.x, 0.0)).a);
	near = max(near, texture(TEXTURE, UV - vec2(p.x, 0.0)).a);
	near = max(near, texture(TEXTURE, UV + vec2(0.0, p.y)).a);
	near = max(near, texture(TEXTURE, UV - vec2(0.0, p.y)).a);
	near = max(near, texture(TEXTURE, UV + p).a);
	near = max(near, texture(TEXTURE, UV - p).a);
	near = max(near, texture(TEXTURE, UV + vec2(p.x, -p.y)).a);
	near = max(near, texture(TEXTURE, UV + vec2(-p.x, p.y)).a);
	float far = texture(TEXTURE, UV + vec2(2.0 * p.x, 0.0)).a;
	far = max(far, texture(TEXTURE, UV - vec2(2.0 * p.x, 0.0)).a);
	far = max(far, texture(TEXTURE, UV + vec2(0.0, 2.0 * p.y)).a);
	far = max(far, texture(TEXTURE, UV - vec2(0.0, 2.0 * p.y)).a);
	float breathe = 0.7 + 0.3 * sin(TIME * speed);
	// a band of light running up the outline
	float shimmer = 0.55 + 0.45 * sin(TIME * speed * 1.7 + UV.y / p.y * 0.35);
	vec4 c = vec4(0.0);
	if (near > 0.5) {
		c = vec4(inner.rgb, inner.a * breathe);
	} else if (far > 0.5) {
		c = vec4(outer.rgb, outer.a * breathe * shimmer);
	}
	COLOR = c;
}
