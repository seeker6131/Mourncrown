shader_type canvas_item;
// Makes the generated sea move: each 2-px row of the water's own pixels slides a pixel or two
// left and right on a slow swell. Nothing is drawn; masked-out pixels (pilings) never move.
uniform float px_w = 640.0;
uniform float px_h = 53.0;
uniform float speed = 1.6;
varying vec4 tint;      // the sprite's modulate (the night darkens the sea too)
void vertex() {
	tint = COLOR;
}
void fragment() {
	float row = floor(UV.y * px_h / 2.0);
	float depth = UV.y;                                   // deeper rows (nearer to the viewer) swing more
	float s = sin(row * 0.9 + TIME * speed) + 0.5 * sin(row * 0.37 - TIME * speed * 0.6 + UV.x * 6.0);
	float off = round(s * (0.6 + 1.6 * depth)) / px_w;
	vec4 c = texture(TEXTURE, UV + vec2(off, 0.0));
	vec4 me = texture(TEXTURE, UV);
	COLOR = ((c.a < 0.5 || me.a < 0.5) ? me : c) * tint;
}
