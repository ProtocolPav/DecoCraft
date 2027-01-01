// Reads and writes the PNGs that the tools work with.
import { crc32, deflateSync, inflateSync } from "node:zlib";

/** The pixels of a PNG like Blockbench saves them, as rows of RGBA: 8 bits for each channel, and not interlaced. */
export function pixels(png) {
    const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
    if (png[24] !== 8 || png[25] !== 6 || png[28] !== 0) throw new Error("expected a PNG with 8 bits for each of red, green, blue and alpha");
    const parts = [];
    for (let i = 8; i < png.length; i += png.readUInt32BE(i) + 12)
        if (png.toString("latin1", i + 4, i + 8) === "IDAT") parts.push(png.subarray(i + 8, i + 8 + png.readUInt32BE(i)));
    const raw = inflateSync(Buffer.concat(parts)), row = width * 4, out = Buffer.alloc(row * height);
    for (let y = 0; y < height; y++) {
        const filter = raw[y * (row + 1)];
        for (let x = 0; x < row; x++) {
            const left = x < 4 ? 0 : out[y * row + x - 4], up = y ? out[(y - 1) * row + x] : 0, corner = x < 4 || !y ? 0 : out[(y - 1) * row + x - 4];
            const [a, b, c] = [left, up, corner].map((n) => Math.abs(left + up - corner - n));
            const guess = [0, left, up, (left + up) >> 1, a <= b && a <= c ? left : b <= c ? up : corner][filter];
            out[y * row + x] = raw[y * (row + 1) + 1 + x] + guess;
        }
    }
    return { width, height, data: out };
}

/** The other way round: rows of RGBA as a PNG. */
export function png({ width, height, data }) {
    const chunk = (type, body) => {
        const out = Buffer.alloc(body.length + 12);
        out.writeUInt32BE(body.length);
        out.write(type, 4, "latin1");
        body.copy(out, 8);
        out.writeUInt32BE(crc32(out.subarray(4, body.length + 8)), body.length + 8);
        return out;
    };
    const head = Buffer.alloc(13);
    head.writeUInt32BE(width);
    head.writeUInt32BE(height, 4);
    head.set([8, 6], 8);
    const rows = Array.from({ length: height }, (_, y) => Buffer.concat([Buffer.alloc(1), data.subarray(y * width * 4, (y + 1) * width * 4)]));
    return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.concat(rows), { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
