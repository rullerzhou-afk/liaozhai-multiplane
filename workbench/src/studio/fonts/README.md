# Fonts

The studio ships its own copies of three open-source fonts, so the lyric slips and titles look the same on every computer. All three are licensed under the SIL Open Font License 1.1.

| File | Family name here | Original font | Version | License |
| --- | --- | --- | --- | --- |
| `huabi-kai.woff2` | Huabi Kai | [LXGW WenKai](https://github.com/lxgw/LxgwWenKai) by LXGW, based on Klee by Fontworks | 1.530 | [OFL-LXGW-WenKai.txt](OFL-LXGW-WenKai.txt) |
| `huabi-song-400.woff2`, `huabi-song-700.woff2`, `huabi-song-900.woff2` | Huabi Song | [Source Han Serif SC](https://github.com/adobe-fonts/source-han-serif) by Adobe | 2.003 | [OFL-Source-Han-Serif.txt](OFL-Source-Han-Serif.txt) |
| `huabi-serif.woff2`, `huabi-serif-italic.woff2` | Huabi Serif | [Libre Baskerville](https://github.com/impallari/Libre-Baskerville) by Pablo Impallari and Rodrigo Fuenzalida | 2.005 | [OFL-Libre-Baskerville.txt](OFL-Libre-Baskerville.txt) |

Uses:

- Huabi Kai: the Chinese lyric slips.
- Huabi Song: Chinese titles and headings.
- Huabi Serif: English text on the lyric slips and in the titles.

## Changes from the originals

- Each file is cut down to the characters the studio uses. For example, Huabi Kai holds only the characters of the song lyrics, and `huabi-song-900.woff2` holds only the two characters of the title 画壁.
- Each file is converted to WOFF2.
- Each font is renamed. All three original fonts declare Reserved Font Names, and the OFL does not allow a modified version to keep a reserved name. The copyright, trademark, designer and license records inside each file are kept unchanged.
- No glyphs are redrawn.
