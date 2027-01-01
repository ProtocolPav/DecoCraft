// Turns written music into the note block sounds that play it. A tune is a few voices, each with an instrument of its own.

export interface Voice {
    /** One of Minecraft's note block sounds. */
    sound: string;
    /** Next to the other voices, from 0 to 1. */
    volume: number;
    /**
     * Bars of notes, like "C5:2 E5+G5:1 -:3 |". A number after the colon is how many steps a note lasts, or 1 if there's none.
     * "+" plays notes together, "/" one shortly after the other, like a strummed chord, and "-" is a rest.
     */
    bars: string;
}

export interface Score {
    voices: Voice[];
    /** How many steps there are in a bar, and in a beat. */
    bar: number;
    beat: number;
    /** How many game ticks a step lasts. */
    ticks: number;
    /** From which step on it's slower, and how long a step lasts then: a music box runs down at the end. */
    slower?: [step: number, ticks: number][];
}

export interface Note { sound: string; pitch: number; volume: number }
/** What happens at one point in the tune, and how many ticks it takes until the next. */
export interface Moment { notes: Note[]; turns: boolean; wait: number }

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Which octave each instrument starts at. A note block goes up two octaves from there. */
const LOWEST: Record<string, number> = { "note.bass": 1, "note.guitar": 2, "note.harp": 3, "note.iron_xylophone": 3, "note.flute": 4, "note.bell": 5, "note.chime": 5 };
const STRUM = 2;

/**
 * The pitch to play a sound at. Music is written in C here, but note blocks start at F sharp, so that's what a C sounds like.
 * It keeps every note within the two octaves a note block has.
 */
function pitch(sound: string, name: string) {
    const [, letter, flat, octave] = name.match(/^([A-G])(b?)(\d)$/) ?? [];
    const note = (Number(octave) - LOWEST[sound]) * 12 + SEMITONES[letter] - (flat ? 1 : 0);
    if (!(note >= 0 && note <= 24)) throw new Error(`${sound} can't play ${name}`);
    return 2 ** ((note - 12) / 12);
}

export function compose({ voices, bar, beat, ticks, slower = [] }: Score): Moment[] {
    const length = Math.max(...voices.map((v) => v.bars.split("|").length)) * bar;
    // When each step starts, with the end of the tune as the last one
    const starts = [0];
    for (let i = 0; i < length; i++) starts.push(starts[i] + (slower.filter(([from]) => i >= from).pop()?.[1] ?? ticks));

    const at = new Map<number, Moment>();
    const moment = (tick: number) => at.get(tick) ?? at.set(tick, { notes: [], turns: false, wait: 0 }).get(tick)!;
    for (let i = 0; i < length; i += beat) moment(starts[i]).turns = true;
    for (const { sound, volume, bars } of voices) {
        bars.split("|").forEach((written, n) => {
            let step = n * bar;
            for (const token of written.trim().split(/\s+/)) {
                const [names, steps = "1"] = token.split(":");
                // The first beat of a bar is a little stronger, which is what makes it rock
                const strength = volume * (step % bar === 0 ? 1 : 0.85);
                if (names !== "-") names.split(/[+/]/).forEach((name, i) =>
                    moment(starts[step] + (names.includes("/") ? i * STRUM : 0)).notes.push({ sound, pitch: pitch(sound, name), volume: strength }));
                step += Number(steps);
            }
            if (step !== (n + 1) * bar) throw new Error(`${sound}: bar ${n + 1} doesn't add up`);
        });
    }
    const times = [...at.keys()].sort((a, b) => a - b);
    return times.map((time, i) => ({ ...at.get(time)!, wait: (times[i + 1] ?? starts[length]) - time }));
}
