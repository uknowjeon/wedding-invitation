# Maru Buri official webfont assets

The deployed WOFF2 file is an unmodified official NAVER webfont, downloaded from the URL declared in NAVER's current font stylesheet. It is not the older Maru Buri beta file. The invitation uses only SemiBold 600, so visitors download one font file.

- Official font introduction: https://hangeul.naver.com/font
- Official completed project: https://hangeul.naver.com/maruproject_11
- Official stylesheet: https://hangeul.naver.com/css/fonts.css?5
- Official license and copyright notice, explicitly including MaruBuri: https://help.naver.com/service/30016/contents/18088?osType=PC&lang=ko

| File | Official download | Bytes | Verified OS/2 weight |
| --- | --- | ---: | ---: |
| MaruBuri-SemiBold.woff2 | https://hangeul.pstatic.net/0/hangeul/2023/fonts/MaruBuri-SemiBold.woff2 | 502028 | 600 |

This is a genuine static face; no synthetic weight or font-file subsetting has been applied. The original font name is preserved. The English OFL 1.1 text and the NAVER copyright notice are included in LICENSE.txt.

Integration maps the SemiBold file to CSS weight 600 with font-display:swap and font-synthesis:none. The invitation text explicitly requests weight 600.
