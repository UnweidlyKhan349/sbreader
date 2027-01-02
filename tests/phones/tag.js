// The Google tag as every page has it: from its comment to the end of its
// last script. The phone tests take it out of their copy of the site
// (site.js), and tests/page-heads.test.js checks it still matches, so a
// change to the tag is noticed in CI and not only when the phones next run.
module.exports = /<!-- Google tag[\s\S]*?-->\s*(?:<script async src="[^"]*googletagmanager[^"]*"><\/script>\s*)?<script>[\s\S]*?<\/script>/;
