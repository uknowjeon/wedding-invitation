# Maru Buri official webfont assets

The deployed WOFF2 files are unmodified official NAVER webfonts, downloaded from the URLs declared in NAVER's current font stylesheet. They are not the older Maru Buri beta files. The invitation uses Regular 400 for body copy and secondary information, with SemiBold 600 for important names, headings, date, venue and account numbers.

- Official font introduction: https://hangeul.naver.com/font
- Official completed project: https://hangeul.naver.com/maruproject_11
- Official stylesheet: https://hangeul.naver.com/css/fonts.css?5
- Official license and copyright notice, explicitly including MaruBuri: https://help.naver.com/service/30016/contents/18088?osType=PC&lang=ko

| File | Official download | Bytes | Verified OS/2 weight |
| --- | --- | ---: | ---: |
| MaruBuri-Regular.woff2 | https://hangeul.pstatic.net/0/hangeul/2023/fonts/MaruBuri-Regular.woff2 | 429572 | 400 |
| MaruBuri-SemiBold.woff2 | https://hangeul.pstatic.net/0/hangeul/2023/fonts/MaruBuri-SemiBold.woff2 | 502028 | 600 |

These are genuine static faces; no synthetic weight or font-file subsetting has been applied. The original font names are preserved. The English OFL 1.1 text and the NAVER copyright notice are included in LICENSE.txt.

Integration maps the Regular and SemiBold files to CSS weights 400 and 600 with font-display:swap and font-synthesis:none. The body face is preloaded; emphasis uses the existing SemiBold file.
