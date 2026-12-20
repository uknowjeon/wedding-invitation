# Pretendard official webfont assets

These are unmodified official Pretendard v1.3.9 static subset WOFF2 files. Subsetting was performed by the upstream author; this project does not modify the font binaries or their names.

- Official project and webfont documentation: https://github.com/orioncactus/pretendard
- Pinned release: https://github.com/orioncactus/pretendard/tree/v1.3.9
- Original license: https://raw.githubusercontent.com/orioncactus/pretendard/v1.3.9/LICENSE

| File | Weight | Bytes | Official download |
| --- | ---: | ---: | --- |
| Pretendard-Regular.subset.woff2 | 400 | 267096 | https://raw.githubusercontent.com/orioncactus/pretendard/v1.3.9/packages/pretendard/dist/web/static/woff2-subset/Pretendard-Regular.subset.woff2 |
| Pretendard-Medium.subset.woff2 | 500 | 268324 | https://raw.githubusercontent.com/orioncactus/pretendard/v1.3.9/packages/pretendard/dist/web/static/woff2-subset/Pretendard-Medium.subset.woff2 |
| Pretendard-SemiBold.subset.woff2 | 600 | 268752 | https://raw.githubusercontent.com/orioncactus/pretendard/v1.3.9/packages/pretendard/dist/web/static/woff2-subset/Pretendard-SemiBold.subset.woff2 |

Copyright (c) 2021 Kil Hyung-jin, with Reserved Font Name Pretendard. Distributed under the SIL Open Font License 1.1; the complete original notice and license are included in LICENSE.txt.

The fonts retain their genuine static OS/2 weight values of 400, 500 and 600. Each face maps 3,728 Unicode codepoints, including every one of the 179 distinct Korean codepoints used in the current main invitation HTML, selected design HTML, countdown/account/map scripts and gallery UI. Basic Latin ASCII and the invitation's common punctuation and heart glyph are also present. The upstream subsets cover common Korean text rather than every possible Hangul syllable; keep system sans-serif fallbacks for future additions.

Only Regular needs preloading. Use font-display:swap and font-synthesis:none, mapping each face to its native CSS weight. A visible-title weight of 600, supporting information at 500 and body text at 400 creates emphasis without synthetic bolding.
