import os
os.chdir('/home/claude/spare')
KEY='<svg viewBox="0 0 13 13" width="30" height="30" shape-rendering="crispEdges" aria-hidden="true"><path fill="#0b0b0d" d="M4 0h5v1h1v1h1v4h-1v1h-1v1h-1v1h2v1h-2v1h3v2H5V8H4V7H3V6H2V2h1V1h1z"/><path fill="#ffa800" d="M5 3h3v2H5z"/></svg>'
NOTES='https://github.com/anthropics/crypto-notes'
SRC=NOTES+'/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000001-threshold-ml-dsa/code/common/mldsa'
def page(name,title,desc,body,cls=''):
    path='' if name=='index' else name
    js='home' if name=='index' else name
    open(f'{name}.html','w').write(f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="%SITE%/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon.png">
</head>
<body class="{cls or 'inner'}">
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="/" aria-label="Spare, home">{KEY}Spare</a>
  <nav aria-label="Main"><a href="/make">Make</a><a href="/registry">Registry</a><a href="/check">Check</a><a href="/badge">Badge</a><a href="/docs">Docs</a></nav>
  <button class="px small" type="button" id="connect"><span>Connect</span></button>
</header>
<main id="main">
{body}
</main>
<footer>
  <div class="foot"><a class="brand" href="/">{KEY}Spare</a><p>Independent project. Built on open-source code from the crypto-notes repo (MIT/CC0). Not affiliated with Anthropic.</p>
  <div class="links"><a href="/make">Make</a><a href="/registry">Registry</a><a href="/check">Check</a><a href="/badge">Badge</a><a href="/docs">Docs</a><span id="x-link"></span></div></div>
  <p id="foot-ca"></p>
</footer>
<script type="module" src="/src/pages/{js}.ts"></script>
</body>
</html>
''')
part=lambda n,t,s:f'<a href="/docs#{t.lower()}"><img src="/parts/{n}.webp" alt="" width="176" height="124"><b>{t}</b><span>{s}</span></a>'
row=lambda h,t,u:f'<a href="{u}"><h3>{h}</h3><p>{t}</p></a>'
page('index',"Spare. A spare key Q-day can&#8217;t break.","Make a quantum-safe spare key for your Solana wallet. Your browser makes it, your wallet signs for it, and the link goes on Solana with a date.",f'''  <section class="hero">
    <h1 class="sr">Give your wallet a spare key.</h1>
    <div class="left">
      <p class="big" aria-hidden="true">Give your<br>wallet</p>
      <a class="px main" href="/make"><span>Make a spare key</span></a>
      <button class="px line" type="button" id="ca" hidden><span><b>CA</b> <i></i> <em>Copy</em></span></button>
    </div>
    <div class="stage"><canvas id="key" role="img" aria-label="A toy key made of coloured blocks"></canvas></div>
    <div class="right">
      <p class="big" aria-hidden="true">a <i>spare</i><br>key.</p>
      <p class="sub">A spare key Q-day can&#8217;t break.</p>
      <p class="body">Your browser makes the key. Your wallet signs for it. The link goes on Solana with a date. Solana can&#8217;t restore wallets with spare keys yet, so this gets yours ready early.</p>
    </div>
  </section>
  <section class="parts" aria-label="The five parts of a spare">
    {part(0,'Key','ML-DSA from crypto&#8209;notes')}{part(1,'Seal','Your wallet&#8217;s signature')}{part(2,'Anchor','On-chain memo')}{part(3,'Backup','Encrypted file')}{part(4,'Registry','Open list')}
  </section>
  <section class="band">
    <h2>What you can do with your spare</h2>
    <div class="rows">
      {row('Make it in your browser','The key is made on your own computer. We never see it, store it or send it.','/make')}
      {row('Tie it to your wallet','Your wallet signs for the spare, and the spare signs back. Each one vouches for the other.','/docs#seal')}
      {row('Put a date on it','A memo on Solana shows that the link existed before Q-day. Nobody can backdate one later.','/docs#anchor')}
      {row('Get ready for recovery keys','Solana aims to accept quantum-safe recovery keys by 31 March 2027. ML-DSA-44, the type we make, is on its list. You will still need to register there.','/docs#solana')}
      {row('Check any wallet','Paste an address and see if it has a spare. The answer comes from Solana.','/check')}
      {row('Show it on your coin&#8217;s site','Register your dev wallet and get a live &#8220;Spare-ready&#8221; badge.','/badge')}
    </div>
  </section>
  <section class="band">
    <div class="split-head"><h2>Three ways to keep the key</h2><p>A spare is only as good as the place you keep it. The backup is locked with your password, whichever way you choose.</p></div>
    <div class="cards">
      <article><canvas id="paper" role="img" aria-label="A printed sheet made of blocks"></canvas><h3>Paper</h3><p>Print the locked backup as a code you can scan or type. Keep it where you keep your passport.</p><a class="more" href="/make">Make and print</a></article>
      <article><canvas id="vault" role="img" aria-label="A small safe made of blocks"></canvas><h3>Vault</h3><p>Save the locked file in your password manager and on a USB stick. Two places beat one.</p><a class="more" href="/make">Make and save</a></article>
      <article><canvas id="split" role="img" aria-label="A key in three pieces"></canvas><h3>Split</h3><p>Share the key between three friends, so that any two can use it. We are building this next.</p><a class="more" href="/docs#next">How it will work</a></article>
    </div>
  </section>
  <section class="band">
    <h2>What a spare does today</h2>
    <div class="truth">
      <div><h3>It does</h3><ul><li>Give you a key made with ML-DSA, a signature standard built to resist quantum computers.</li><li>Prove, with a date on Solana, that you linked it to your wallet.</li><li>Let anyone check that link without asking us.</li></ul></div>
      <div><h3>It doesn&#8217;t yet</h3><ul><li>Protect the money in your wallet. Your normal key still controls it.</li><li>Restore a wallet. Solana has no way to do that with a spare key today.</li><li>Sign you up for Solana&#8217;s own recovery keys. That will be a separate step.</li></ul></div>
    </div>
  </section>
  <section class="band list">
    <div><h2 id="count">The registry</h2><p>Every spare is a memo on Solana. The list has no owner, so it stays even if this site goes away.</p><p><a class="more" href="/registry">Open the registry</a></p></div>
    <ul id="latest"></ul>
  </section>
  <section class="band end"><h2>Cut your spare before you need it.</h2><a class="px main" href="/make"><span>Make a spare key</span></a></section>''','home')

step=lambda i,t,s,inner:f'''      <li class="step" data-state="later"><div class="head"><img src="/parts/{[4,0,3,1,2][i]}.webp" alt="" width="88" height="62"><div><h2>{t}</h2><p>{s}</p></div></div><div class="in">{inner}</div><p class="note" role="status"></p></li>'''
page('make','Make a spare key. Spare',"Make a quantum-safe spare key for your Solana wallet in five short steps.",f'''  <section class="make">
    <div class="work">
      <h1>Make a <i>spare</i> key</h1>
      <p class="lead">Five short steps. The only cost is Solana&#8217;s network fee, usually a fraction of a cent. We never ask for your seed phrase.</p>
      <ol class="steps">
{step(0,'Connect your wallet','Pick the wallet that needs a spare. <span id="who"></span>','<button class="px" type="button" id="b-connect"><span>Connect wallet</span></button>')}
{step(1,'Make the key','Your browser makes it from fresh randomness. It stays in this tab.','<button class="px" type="button" id="b-key"><span>Make my key</span></button>')}
{step(2,'Save the backup','Choose a password. It locks the file, and nobody can reset it.','''<form id="lock"><label>Password<input id="pw" type="password" autocomplete="new-password" minlength="12" required></label><label>Same password again<input id="pw2" type="password" autocomplete="new-password" required></label><div class="act"><button class="px" type="submit" id="b-lock"><span>Lock the backup</span></button><button class="link" type="button" id="suggest">Suggest a password</button></div></form>
        <div id="kept" hidden><p class="mono" id="code"></p><div class="act"><button class="px" type="button" id="b-save"><span>Download file</span></button><button class="px line" type="button" id="b-print"><span>Print</span></button><button class="px line" type="button" id="b-copy"><span>Copy code</span></button></div><label class="tick"><input type="checkbox" id="sure"> The backup and the password are both somewhere safe.</label><button class="px" type="button" id="b-kept"><span>Continue</span></button></div>''')}
{step(3,'Seal it','Your wallet signs a message for the spare key. The spare key signs back. No money moves.','<button class="px" type="button" id="b-seal"><span>Sign the message</span></button>')}
{step(4,'Anchor it on Solana','A memo with the key&#8217;s fingerprint goes on-chain, and your wallet joins the registry. The wallet address becomes public there.','<button class="px" type="button" id="b-anchor"><span>Put it on Solana</span></button>')}
      </ol>
      <section id="finish" hidden><h2 tabindex="-1">Your wallet has a spare.</h2><p>Keep the backup and the password safe. The proof file is public and lets anyone check both signatures.</p><div class="act"><button class="px" type="button" id="f-proof"><span>Download proof</span></button><a class="px line" id="f-check" href="/check"><span>See it on Spare</span></a><a class="px line" id="f-post" href="#" target="_blank" rel="noopener"><span>Post it on X</span></a></div><p><button class="link" type="button" id="f-backup">Download the backup again</button> <a class="link" id="f-tx" href="#" target="_blank" rel="noopener">See the transaction</a></p><p class="small">A spare doesn&#8217;t protect your funds today. It gets your wallet ready.</p></section>
      <p id="stay" hidden></p>
    </div>
    <aside><div class="stage"><canvas id="key" role="img" aria-label="A white key that gets its colours as you finish each step"></canvas></div><p class="tag">Fingerprint <span id="print">appears in step two</span></p></aside>
  </section>
  <section id="sheet" aria-hidden="true"><h1>Spare key backup</h1><p>This code is locked with a password. Never write the password on this sheet.</p><img id="paper-qr" alt=""><h2>Backup code</h2><p class="mono" id="paper-code"></p><h2>Wallet</h2><p class="mono" id="paper-wallet"></p><h2>Fingerprint of the spare key (ML-DSA-44)</h2><p class="mono" id="paper-print"></p></section>''')
page('registry','The registry. Spare','Every Solana wallet with a spare key, read straight from Solana.','''  <section class="page">
    <h1 class="count"><span id="total">…</span> <span id="noun">wallets have a spare</span></h1>
    <p class="lead">Read straight from Solana. Anyone can rebuild this list without us, and nobody can add a wallet that isn&#8217;t theirs.</p>
    <p id="note" class="lead" role="status"></p>
    <div class="scroll"><table id="table" hidden><thead><tr><th>Wallet</th><th>Spare key</th><th>Registered</th><th>Proof</th></tr></thead><tbody id="rows"></tbody></table></div>
    <p><a class="px main" href="/make"><span>Add your wallet</span></a></p>
  </section>''')
page('check','Check a wallet. Spare','Paste any Solana wallet and see if it has a spare key.','''  <section class="page">
    <h1>Does this wallet have a <i>spare?</i></h1>
    <form id="ask" class="ask"><label class="sr" for="wallet">Wallet address</label><input id="wallet" name="wallet" placeholder="Paste a Solana address" autocomplete="off" spellcheck="false" required><button class="px" type="submit"><span>Check</span></button></form>
    <div id="answer" aria-live="polite"></div>
    <div class="test"><div><h2>Test your own files</h2><p>Open a backup file or a printed code to be sure it still works, or a proof to check both signatures. Everything stays on your computer.</p></div>
    <div><label class="drop">Choose a Spare file<input id="file" type="file" accept=".json,application/json"></label><label class="or">Or paste a backup code<input id="pasted" placeholder="spare1…" autocomplete="off" spellcheck="false"></label><form id="open" hidden><label>Backup password<input type="password" autocomplete="off" required></label><button class="px" type="submit"><span>Test the backup</span></button></form><p id="told" role="status"></p></div></div>
  </section>''')
page('badge','Spare-ready badge. Spare','Show on your coin&#8217;s site that the dev wallet has a spare key.','''  <section class="page">
    <h1>Show that your dev wallet has a <i>spare</i></h1>
    <p class="lead">Paste a pump.fun coin. We look up its creator wallet and give you a badge that reads Solana each time it loads.</p>
    <form id="ask" class="ask"><label class="sr" for="mint">Coin address</label><input id="mint" placeholder="Paste a pump.fun coin address" autocomplete="off" spellcheck="false" required><button class="px" type="submit"><span>Find the dev</span></button></form>
    <p><button class="link" type="button" id="mine"><span>Connect dev wallet</span></button> if you launched somewhere else.</p>
    <div id="answer" aria-live="polite"></div>
    <div class="test"><div><h2>What the badge says</h2></div><div><p>It says one thing: this wallet registered a spare key. It says nothing about the coin, the team or the price, so don&#8217;t read it as a safety rating.</p></div></div>
  </section>''')
sha=open('src/wasm-hash.ts').read().split("'")[1]
S='https://unchainedcrypto.com/solana-puts-a-date-on-quantum-defense-aiming-for-recovery-keys-on-mainnet-by-march-2027/'
sec=lambda i,h,t:f'<section id="{i}"><h2>{h}</h2><div>{t}</div></section>'
page('docs','Docs. Spare','What a spare key is, what we store, and what it does not protect today.',f'''  <section class="page docs">
    <h1>How Spare works</h1>
    <p class="lead">Plain answers, including what a spare can&#8217;t do.</p>
{sec('today','What is not protected today','<p>Your money. The normal key in your wallet still controls everything in it. If someone gets your seed phrase, a spare won&#8217;t stop them.</p><p>Solana can&#8217;t restore a wallet with a spare key yet. A spare is preparation: a key, a link and a date.</p>')}
{sec('qday','What Q-day is','<p>The day a quantum computer becomes strong enough to work out a wallet&#8217;s private key from its public address. No known machine can do that today, and nobody knows the date.</p>')}
{sec('key','Key','<p>ML-DSA is a way to sign things that is built to resist quantum computers. The US standards body NIST published it in 2024 as FIPS 204. We use the size called ML-DSA-44.</p><p>Your browser makes the key from 32 random bytes. It exists only in that tab, and we wipe it once it has signed.</p>')}
{sec('seal','Seal','<p>Your wallet signs a short message that names the spare key. The spare key then signs the same message and your wallet&#8217;s signature. Neither side can be added without the other.</p>')}
{sec('anchor','Anchor','<p>Your wallet sends one small transaction: 0 SOL to itself, with a memo. The memo holds the fingerprint of the spare key and a hash of its signature. You pay Solana&#8217;s network fee and nothing to us.</p><p>The date matters. After Q-day a thief could sign with a broken wallet key, but could not make a memo with an older date.</p>')}
{sec('backup','Backup','<p>The backup is locked with your password, using PBKDF2 (600,000 rounds) and AES-256. You need both the file and the password. If you lose either one, the spare is gone and you have to make a new one.</p><p>You can <a href="/check">test a backup</a> whenever you like.</p>')}
{sec('registry','Registry','<p>The list is just the memos on Solana, so there is no database. We count a wallet only if that wallet signed the transaction itself.</p>')}
{sec('stored','What we store','<p>No keys, no passwords and no files. Your browser remembers which wallet app you used last, and that stays with you. Our server reads Solana for you, so it sees which addresses are looked up.</p><p>On-chain, everyone can see your wallet address, the fingerprint and the date.</p>')}
{sec('solana','What Solana plans','<p>Solana&#8217;s developers <a href="'+S+'" target="_blank" rel="noopener">aim for 31 March 2027</a> as the date when holders can register quantum-safe backup keys on mainnet. ML-DSA-44 is one of three key types in the plan.</p><p>That is a target and it can move. Solana&#8217;s registry will be its own, and nothing says it will read ours, so expect to register your key there yourself.</p>')}
{sec('code','The code we use','<p>The ML-DSA code comes from <a href="'+NOTES+'" target="_blank" rel="noopener">crypto-notes</a>, an open repo released on 22 December 2026 under MIT and CC0. We use <a href="'+SRC+'" target="_blank" rel="noopener">its Rust source</a> unchanged, compiled to WebAssembly.</p><p>We run it against 68 published test cases and compare it with a second, independent library. The page refuses to run a file with any other checksum than this one:</p><p class="mono">'+sha+'</p>')}
{sec('limits','Limits','<p>Nobody outside the project has audited Spare. The proofs in crypto-notes don&#8217;t cover our WebAssembly build, and its authors share the notes as they are, with no warranty.</p><p>A browser full of bad extensions can spy on any page, this one too. Use a clean browser profile for a wallet that matters.</p>')}
{sec('next','What comes next','<p>Split: the spare key shared between three friends, where any two can use it. The crypto-notes repo has designs for shared ML-DSA keys, and we will build on those.</p><p>After that, a Q-day check for a whole wallet and a list of coins whose dev has a spare.</p>')}
  </section>''')
