#!/bin/sh
# joins the parts in src/ into index.html, the one page that is the whole game. Needs node, for the check at the end
cd "$(dirname "$0")/src"
{ cat 0-page.html; echo '{'; for f in helpers 1-sound 2-world 2b-blast 2c-foes 3-state 4-arms 5-foes 5-course 6-game; do cat $f.js; echo; done; echo '}'; echo '</script>'; echo '</body>'; echo '</html>'; } > ../index.html
# a // comment in the middle of a line silently switches off the code after it: twice bitten, so refuse to build
if grep -nE "(^|[^:\"'])// .*(; *(if|const|return|G\.|P\.|S\.)|[-+*]= |=> |\) \{)" *.js | cut -c1-120 | grep .; then rm -f ../index.html; echo 'BUILD FAILED: a comment on the lines above has swallowed code'; exit 1; fi
# a build that doesn't parse is thrown away, so it can never go out
node -e "const s=require('fs').readFileSync('../index.html','utf8');process.stdout.write(s.slice(s.lastIndexOf('<script>')+8,s.lastIndexOf('</script>')))" | node --check - || { rm -f ../index.html; echo 'BUILD FAILED'; exit 1; }
wc -c ../index.html
