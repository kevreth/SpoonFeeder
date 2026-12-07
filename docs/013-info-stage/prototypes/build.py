import os
d='/tmp/claude-1000/s/671395675563/scratchpad/demos/'
tpl=open(d+'template.html').read(); lib=open(d+'lib.js').read(); eng=open(d+'engine.js').read()
demos={
'cosmo':('cosmo','Big History: the cosmological era','Big History: the cosmological era, one continuous stage','The course\'s own slides. The time axis is the subject: the four eras split into sub-eras, the zero point moves from now to the Big Bang, and the camera zooms toward the beginning. One click per slide; nothing advances on its own.','Same linear timeline as the first Big History demo, now measured from the Big Bang. Tick labels crossfade between the two ways of counting; the origin flag slides across the axis. This lesson counts the Universe as 13.7 Ga old, as the course text does.'),
'docker':('docker','Docker: what docker run really does','Docker: what <code>docker run</code> really does','One scene: a repository, your computer, a terminal and Docker. The slides narrate what happens on it. Nothing advances on its own; one click per slide.','The command is typed on screen, the image really travels from the repository, the container appears from it, and the sandbox walls change what each side can see.'),
'bash':('bash','Bash: the current working directory','Bash: where am I? The current working directory','The filesystem tree and the terminal are one machine. Commands move the CWD marker, and paths shorten because of where it is. One click per slide.','Output of pwd, ls and mkdir is adapted to a single consistent tree (/home/bob) so the examples line up across slides; ls prints one name per line to fit the terminal.'),
'js':('jsdemo','JavaScript: client-side programming','JavaScript: what client-side means','A server, a browser and a page that travels between them. The three client-side technologies build up the page in front of you. One click per slide.','The course slide that says "use a diagram to illustrate client vs. server" is this stage. HTML, CSS and JavaScript are drawn as layers of the same page.')}
for k,(f,t,h1,sub,note) in demos.items():
    body=open(d+f+'.js').read()
    h=tpl.replace('@@TITLE@@',t).replace('@@H1@@',h1).replace('@@SUB@@',sub).replace('@@NOTE@@',note).replace('@@LIB@@',lib).replace('@@DEMO@@',body).replace('@@ENGINE@@',eng)
    os.makedirs(d+'out-'+k,exist_ok=True); open(d+'out-'+k+'/index.html','w').write(h)
print('built')
