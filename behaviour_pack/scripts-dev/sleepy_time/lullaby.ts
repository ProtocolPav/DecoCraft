import { compose } from "../ornaments/score";

// Brahms' Lullaby (Wiegenlied, opus 49 no. 4, from 1868), arranged for note blocks. Three beats to a bar, and two steps to a beat.
// Two bars of introduction, the whole song, and an ending in which the spring runs down.
export const LULLABY = compose({
    bar: 6, beat: 2, ticks: 7,
    slower: [[96, 8], [102, 9], [105, 10], [108, 12]],
    voices: [
        // The melody, on the teeth of the music box
        { sound: "note.bell", volume: 1, bars: `
            F5:2 E5:2 D5:2      | C5:4 E5 E5          |
            G5:3 E5 E5:2        | G5:4 E5 G5          | C6:2 B5:3 A5        | A5:2 G5:2 D5 E5     |
            F5:2 D5:2 D5 E5     | F5:4 D5 F5          | B5 A5 G5:2 B5:2     | C6:4 C5 C5          |
            C6:4 A5 F5          | G5:4 E5 C5          | F5:2 G5:2 A5:2      | G5:4 C5 C5          |
            C6:4 A5 F5          | G5:4 E5 C5          | F5:2 E5:2 D5:2      | C5:6                |
            C6:6` },
        // A glassy ring on top of it, which lasts longer than the bell does
        { sound: "note.chime", volume: 0.3, bars: `
            -:6                 | -:4 E5 E5           |
            G5:3 E5 E5:2        | G5:4 E5 G5          | C6:2 B5:3 A5        | A5:2 G5:2 D5 E5     |
            F5:2 D5:2 D5 E5     | F5:4 D5 F5          | B5 A5 G5:2 B5:2     | C6:4 C5 C5          |
            C6:4 A5 F5          | G5:4 E5 C5          | F5:2 G5:2 A5:2      | G5:4 C5 C5          |
            C6:4 A5 F5          | G5:4 E5 C5          | F5:2 E5:2 D5:2      | C5:6                |
            C6:6` },
        // Small answers while the melody holds a note, in the second half
        { sound: "note.bell", volume: 0.35, bars: `
            -:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:6 |
            -:2 F6 A6 -:2       | -:2 C6 E6 -:2       | -:6                 | -:2 C6 E6 -:2       |
            -:2 A6 C7 -:2       | -:2 E6 G6 -:2       | -:6                 | -:2 E5 G5 C6 E6     |
            G6:6` },
        // Sings along: an octave lower at first, and in harmony from the middle on
        { sound: "note.iron_xylophone", volume: 0.22, bars: `
            D4:2 C4:2 B3:2      | C4:4 E4 E4          |
            G4:3 E4 E4:2        | G4:4 E4 G4          | C5:2 B4:3 A4        | A4:2 G4:2 D4 E4     |
            F4:2 D4:2 D4 E4     | F4:4 D4 F4          | B4 A4 G4:2 B4:2     | C5:4 C4 C4          |
            A4:4 F4 D4          | E4:4 C4 A3          | D4:2 E4:2 F4:2      | E4:4 C4 C4          |
            A4:4 F4 D4          | E4:4 C4 A3          | D4:2 C4:2 B3:2      | C4:6                |
            -:6` },
        // The rocking chords underneath
        { sound: "note.harp", volume: 0.55, bars: `
            D3 A3 G3 C4 G3 B3   | C3 G3 C4 E4 G4 -    |
            C3 G3 C4 E4 C4 G3   | C3 G3 C4 E4 G4 E4   | A3 E4 E3 B3 G4 E4   | D3 A3 G3 D4 F4 D4   |
            D3 A3 C4 F4 G3 B3   | G3 D4 F4 B4 F4 D4   | G3 F4 B3 D4 G4 F4   | C3 G3 C4 E4 G4 Bb4  |
            F3 C4 F4 A4 F4 C4   | C3 G3 C4 E4 A3 E4   | D3 A3 E3 C4 F3 C4   | C3 G3 C4 E4 G4 Bb4  |
            F3 C4 F4 A4 C5 A4   | E3 C4 G4 E4 A3 E4   | D3 A3 G3 E4 G3 F4   | C3 G3 C4 E4 G4 C5   |
            C3/G3/C4/E4:6` },
        // The bass
        { sound: "note.guitar", volume: 0.4, bars: `
            D3:2 G2:4           | C3:6                |
            C3:6                | C3:6                | A2:2 E3:4           | D3:2 G2:4           |
            D3:4 G2:2           | G2:6                | G2:6                | C3:6                |
            F2:6                | C3:4 A2:2           | D3:2 E3:2 F3:2      | C3:6                |
            F2:6                | E3:4 A2:2           | D3:2 G2:4           | C3:6                |
            C2:6` },
    ],
});
