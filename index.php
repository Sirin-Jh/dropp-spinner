<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f6f4ec">
  <title>Your lucky DROPP · DROPP Clothings</title>
  <link rel="stylesheet" href="public/style.css">
  <script src="public/app.js" defer></script>
</head>
<body>
  <header><a class="brand" href="./" aria-label="DROPP Clothings home">DROPP<span>CLOTHINGS</span></a></header>
  <main>
    <section class="spin-card" aria-label="Offer spinner">
      <div class="card-top">YOUR LUCKY DROPP</div>
      <div class="wheel-area">
        <div class="pointer" aria-hidden="true"></div>
        <div class="wheel" id="wheel" aria-label="Offers: 100 rupees off, 50 rupees off, 1 shirt free, 2 shirts free, 500 rupees off">
          <div class="wheel-label l0">₹100<span>OFF</span></div>
          <div class="wheel-label l1">₹50<span>OFF</span></div>
          <div class="wheel-label l2">1 SHIRT<span>FREE</span></div>
          <div class="wheel-label l3">2 SHIRTS<span>FREE</span></div>
          <div class="wheel-label l4">₹500<span>OFF</span></div>
        </div>
        <span class="spark s1" aria-hidden="true">✳</span><span class="spark s2" aria-hidden="true">✦</span>
      </div>
      <button id="spin" type="button" disabled>LOADING…</button>
      <p class="spin-caption" id="status" role="status" aria-live="polite">Checking your spin…</p>
      <div id="result" class="result" hidden><span>YOUR LUCKY DROPP IS</span><h1 id="offer"></h1><p>Show your reward at DROPP Clothings.</p></div>
      <noscript><p class="spin-caption">Enable JavaScript to spin and save your reward.</p></noscript>
    </section>
  </main>
</body>
</html>
