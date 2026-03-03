import zlib from "node:zlib";
import readline from "node:readline";
import { Readable } from "node:stream";

export const countGzipLines = async (buffer: Buffer): Promise<number> => {
  const gunzipped = zlib.gunzipSync(buffer);
  const stream = Readable.from(gunzipped);

  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let count = 0;
  for await (const line of rl) {
    if (String(line).trim().length > 0) count += 1;
  }
  return count;
};