// The roster.
//
// Six letters, six disciplines, and a member is one paired with the other.
// KYODAI is six letters, so the collective seats six people, and each of them
// practises one of six disciplines. The pairing is made by the member at the
// moment they claim: they arrive for a discipline, take whichever letter they
// like from the ones going spare, and that letter belongs to them and to their
// discipline from then on.
//
// An earlier version kept the two counts strictly apart. That was aimed at a
// real bug — the front page drew six discipline boxes standing where the six
// letters go, so gap two read as *the economist's* when nothing of the sort was
// true. Separating them fixed the lie by removing the claim. This fixes it the
// other way: the pairing is real, chosen by the member, and written down. What
// must never come back is a pairing the site asserts on a member's behalf
// before they have picked.
//
// A member declares one discipline. Plenty of programmers can do economics;
// what is being asked for is the practice, not the résumé.
//
// PSY is method, not people, and is not anyone's to sign; it runs the house
// behaviour always. An unsigned KYODAI letter runs it too, which is why the
// mark is whole from the first day and you can still see how much is open.
//
// Signing a letter: ./README.md

import { psy, kyodai } from "./house.js";
import chima from "./k-chima.js";

export const WORD = "PSYKYODAI";
export const PSY_LEN = 3;                    // PSY | KYODAI

// A coordination layer fails in six ways that do not reduce to each other: it
// does not execute as written, it is rational to break, nobody can hold it in
// their head, it has no memory of having been tried, it is worth nothing to
// look at, and a living system solved it long ago. These are the six practices
// that can each see one of those.
//
// The order here is the order the unclaimed ones fill the empty positions in.
// It is not an order of letters and not an order of importance: once a
// discipline is claimed it leaves this queue and is drawn at whichever letter
// of the word its member took.
export const DISCIPLINES = [
  "programmer",
  "economist",
  "cognitive scientist",
  "historian",
  "artist",
  "biologist",
];

const signed = [chima];

// One discipline each, one of the six, and never two of the same. Checked at
// registration rather than trusted, because the site counts what is missing off
// this and a wrong count is an invitation to the wrong person.
const held = new Map();
for (const c of signed) {
  if (!c.discipline) {
    throw new Error(`letter ${c.index} (${c.member}) declares no discipline`);
  }
  if (!DISCIPLINES.includes(c.discipline)) {
    throw new Error(
      `letter ${c.index} (${c.member}) claims "${c.discipline}", not one of the six`,
    );
  }
  const sitting = held.get(c.discipline);
  if (sitting) {
    throw new Error(`${c.discipline} is practised by ${sitting} — never two of the same`);
  }
  held.set(c.discipline, c.member);
}

// A claimed letter is its member's drawings and nothing else. The registry used
// to put the house letterform in front of them as variant 0, so a signed letter
// rested as an open one and only showed whose it was while you held it — the
// member's hand appeared on demand and went away again. A claimed letter now
// loads as one of its member's drawings, on the first frame and on every reload.
// The house letterform stays what an unclaimed letter runs, which is what makes
// the word whole before anybody has signed.
//
// A seat is plural past that. A member adds as many drawings as they want, and
// pressing the letter cycles them.
function variantsOf(c) {
  const own = Array.isArray(c.variants) && c.variants.length
    ? c.variants
    : typeof c.draw === "function" ? [{ name: c.ch, draw: c.draw }] : [];

  // Nothing stands behind a claimed letter any more, so one that ships no
  // drawing is an empty box rather than a letter at rest.
  if (!own.length) throw new Error(`letter ${c.index} (${c.member}) ships no drawing`);

  return own.map((v, i) => {
    if (typeof v.draw !== "function") {
      throw new Error(`letter ${c.index} variant ${i} has no draw()`);
    }
    if (!v.name) throw new Error(`letter ${c.index} variant ${i} has no name`);
    return { name: v.name, kind: v.kind || "interactive", draw: v.draw };
  });
}

// `half` rather than `seat`: the word has two halves, and calling a letter a
// seat is what ran letters and disciplines together in the first place.
export const roster = [...WORD].map((ch, index) => {
  const half = index >= PSY_LEN ? "kyodai" : "psy";
  const house = half === "kyodai" ? kyodai(index) : psy;
  const c = signed.find((l) => l.index === index);
  if (!c) {
    return { index, ch, half, house, draw: house,
             variants: [{ name: "open letter", kind: "house", draw: house }],
             member: null, discipline: null, since: null, claimed: null, note: null };
  }
  if (half !== "kyodai") throw new Error(`letter ${index} "${ch}" is PSY — not signable`);
  // A letter that does not match the word it is part of is a registration bug,
  // not a design choice.
  if (c.ch !== ch) throw new Error(`letter ${index} declares "${c.ch}", word has "${ch}"`);
  if (!c.note) throw new Error(`letter ${index} (${c.member}) has no note`);
  const variants = variantsOf(c);
  return { ...c, half, house, variants, draw: variants[0].draw };
});

// PSY versions as a whole. P, S and Y are one method with one behaviour, so all
// three are handed the same function — the day somebody writes `psy(index)` the
// method has quietly become three letters that can drift apart, and this is
// what says so. KYODAI is deliberately the opposite: `kyodai(index)` gives each
// letter its own phase, because members are plural and the method is not.
if (new Set(roster.filter((L) => L.half === "psy").map((L) => L.house)).size !== 1) {
  throw new Error("PSY is split — P, S and Y must share one house behaviour");
}

// `seats` is the six KYODAI letters — the places there are to sit, in the order
// the word spells them. `firstFree` and `slots` below read letters and nothing
// else off this.
export const seats = roster.filter((L) => L.half === "kyodai");

// The next letter going spare, in the order the word spells them. This is the
// letter an applicant is opened on: a default, chosen only because it is the
// first one free, and overridable by every letter button in the playground. It
// is not a reservation and nothing downstream may treat it as one.
export const firstFree = seats.find((L) => !L.member) ?? null;

// `slots` is the collective as it actually stands: six boxes, each one either a
// member (letter + name + the discipline they practise) or a discipline still
// looking for one.
//
// **The strip is the word.** Box n is KYODAI's nth letter and stays that way
// for good, so a claimed letter is drawn where it actually falls in the word —
// O is the third letter of KYODAI and sits third, whoever took it and whenever.
// Packing the claimed ones to the left instead spelled `K O` and put O second,
// which is not how the word goes and is not a strip of it.
//
// The open practices take the positions nobody is sitting in, in DISCIPLINES
// order. Which practice lands in which leftover box carries no meaning: an open
// box shows no letter, and the practice in it is free to take any letter that
// is going spare, not the one whose place it happens to be filling.
export const slots = (() => {
  const queue = DISCIPLINES.filter((d) => !held.has(d));
  let next = 0;
  return seats.map((L) => (L.member
    ? {
        ch: L.ch,
        index: L.index,
        member: L.member,
        discipline: L.discipline,
        url: L.url ?? null,
      }
    : {
        ch: null,
        index: null,
        member: null,
        discipline: queue[next++] ?? null,
        url: null,
      }));
})();

// Six letters and six practices fit exactly, so a slot without a practice means
// the two counts have drifted apart and the strip is about to lie about what is
// missing.
if (slots.some((s) => !s.discipline)) {
  throw new Error("a slot has no practice — letters and practices are out of step");
}
