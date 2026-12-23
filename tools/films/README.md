# Film renders

Makes the scroll films used in `samples/`. Films: `ferrin` (watch), `bloom` (Wildermay), `manta` (Tidewell), `house2` (Norrvale).

1. Copy this folder and `samples/ferrin/watch.js` somewhere outside the site, and run `npm i three@0.174.0` there.
2. Start `python -m http.server 5192` in that folder.
3. Test stills: `python acc.py ferrin test 1280 720 96 0,.5,1`
4. Full film, wide and phone: `bash full.sh ferrin 192`
5. Encode into the site: `SITE=/path/to/this/repo bash enc.sh ferrin ferrin`

Needs Python with Playwright, Chrome, ffmpeg and a graphics card.
