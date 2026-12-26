---
'@ghostvue/themes': patch
---

Pages with many elements are styled faster. The published recipes and `default.css` now write the class of each rule where a browser can sort by it, so it no longer tries about a thousand rules on every element of the page. In a page with the full stylesheet, styling a table of 500 rows or a week with 600 events takes about 40% less time. The rules match the same elements, their specificity stays zero, and `default.css` is 6% smaller after gzip.
