// Reverse the lines of a file, byte for byte.
//
// Only the newline byte (0x0A) ends a line. A carriage return, a byte-order
// mark, NUL and every other byte belong to the line they sit in and are
// written back unchanged, so the whole job is done on raw bytes and no text
// decoding ever gets a chance to drop, repair or normalise anything.
//
// A newline at the end of the file ends its last line; no extra empty line
// follows it. A last line with no newline after it is still a line, and the
// answer gives it one. An empty file gives an empty answer file.
//
// Run by the grader with no argument: the one file in /input is read and the
// answer is written to /output/<id>.out. With a path argument the reversed
// lines go to standard output instead, as the brief describes.
const fs = require("node:fs");
const path = require("node:path");

const LF = 0x0a;

function reverseLines(data) {
  if (data.length === 0) {
    return data;
  }
  // A file with no newline at all is one line: it comes back as itself plus
  // the final newline, with no line table to build for a 2,000,000-byte line.
  if (data.indexOf(LF) === -1) {
    const single = Buffer.alloc(data.length + 1);
    data.copy(single, 0);
    single[data.length] = LF;
    return single;
  }
  // Where each line starts. A start is recorded after every newline that is
  // not the file's last byte, so a trailing newline adds no phantom line.
  // Buffer.indexOf scans in native code, which keeps a 1,000,000-line file
  // well inside its time limit where a per-byte JavaScript loop would not.
  const starts = [0];
  let at = data.indexOf(LF);
  while (at !== -1 && at < data.length - 1) {
    starts.push(at + 1);
    at = data.indexOf(LF, at + 1);
  }
  const endsWithLf = data[data.length - 1] === LF;
  const out = Buffer.alloc(data.length + (endsWithLf ? 0 : 1));
  let pos = 0;
  for (let line = starts.length - 1; line >= 0; line--) {
    const start = starts[line];
    // The line runs up to its newline, or to the end of the file for a last
    // line that has none.
    let end;
    if (line + 1 < starts.length) {
      end = starts[line + 1] - 1;
    } else {
      end = endsWithLf ? data.length - 1 : data.length;
    }
    data.copy(out, pos, start, end);
    pos += end - start;
    out[pos] = LF;
    pos += 1;
  }
  return out;
}

function main() {
  const arg = process.argv[2];
  if (arg !== undefined) {
    process.stdout.write(reverseLines(fs.readFileSync(arg)));
    return;
  }
  // The grader leaves exactly one .in file in /input; sorting keeps the pick
  // deterministic if anything else is ever sitting beside it.
  const names = fs
    .readdirSync("/input")
    .filter((name) => name.endsWith(".in"))
    .sort();
  const name = names[0];
  const answer = reverseLines(fs.readFileSync(path.join("/input", name)));
  fs.writeFileSync(path.join("/output", name.slice(0, -3) + ".out"), answer);
}

main();
