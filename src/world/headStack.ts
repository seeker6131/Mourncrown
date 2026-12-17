// What sits over a hero's head, bottom to top, never on the face and never on each other (director 22 Nov):
// [HP bar — monster maps only] → [name, on its supporter plate] → [title] → [chat bubble]. Positions in world px.
export const NAME_H = 17, TITLE_H = 9;   // (15: the plate is the name box + 1 px, plus room for the crown on the top supporter plate)
export function headStack(head: number, fight: boolean, title: boolean) {
  const bar = head - 6;                          // the bar's top (3 px tall, a dark border round it)
  const name = fight ? bar - 2 : head - 2;       // the name's bottom (texts are drawn from their bottom centre)
  const ttl = name - NAME_H - 1;                 // the title's bottom
  const bubble = (title ? ttl - TITLE_H : name - NAME_H) - 2;
  return { bar, name, title: ttl, bubble };
}
