# License notes

Status: **no license chosen yet. Needs the owner's decision.** No `LICENSE` file has been added, and no copyright holder name has been guessed.

## Project license proposal

There was no existing LICENSE in this new project. MIT is suggested because it is short, permissive and common for hackathon repos. To adopt it, the owner creates `LICENSE` in the repo root with this text, filling in the year and the real copyright holder:

```
MIT License

Copyright (c) <YEAR> <COPYRIGHT HOLDER>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Then also set `"license": "MIT"` in `package.json`, and update the License section of `README.md`.

## Third-party licenses (checked 2026-12-02 from package-lock.json)

All dependencies are **dev-only** (build and test tools). They are not shipped to users, except a small module-preload helper that Vite inserts into the built JS (Vite is MIT).

| License | Packages |
|---|---|
| MIT | 46 (includes vite, vitest) |
| Apache-2.0 | 23 (includes typescript) |
| MPL-2.0 | 12 (lightningcss and its platform binaries, used by Vite to process CSS at build time) |
| ISC | 1 |
| BSD-3-Clause | 1 |

- MPL-2.0 is file-level copyleft. It applies to lightningcss source files if they are modified and distributed. GymAmp neither modifies nor distributes them. It only runs them at build time, so this does not affect an MIT license for GymAmp. This is a plain reading, not legal advice.
- No runtime libraries, fonts, images or audio files are included. The beep is generated with the Web Audio API, and the cassette look is CSS only.
- To re-check: `node -e 'const l=require("./package-lock.json").packages;for(const[p,v]of Object.entries(l))if(p)console.log(v.license,p)'`.

## Branding

The UI is an original design. It does not use Winamp, Sony Walkman or other brand names, logos, skins or artwork. "GymAmp" is the project's own name. The owner has not done a trademark search.
