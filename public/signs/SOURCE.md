# Sign clips: source and licence

Each `<id>.mp4` here shows one Indian Sign Language (ISL) sign, used by Sign mode. The ids match `src/lib/signs.js`.

## Credit

The signs are performed by Deaf students of **St. Louis School for the Deaf, Adyar, Chennai**, recorded for the
**INCLUDE** dataset by Advaith Sridhar, Rohith Gandhi Ganesan, Pratyush Kumar and Mitesh Khapra (AI4Bharat, IIT Madras).

- Dataset: <https://zenodo.org/records/4010759>
- Paper: "INCLUDE: A Large Scale Dataset for Indian Sign Language Recognition", ACM Multimedia 2020,
  <https://doi.org/10.1145/3394171.3413528>
- Licence: Creative Commons Attribution 4.0 International (CC BY 4.0), <https://creativecommons.org/licenses/by/4.0/>.
  These clips are shared under the same licence.

## Changes made for Awaaz

For each word, one recording from INCLUDE (the first in its folder) was:

- trimmed to the sign (about 0.25 s before the first movement to 0.35 s after the last),
- cropped to the signer's head and upper body (4:5, centred on the face) and scaled to 360 × 450,
- slightly raised in contrast and colour, re-encoded as H.264 (about 50 KB each, 13 MB in all), with the sound removed.

The signing itself is not changed. One INCLUDE word, "flat", is left out because in India it usually means an
apartment, which has a different sign. The "Extra" folders, which have no word label, are not used.
