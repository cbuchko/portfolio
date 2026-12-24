# Word frequency data

`english.json` is derived from the English "large" list in
[wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer, which combines
Wikipedia, subtitles, news, books, web text, Twitter and Reddit.

- Licence: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Changes: only words made of the letters a–z with a Zipf frequency of 2.5 or
  more are kept, apostrophes are removed, and frequencies are rounded down to
  one decimal place.

`english.json` is shared under the same licence. Keys are the Zipf frequency
times ten (a word under `40` appears about ten times per million words).
