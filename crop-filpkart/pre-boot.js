(function () {
  var loader = document.getElementById('pre-boot-loader');
  if (!loader) return;
  document.body.classList.add('pre-boot-loading');
  var app = document.getElementById('app');
  if (!app) return;

  var messages = [
    'Getting things ready…',
    'Preparing your workspace…',
    'Verifying your login…',
    'Almost ready…'
  ];

  var messageEl = document.getElementById('pre-boot-message');
  var barEl = document.getElementById('pre-boot-bar');
  var index = 0;
  var progress = 8;

  var messageTimer = setInterval(function () {
    index = (index + 1) % messages.length;
    if (messageEl) messageEl.textContent = messages[index];
    progress = Math.min(96, progress + 14 + Math.round(Math.random() * 8));
    if (barEl) barEl.style.width = progress + '%';
  }, 1800);

  var observer = new MutationObserver(function () {
    if (app.children.length > 0) {
      clearInterval(messageTimer);
      loader.style.display = 'none';
      document.body.classList.remove('pre-boot-loading');
      observer.disconnect();
    }
  });

  observer.observe(app, { childList: true });
})();
